import type { Plan, Recap, Role, Room, Side } from './types';

export const blankRecap = (): Recap => ({
  base: {},
  extras: [],
  sheetSig: '',
  answers: {},
  done: false,
});

export const blankPlan = (): Plan => ({ goals: [], done: false });

/** 그 해가 없으면 빈 값으로 다룬다. */
export const recapOf = (side: Side | null, year: number): Recap =>
  side?.recaps[year] ?? blankRecap();

export const planOf = (side: Side | null, year: number): Plan => side?.plans[year] ?? blankPlan();

export const withRecap = (side: Side, year: number, patch: Partial<Recap>): Side => ({
  ...side,
  recaps: { ...side.recaps, [year]: { ...recapOf(side, year), ...patch } },
});

export const withPlan = (side: Side, year: number, plan: Plan): Side => ({
  ...side,
  plans: { ...side.plans, [year]: plan },
});

export const sideOf = ({ me, partner }: Room, role: Role): Side | null =>
  me.role === role ? me : partner;

export const partnerLeft = (room: Room): boolean => room.partner?.left === true;

type Stamped = { at: number };

/** 둘 다 바꿀 수 있는 값은 나중 것을 따른다. 시각이 같으면 만든 사람 쪽이라 두 폰의 결과가 같다. */
export function latest<V extends Stamped>(
  room: Room,
  pick: (side: Side) => V | undefined,
): V | undefined {
  const host = sideOf(room, 'host');
  const guest = sideOf(room, 'guest');
  const a = host ? pick(host) : undefined;
  const b = guest ? pick(guest) : undefined;
  if (!a || !b) return a ?? b;
  return b.at > a.at ? b : a;
}

/** 두 폰의 시계가 달라도 방금 누른 것이 이기도록, 지금까지 본 기록보다 늦은 시각을 쓴다. */
export const stampAfter = (now: number, seen: Stamped | undefined): number =>
  seen ? Math.max(now, seen.at + 1) : now;
