/// <reference types="node" />
import { readFileSync } from 'node:fs';

import {
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, setDoc, setLogLevel, writeBatch, type Firestore } from 'firebase/firestore';

import { outgoing, type Side } from '../../src/domain';

// 거부되는 쓰기를 일부러 시험하므로 SDK가 남기는 경고는 끈다.
setLogLevel('silent');

export const CODE = 'K7M2QX';

export const startEnv = (): Promise<RulesTestEnvironment> =>
  initializeTestEnvironment({
    projectId: 'demo-naranhae',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });

/** 로그인한 사용자의 Firestore. 보안 규칙이 적용된다. */
export const as = (env: RulesTestEnvironment, uid: string): Firestore =>
  env.authenticatedContext(uid).firestore() as unknown as Firestore;

export const roomDoc = (db: Firestore, code = CODE) => doc(db, 'rooms', code);
export const sideDoc = (db: Firestore, uid: string, code = CODE) =>
  doc(db, 'rooms', code, 'sides', uid);
type YearDoc = 'sheets' | 'recaps' | 'plans';
export const yearDoc = (db: Firestore, uid: string, kind: YearDoc, year: number | string) =>
  doc(db, 'rooms', CODE, 'sides', uid, kind, String(year));

/** before와 달라진 문서만 한 배치로 쓴다. 앱이 서버에 올리는 방식과 같다. */
export function push(db: Firestore, before: Side | null, after: Side): Promise<void> {
  const batch = writeBatch(db);
  const old = before && outgoing(before);
  const next = outgoing(after);
  const changed = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b);

  if (changed(old?.side, next.side)) batch.set(sideDoc(db, after.id), next.side);
  for (const kind of ['sheets', 'recaps', 'plans'] as const) {
    for (const [year, data] of Object.entries(next[kind])) {
      if (changed(old?.[kind][year], data)) batch.set(yearDoc(db, after.id, kind, year), data);
    }
    for (const year of Object.keys(old?.[kind] ?? {})) {
      if (!next[kind][year]) batch.delete(yearDoc(db, after.id, kind, year));
    }
  }
  return batch.commit();
}

/** 규칙을 끄고 준비한 상태를 서버에 넣는다. */
export const seed = (env: RulesTestEnvironment, sides: Side[], code = CODE) =>
  env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore() as unknown as Firestore;
    await setDoc(roomDoc(db, code), { members: sides.map((side) => side.id) });
    for (const side of sides) await push(db, null, side);
  });
