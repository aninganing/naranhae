import { limits } from './limits';
import { blankPlan, blankRecap, latest, partnerLeft, planOf, recapOf, stampAfter } from './side';
import type { Room, Side, YearKind } from './types';

/** 처음 시작할 때 있는 결산과 목표의 해 */
export function initialYears(now: Date, sinceYear: number): { recap: number; plan: number } {
  const year = now.getFullYear();
  const firstHalf = now.getMonth() < 6;
  if (!firstHalf) return { recap: year, plan: year + 1 };
  return { recap: sinceYear === year ? year : year - 1, plan: year };
}

const isSinceYear = (year: number, now: Date) =>
  Number.isInteger(year) && year >= limits.firstYear && year <= now.getFullYear();

/** 입력칸의 글자를 처음 만난 해로 읽는다. 쓸 수 없는 값이면 null */
export function parseSinceYear(text: string, now: Date): number | null {
  const trimmed = text.trim();
  if (!/^\d{4}$/.test(trimmed)) return null;
  const year = Number(trimmed);
  return isSinceYear(year, now) ? year : null;
}

export const sinceYear = (room: Room): number | null =>
  latest(room, (side) => side.since)?.year ?? null;

export function setSinceYear(room: Room, year: number, now: Date): Side {
  if (partnerLeft(room) || !isSinceYear(year, now)) return room.me;
  const at = stampAfter(now.getTime(), latest(room, (side) => side.since));
  return { ...room.me, since: { year, at } };
}

/** 둘 중 한 명이라도 만든 해를 최근 순으로 */
export function yearsOf({ me, partner }: Room, kind: YearKind): number[] {
  const keys = new Set([...Object.keys(me[kind]), ...Object.keys(partner?.[kind] ?? {})]);
  return [...keys].map(Number).sort((a, b) => b - a);
}

/** '다른 해 추가'에서 고를 수 있는 해를 최근 순으로 */
export function addableYears(room: Room, kind: YearKind, now: Date): number[] {
  if (partnerLeft(room)) return [];
  const last = now.getFullYear() + (kind === 'plans' ? 1 : 0);
  const first = sinceYear(room) ?? now.getFullYear();
  const existing = new Set(yearsOf(room, kind));
  const years: number[] = [];
  for (let year = last; year >= first; year--) {
    if (!existing.has(year)) years.push(year);
  }
  return years;
}

export function addYear(room: Room, kind: YearKind, year: number, now: Date): Side {
  const { me } = room;
  if (!addableYears(room, kind, now).includes(year)) return me;
  return kind === 'recaps'
    ? { ...me, recaps: { ...me.recaps, [year]: blankRecap() } }
    : { ...me, plans: { ...me.plans, [year]: blankPlan() } };
}

function isUnwritten(side: Side, kind: YearKind, year: number): boolean {
  if (kind === 'plans') return planOf(side, year).goals.length === 0;
  const { extras, answers } = recapOf(side, year);
  return extras.length === 0 && Object.values(answers).every((answer) => !answer.trim());
}

export function canRemoveYear(room: Room, kind: YearKind, year: number): boolean {
  const { me, partner } = room;
  const mine = me[kind][year] !== undefined;
  const theirs = partner?.[kind][year] !== undefined;
  return !partnerLeft(room) && mine && !theirs && isUnwritten(me, kind, year);
}

export function removeYear(room: Room, kind: YearKind, year: number): Side {
  const { me } = room;
  if (!canRemoveYear(room, kind, year)) return me;
  const without = <V>(record: Record<string, V>) =>
    Object.fromEntries(Object.entries(record).filter(([key]) => key !== String(year)));
  return kind === 'recaps'
    ? { ...me, recaps: without(me.recaps) }
    : { ...me, plans: without(me.plans) };
}
