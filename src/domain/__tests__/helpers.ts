import { setAnswer, submitRecap } from '../recap';
import { createGuest, createHost } from '../room';
import { confirmSheet, questionsOf } from '../sheet';
import type { Room, Side } from '../types';

export const NOW = new Date(2026, 11, 30, 12);

/** 만든 사람 지우, 들어온 사람 민준. 2026년 결산과 2027년 목표가 있다. */
export function makeRoom(): Room {
  const me = createHost({ id: 'A', name: '지우', sinceYear: 2023, now: NOW });
  return { me, partner: createGuest({ id: 'B', name: '민준', host: me, now: NOW }) };
}

export const swap = ({ me, partner }: Room): Room => ({ me: partner!, partner: me });

/** 내 쪽에서 한 일을 방에 반영한다. */
export const asMe = (room: Room, act: (room: Room) => Side): Room => ({ ...room, me: act(room) });

/** 상대 폰에서 한 일을 방에 반영한다. */
export const asPartner = (room: Room, act: (room: Room) => Side): Room =>
  swap(asMe(swap(room), act));

export const lockSheet = (room: Room, year: number): Room =>
  asPartner(
    asMe(room, (r) => confirmSheet(r, year)),
    (r) => confirmSheet(r, year),
  );

export const answerAll = (room: Room, year: number): Side =>
  questionsOf(room, year).reduce(
    (me, q) => setAnswer({ ...room, me }, year, q.id, `${me.name} ${q.id}`),
    room.me,
  );

export const finishRecap = (room: Room, year: number): Side =>
  submitRecap({ ...room, me: answerAll(room, year) }, year);

export const openRecap = (room: Room, year: number): Room =>
  asPartner(
    asMe(lockSheet(room, year), (r) => finishRecap(r, year)),
    (r) => finishRecap(r, year),
  );

/** 상대가 나가면 상대 글이 모두 지워진다. */
export const partnerLeaves = (room: Room): Room => ({
  ...room,
  partner: { id: 'B', role: 'guest', name: '', recaps: {}, plans: {}, left: true, updatedAt: 0 },
});
