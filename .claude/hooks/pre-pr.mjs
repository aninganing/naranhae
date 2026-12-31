// PR을 추천하거나 만들기 전에 `npm run verify`가 지금 코드로 통과했는지 확인한다.
//
//   start, pass : package.json의 preverify, postverify가 부른다. 통과한 코드의 지문을 남긴다.
//   hook        : .claude/settings.json의 훅이 부른다. 지문이 다르면 막는다.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '../..');
const cache = join(root, 'node_modules/.cache/pre-pr');
const started = join(cache, 'started');
const passed = join(cache, 'passed');

/** git이 관리하거나 새로 만든 파일 전체의 지문. 커밋만 해서는 바뀌지 않는다. */
function fingerprint() {
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const hash = createHash('sha256');
  for (const file of [...new Set(files.split('\0').filter(Boolean))].sort()) {
    const path = join(root, file);
    if (!existsSync(path) || !lstatSync(path).isFile()) continue;
    hash.update(`${file}\0`).update(readFileSync(path)).update('\0');
  }
  return hash.digest('hex');
}

const read = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : null);

const REASON =
  '지금 코드로 npm run verify를 통과한 기록이 없다. pre-pr 스킬을 실행하고 결과와 함께 다시 추천한다. ' +
  '통과하지 못하면 PR 명령어와 내용을 빼고 실패한 이유를 알린다.';

function hook() {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const isTool = input.hook_event_name === 'PreToolUse';
  const mentionsPr = isTool
    ? /(^|[;&|\n])\s*gh pr create\b/.test(input.tool_input?.command ?? '')
    : /gh pr create\b|PR (제목|내용)\*\*/.test(input.last_assistant_message ?? '');
  if (!mentionsPr || read(passed) === fingerprint()) return;

  if (isTool) {
    console.log(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'deny',
          permissionDecisionReason: REASON,
        },
      }),
    );
  } else if (input.stop_hook_active) {
    // 이미 한 번 막았다. 끝없이 되풀이하지 않고 사용자에게 알린다.
    console.log(JSON.stringify({ systemMessage: '주의: npm run verify를 통과하지 않은 PR 추천이에요.' }));
  } else {
    console.log(JSON.stringify({ decision: 'block', reason: REASON }));
  }
}

const mode = process.argv[2];
if (mode === 'start') {
  mkdirSync(cache, { recursive: true });
  rmSync(passed, { force: true });
  writeFileSync(started, fingerprint());
} else if (mode === 'pass') {
  // 검사하는 동안 코드가 바뀌었으면 통과로 치지 않는다.
  if (read(started) === fingerprint()) writeFileSync(passed, read(started));
  else {
    console.error('검사하는 동안 파일이 바뀌었어요. npm run verify를 다시 실행해 주세요.');
    process.exit(1);
  }
} else if (mode === 'hook') hook();
