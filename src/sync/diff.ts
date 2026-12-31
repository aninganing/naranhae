import type { Outgoing } from '../domain';

export type YearDocs = 'sheets' | 'recaps' | 'plans';
export type Write = { kind: YearDocs; year: string; data: object | null };
export type Step = {
  /** 쓸 해 문서. 이름처럼 sides만 바뀌었으면 없다 */
  write: Write | null;
  /** 이 단계가 끝난 뒤 서버의 모습 */
  next: Outgoing;
};

/** 키 순서는 보지 않고 내용이 같은지 본다. 서버를 거치면 키 순서가 바뀐다. */
export function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const [x, y] = [a as Record<string, unknown>, b as Record<string, unknown>];
  const keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every((key) => key in y && same(x[key], y[key]));
}

const doneField = { recaps: 'recapsDone', plans: 'plansDone' } as const;

/**
 * 다음에 올릴 것 하나. 없으면 null.
 * 규칙이 다른 문서를 보는 횟수에 제한이 있어서 해 문서를 한 번에 하나씩 올린다.
 * 질문지가 확정돼야 답을 올릴 수 있으므로 질문지를 먼저 올린다.
 */
export function nextStep(synced: Outgoing, target: Outgoing): Step | null {
  if ('left' in synced.side || 'left' in target.side) return null;
  const { recapsDone, plansDone } = synced.side;
  const side = { ...target.side, recapsDone, plansDone, updatedAt: synced.side.updatedAt };

  for (const kind of ['sheets', 'recaps', 'plans'] as const) {
    const years = new Set([...Object.keys(synced[kind]), ...Object.keys(target[kind])]);
    for (const year of [...years].sort()) {
      const data = target[kind][year] ?? null;
      if (same(synced[kind][year] ?? null, data)) continue;

      const docs: Record<string, unknown> = { ...synced[kind] };
      if (data) docs[year] = data;
      else delete docs[year];

      if (kind !== 'sheets') {
        const field = doneField[kind];
        const others = side[field].filter((done) => done !== year);
        side[field] = data ? [...others, year].sort() : others;
      }
      return { write: { kind, year, data }, next: { ...synced, side, [kind]: docs } };
    }
  }
  return same(side, synced.side) ? null : { write: null, next: { ...synced, side } };
}
