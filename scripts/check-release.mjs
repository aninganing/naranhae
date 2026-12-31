// 웹 앱을 올리기 전에 firebase.json의 predeploy가 부른다. 에뮬레이터를 찾는 앱이 올라가는 일을 막는다.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

const root = join(import.meta.dirname, '..');
// 빌드할 때 쓰는 순서대로 겹친다. 터미널에서 넣은 값이 가장 앞선다.
const files = ['.env', '.env.production', '.env.local', '.env.production.local'];
const env = Object.assign(
  {},
  ...files
    .map((file) => join(root, file))
    .filter(existsSync)
    .map((path) => parseEnv(readFileSync(path, 'utf8'))),
  process.env,
);

const problems = [];
for (const name of ['EXPO_PUBLIC_USE_EMULATOR', 'EXPO_PUBLIC_EMULATOR_HOST']) {
  if (env[name]) problems.push(`${name}를 비워 주세요. 올린 앱이 에뮬레이터를 찾아요.`);
}
for (const key of ['API_KEY', 'AUTH_DOMAIN', 'PROJECT_ID', 'APP_ID']) {
  if (!env[`EXPO_PUBLIC_FIREBASE_${key}`]) problems.push(`EXPO_PUBLIC_FIREBASE_${key}가 없어요.`);
}
const project = env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
if (env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN !== `${project}.firebaseapp.com`) {
  problems.push('EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN은 앱 주소(<프로젝트 id>.firebaseapp.com)와 같아야 해요.');
}
if (process.env.GCLOUD_PROJECT && process.env.GCLOUD_PROJECT !== project) {
  problems.push(`올릴 프로젝트(${process.env.GCLOUD_PROJECT})와 .env의 프로젝트가 달라요.`);
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
