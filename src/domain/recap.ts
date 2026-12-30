import { limits } from './limits';
import { baseQuestions, questionsOf, sheetState } from './sheet';
import { partnerLeft, recapOf, withRecap } from './side';
import type { Room, Side } from './types';

/** 질문지가 확정됐고 둘 다 완료했을 때만 서로의 답이 열린다. */
export const isRecapOpen = (room: Room, year: number): boolean =>
  !partnerLeft(room) &&
  sheetState(room, year).locked &&
  recapOf(room.me, year).done &&
  recapOf(room.partner, year).done;

const canWrite = (room: Room, year: number): boolean =>
  !partnerLeft(room) && sheetState(room, year).locked && !recapOf(room.me, year).done;

const answeredCount = (room: Room, year: number): number => {
  const { answers } = recapOf(room.me, year);
  return questionsOf(room, year).filter((q) => answers[q.id]?.trim()).length;
};

export function setAnswer(room: Room, year: number, questionId: string, text: string): Side {
  const known = questionsOf(room, year).some((q) => q.id === questionId);
  if (!canWrite(room, year) || !known) return room.me;
  const { answers } = recapOf(room.me, year);
  return withRecap(room.me, year, {
    answers: { ...answers, [questionId]: text.slice(0, limits.answer) },
  });
}

export const canSubmitRecap = (room: Room, year: number): boolean =>
  canWrite(room, year) && answeredCount(room, year) === questionsOf(room, year).length;

/** '다 적었어요, 보내기' */
export const submitRecap = (room: Room, year: number): Side =>
  canSubmitRecap(room, year) ? withRecap(room.me, year, { done: true }) : room.me;

/** '조금 더 고칠래요'. 이미 열렸으면 되돌릴 수 없다. */
export function reopenRecap(room: Room, year: number): Side {
  const allowed =
    !partnerLeft(room) && recapOf(room.me, year).done && !isRecapOpen(room, year);
  return allowed ? withRecap(room.me, year, { done: false }) : room.me;
}

export type RecapStatus =
  | { kind: 'choosing' }
  | { kind: 'writing'; answered: number; total: number; partnerDone: boolean }
  | { kind: 'waiting' }
  | { kind: 'opened' }
  | { kind: 'partnerLeft' };

export function recapStatus(room: Room, year: number): RecapStatus {
  if (partnerLeft(room)) return { kind: 'partnerLeft' };
  if (!sheetState(room, year).locked) return { kind: 'choosing' };
  if (isRecapOpen(room, year)) return { kind: 'opened' };
  if (recapOf(room.me, year).done) return { kind: 'waiting' };
  return {
    kind: 'writing',
    answered: answeredCount(room, year),
    total: questionsOf(room, year).length,
    partnerDone: recapOf(room.partner, year).done,
  };
}

export type RemainingAnswer = {
  id: string;
  /** 나간 사람이 추가한 질문은 글이 지워져서 null */
  question: string | null;
  answer: string;
};

/** 상대가 나간 뒤 보여 줄 내 답 */
export function remainingAnswers(me: Side, year: number): RemainingAnswer[] {
  const { answers, extras } = recapOf(me, year);
  const known = [...baseQuestions(year), ...extras];
  const knownIds = new Set(known.map((q) => q.id));
  const lost = Object.keys(answers).filter((id) => !knownIds.has(id));
  return [
    ...known.map(({ id, text }) => ({ id, question: text, answer: answers[id] ?? '' })),
    ...lost.map((id) => ({ id, question: null, answer: answers[id] ?? '' })),
  ].filter(({ answer }) => answer.trim() !== '');
}
