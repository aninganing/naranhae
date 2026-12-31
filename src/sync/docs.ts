import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  runTransaction,
  type Firestore,
} from 'firebase/firestore';
import type { z } from 'zod';

import type { Outgoing } from '../domain';
import type { Step, YearDocs } from './diff';
import { planDocSchema, recapDocSchema, sheetDocSchema, sideDocSchema } from './schema';

export const roomRef = (db: Firestore, code: string) => doc(db, 'rooms', code);
export const sideRef = (db: Firestore, code: string, uid: string) =>
  doc(db, 'rooms', code, 'sides', uid);
export const yearsRef = (db: Firestore, code: string, uid: string, kind: YearDocs) =>
  collection(db, 'rooms', code, 'sides', uid, kind);
export const yearRef = (
  db: Firestore,
  code: string,
  uid: string,
  kind: YearDocs,
  year: string,
) => doc(db, 'rooms', code, 'sides', uid, kind, year);

export const isDenied = (error: unknown): boolean =>
  (error as { code?: unknown } | null)?.code === 'permission-denied';

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * 두 사람이 동시에 쓰면 규칙이 서로의 문서를 읽다가 잠금에 걸리고, 이때도 '권한 없음'이 온다.
 * 진짜 거절과 구분할 수 없으므로, 어긋난 시각에 몇 번 더 해 보고도 거절될 때만 거절로 본다.
 */
export async function retryDenied<T>(run: () => Promise<T>, tries = 3): Promise<T> {
  for (let left = tries - 1; ; left--) {
    try {
      return await run();
    } catch (error) {
      if (!isDenied(error) || left <= 0) throw error;
      await pause(100 + Math.random() * 400);
    }
  }
}

export const updatedAtOf = (docs: Outgoing): number =>
  'left' in docs.side ? 0 : docs.side.updatedAt;

type Snapshots = { docs: { id: string; data(): unknown }[] };

export const parseYears = <T>(schema: z.ZodType<T>, { docs }: Snapshots): Record<string, T> =>
  Object.fromEntries(docs.map((snapshot) => [snapshot.id, schema.parse(snapshot.data())]));

/** 서버에 있는 한 사람의 문서. 상대 것은 답과 목표를 뺀 부분만 읽을 수 있다. */
export async function fetchDocs(
  db: Firestore,
  code: string,
  uid: string,
  { mine }: { mine: boolean },
): Promise<Outgoing> {
  const readSide = async () =>
    sideDocSchema.parse((await getDocFromServer(sideRef(db, code, uid))).data());
  const read = async <T>(kind: YearDocs, schema: z.ZodType<T>) =>
    parseYears(schema, await getDocsFromServer(yearsRef(db, code, uid, kind)));

  // 읽는 사이에 다른 기기가 고치면 앞뒤가 섞이므로 다시 읽는다.
  for (let tries = 0; tries < 5; tries++) {
    const side = await readSide();
    if ('left' in side) return { side, sheets: {}, recaps: {}, plans: {} };
    const [sheets, recaps, plans] = await Promise.all([
      read('sheets', sheetDocSchema),
      mine ? read('recaps', recapDocSchema) : {},
      mine ? read('plans', planDocSchema) : {},
    ]);
    const after = await readSide();
    if (!('left' in after) && after.updatedAt === side.updatedAt) {
      return { side, sheets, recaps, plans };
    }
  }
  throw new Error('읽는 동안 문서가 계속 바뀌었다');
}

/**
 * 한 단계를 올린다. 서버의 updatedAt이 마지막으로 확인한 것과 다르면 쓰지 않는다.
 * 확인과 쓰기가 한 트랜잭션이라 그 사이에 다른 기기가 고쳐도 덮어쓰지 않는다.
 */
export function commitStep(
  db: Firestore,
  code: string,
  uid: string,
  { write, next }: Step,
  expected: number,
): Promise<'ok' | 'stale'> {
  return runTransaction(db, async (tx) => {
    const current = await tx.get(sideRef(db, code, uid));
    if (current.data()?.updatedAt !== expected) return 'stale';
    tx.set(sideRef(db, code, uid), next.side);
    if (write) {
      const ref = yearRef(db, code, uid, write.kind, write.year);
      if (write.data) tx.set(ref, write.data);
      else tx.delete(ref);
    }
    return 'ok';
    // 다시 해 보는 일은 engine이 맡는다. SDK가 안에서 되풀이하면 연결돼도 바로 다시 올릴 수 없다.
  }, { maxAttempts: 1 });
}
