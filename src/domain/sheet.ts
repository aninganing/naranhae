import { limits } from './limits';
import { latest, partnerLeft, recapOf, sideOf, stampAfter, withRecap } from './side';
import type { Extra, Question, Role, Room, Side } from './types';

/** 문구를 다듬어도 되지만 id는 바꾸지 않는다. 지난 결산의 지문이 id로 만들어져 있다. */
export function baseQuestions(year: number): Question[] {
  return [
    '가장 행복했던 기억',
    '가장 후회되는 선택',
    '가장 잘한 선택',
    '처음 도전해본 일',
    '올해의 맛집',
    '가장 기억에 남는 날',
    '올해의 비밀',
    '올해의 소비 3',
    `${year + 1}의 나에게 (다짐)`,
  ].map((text, index) => ({ id: `q${index + 1}`, text, by: 'base' }));
}

const markOf = (room: Room, year: number, id: string) =>
  latest(room, (side) => recapOf(side, year).base[id]);

const isOff = (room: Room, year: number, id: string) => markOf(room, year, id)?.off ?? false;

/** 이 해에 답할 질문. 두 폰에서 순서가 같다. */
export function questionsOf(room: Room, year: number): Question[] {
  const extras = (role: Role): Question[] =>
    recapOf(sideOf(room, role), year).extras.map(({ id, text }) => ({ id, text, by: role }));
  return [
    ...baseQuestions(year).filter((q) => !isOff(room, year, q.id)),
    ...extras('host'),
    ...extras('guest'),
  ];
}

/** '뺀 질문'에 모이는 기본 질문 */
export const removedQuestions = (room: Room, year: number): Question[] =>
  baseQuestions(year).filter((q) => isOff(room, year, q.id));

/** 질문지의 지문. 기본 질문은 문구가 바뀌어도 같도록 id만 넣는다. */
export const signature = (room: Room, year: number): string =>
  questionsOf(room, year)
    .map((q) => (q.by === 'base' ? q.id : `${q.id}:${q.text}`))
    .join('\n');

export type SheetState = {
  mine: boolean;
  theirs: boolean;
  /** 둘 다 확인해서 확정됨 */
  locked: boolean;
  /** 내가 확인한 뒤 질문이 바뀌어 다시 확인해야 함 */
  changed: boolean;
};

export function sheetState(room: Room, year: number): SheetState {
  const now = signature(room, year);
  const confirmed = recapOf(room.me, year).sheetSig;
  const mine = now !== '' && confirmed === now;
  const theirs = now !== '' && recapOf(room.partner, year).sheetSig === now;
  return { mine, theirs, locked: mine && theirs, changed: confirmed !== '' && !mine };
}

export const canEditSheet = (room: Room, year: number): boolean =>
  !partnerLeft(room) && !sheetState(room, year).locked;

function markBase(room: Room, year: number, id: string, off: boolean, now: number): Side {
  if (isOff(room, year, id) === off) return room.me;
  const { base } = recapOf(room.me, year);
  const at = stampAfter(now, markOf(room, year, id));
  return withRecap(room.me, year, { base: { ...base, [id]: { off, at } }, sheetSig: '' });
}

/** 기본 질문은 누구나, 추가한 질문은 추가한 사람만 뺀다. */
export function removeQuestion(room: Room, year: number, id: string, now: number): Side {
  if (!canEditSheet(room, year)) return room.me;
  if (baseQuestions(year).some((q) => q.id === id)) return markBase(room, year, id, true, now);
  const { extras } = recapOf(room.me, year);
  if (!extras.some((q) => q.id === id)) return room.me;
  return withRecap(room.me, year, { extras: extras.filter((q) => q.id !== id), sheetSig: '' });
}

export function restoreQuestion(room: Room, year: number, id: string, now: number): Side {
  return canEditSheet(room, year) ? markBase(room, year, id, false, now) : room.me;
}

export function addQuestion(room: Room, year: number, { id, text }: Extra): Side {
  const { extras } = recapOf(room.me, year);
  // 줄바꿈은 지문의 구분자라서 질문 안에 남기지 않는다.
  const clean = text.trim().replace(/\s+/g, ' ');
  const allowed =
    canEditSheet(room, year) &&
    clean !== '' &&
    clean.length <= limits.question &&
    extras.length < limits.extras;
  if (!allowed) return room.me;
  return withRecap(room.me, year, { extras: [...extras, { id, text: clean }], sheetSig: '' });
}

/** '이 질문지로 할게요' */
export function confirmSheet(room: Room, year: number): Side {
  const sheetSig = signature(room, year);
  if (!canEditSheet(room, year) || sheetSig === '') return room.me;
  return withRecap(room.me, year, { sheetSig });
}
