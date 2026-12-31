import type { Goal, Recap, Role, Side } from './types';

type SideDoc = {
  role: Role;
  name: string;
  since?: Side['since'];
  planYears: string[];
  recapsDone: string[];
  plansDone: string[];
  updatedAt: number;
};

/** docs/DATA.md의 Firestore 문서 모양. 키는 해다. */
export type Outgoing = {
  side: SideDoc | { role: Role; left: true };
  sheets: Record<string, Pick<Recap, 'base' | 'extras' | 'sheetSig'>>;
  recaps: Record<string, Pick<Recap, 'answers'>>;
  plans: Record<string, { goals: Goal[] }>;
};

/** 서버에 올려도 되는 것만 고른다. 완료하지 않은 해의 답과 목표, 고치는 중인 목표는 넣지 않는다. */
export function outgoing(me: Side): Outgoing {
  if (me.left) return { side: { role: me.role, left: true }, sheets: {}, recaps: {}, plans: {} };

  const recaps = Object.entries(me.recaps);
  const plans = Object.entries(me.plans);
  const doneRecaps = recaps.filter(([, recap]) => recap.done);
  const donePlans = plans.filter(([, plan]) => plan.done);

  return {
    side: {
      role: me.role,
      name: me.name,
      // Firestore는 undefined를 저장하지 못해서 값이 없으면 키를 만들지 않는다.
      ...(me.since && { since: me.since }),
      planYears: plans.map(([year]) => year),
      recapsDone: doneRecaps.map(([year]) => year),
      plansDone: donePlans.map(([year]) => year),
      updatedAt: me.updatedAt,
    },
    sheets: Object.fromEntries(
      recaps.map(([year, { base, extras, sheetSig }]) => [year, { base, extras, sheetSig }]),
    ),
    recaps: Object.fromEntries(doneRecaps.map(([year, { answers }]) => [year, { answers }])),
    plans: Object.fromEntries(donePlans.map(([year, { goals }]) => [year, { goals }])),
  };
}
