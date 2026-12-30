import { limits } from './limits';
import { blankPlan, blankRecap } from './side';
import type { Side } from './types';
import { initialYears } from './years';

const cleanName = (name: string) => name.trim().slice(0, limits.name);

type HostInput = { id: string; name: string; sinceYear: number; now: Date };

export function createHost({ id, name, sinceYear, now }: HostInput): Side {
  const { recap, plan } = initialYears(now, sinceYear);
  return {
    id,
    role: 'host',
    name: cleanName(name),
    since: { year: sinceYear, at: now.getTime() },
    recaps: { [recap]: blankRecap() },
    plans: { [plan]: blankPlan() },
    updatedAt: now.getTime(),
  };
}

type GuestInput = { id: string; name: string; host: Side; now: Date };

/** 만든 사람 쪽에 있는 해를 그대로 갖고 시작한다. 처음 만난 해는 만든 사람이 적은 값을 쓴다. */
export function createGuest({ id, name, host, now }: GuestInput): Side {
  const same = <V>(record: Record<string, unknown>, blank: () => V): Record<string, V> =>
    Object.fromEntries(Object.keys(record).map((year) => [year, blank()]));
  return {
    id,
    role: 'guest',
    name: cleanName(name),
    recaps: same(host.recaps, blankRecap),
    plans: same(host.plans, blankPlan),
    updatedAt: now.getTime(),
  };
}
