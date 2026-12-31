import {
  canSubmitRecap,
  isRecapOpen,
  recapStatus,
  remainingAnswers,
  reopenRecap,
  setAnswer,
  submitRecap,
} from '../recap';
import { addQuestion, confirmSheet } from '../sheet';
import {
  answerAll,
  asMe,
  asPartner,
  finishRecap,
  lockSheet,
  makeRoom,
  openRecap,
  partnerLeaves,
  swap,
} from './helpers';

const Y = 2026;

describe('답 쓰기', () => {
  it('질문지가 확정되기 전에는 쓸 수 없다', () => {
    const room = asMe(makeRoom(), (r) => confirmSheet(r, Y));
    expect(setAnswer(room, Y, 'q1', '답')).toBe(room.me);
    expect(setAnswer({ ...room, partner: null }, Y, 'q1', '답')).toBe(room.me);
  });

  it('쓴 그대로 저장하고 500자에서 자른다', () => {
    const room = lockSheet(makeRoom(), Y);
    expect(setAnswer(room, Y, 'q1', ' 쓰는 중 ').recaps[Y]?.answers.q1).toBe(' 쓰는 중 ');
    expect(setAnswer(room, Y, 'q1', '가'.repeat(501)).recaps[Y]?.answers.q1).toHaveLength(500);
  });

  it('질문지에 없는 질문에는 답할 수 없다', () => {
    const room = lockSheet(makeRoom(), Y);
    expect(setAnswer(room, Y, 'x-none', '답')).toBe(room.me);
  });
});

describe('보내기', () => {
  it('모든 질문에 답해야 보낼 수 있다', () => {
    const room = lockSheet(makeRoom(), Y);
    const all = asMe(room, (r) => answerAll(r, Y));
    expect(canSubmitRecap(all, Y)).toBe(true);
    const blank = asMe(all, (r) => setAnswer(r, Y, 'q3', ' \n '));
    expect(canSubmitRecap(blank, Y)).toBe(false);
    expect(submitRecap(blank, Y)).toBe(blank.me);
  });

  it('보낸 뒤에는 고치기를 눌러야 답을 바꿀 수 있다', () => {
    const sent = asMe(lockSheet(makeRoom(), Y), (r) => finishRecap(r, Y));
    expect(setAnswer(sent, Y, 'q1', '바꿈')).toBe(sent.me);
    const again = asMe(sent, (r) => reopenRecap(r, Y));
    expect(setAnswer(again, Y, 'q1', '바꿈').recaps[Y]?.answers.q1).toBe('바꿈');
  });
});

describe('열림', () => {
  it('나만 완료하거나 상대만 완료하면 열리지 않는다', () => {
    const room = asMe(lockSheet(makeRoom(), Y), (r) => finishRecap(r, Y));
    expect(isRecapOpen(room, Y)).toBe(false);
    expect(isRecapOpen(swap(room), Y)).toBe(false);
  });

  it('둘 다 완료하면 열리고 다른 해는 그대로다', () => {
    const room = openRecap(makeRoom(), Y);
    expect(isRecapOpen(room, Y)).toBe(true);
    expect(isRecapOpen(room, 2025)).toBe(false);
  });

  it('둘 다 완료 표시가 있어도 질문지가 다르면 열리지 않는다', () => {
    const room = openRecap(makeRoom(), Y);
    const other = { ...room.partner!, recaps: { [Y]: { ...room.partner!.recaps[Y]!, sheetSig: 'q1' } } };
    expect(isRecapOpen({ ...room, partner: other }, Y)).toBe(false);
  });

  it('열린 결산은 고치거나 완료를 취소할 수 없다', () => {
    const room = openRecap(makeRoom(), Y);
    expect(setAnswer(room, Y, 'q1', '바꿈')).toBe(room.me);
    expect(reopenRecap(room, Y)).toBe(room.me);
  });
});

it('상태가 질문 고르기 → 쓰기 → 기다리기 → 열림으로 바뀐다', () => {
  let room = makeRoom();
  expect(recapStatus(room, Y)).toEqual({ kind: 'choosing' });
  room = lockSheet(room, Y);
  expect(recapStatus(room, Y)).toEqual({ kind: 'writing', answered: 0, total: 9, partnerDone: false });
  room = asPartner(room, (r) => finishRecap(r, Y));
  room = asMe(room, (r) => setAnswer(r, Y, 'q1', '답'));
  expect(recapStatus(room, Y)).toEqual({ kind: 'writing', answered: 1, total: 9, partnerDone: true });
  expect(recapStatus(swap(room), Y)).toEqual({ kind: 'waiting' });
  room = asMe(room, (r) => finishRecap(r, Y));
  expect(recapStatus(room, Y)).toEqual({ kind: 'opened' });
});

describe('상대가 나간 뒤', () => {
  const left = () => {
    let room = asMe(makeRoom(), (r) => addQuestion(r, Y, { id: 'xA', text: '내 질문' }));
    room = asPartner(room, (r) => addQuestion(r, Y, { id: 'xB', text: '상대 질문' }));
    return partnerLeaves(openRecap(room, Y));
  };

  it('따로 표시하고 아무것도 고칠 수 없다', () => {
    const room = left();
    expect(recapStatus(room, Y)).toEqual({ kind: 'partnerLeft' });
    expect(setAnswer(room, Y, 'q1', '바꿈')).toBe(room.me);
    expect(reopenRecap(room, Y)).toBe(room.me);
  });

  it('내 답은 모두 남고, 상대가 추가한 질문은 글 없이 남는다', () => {
    const rest = remainingAnswers(left().me, Y);
    expect(rest).toHaveLength(11);
    expect(rest[0]).toEqual({ id: 'q1', question: '가장 행복했던 기억', answer: '지우 q1' });
    expect(rest[9]).toEqual({ id: 'xA', question: '내 질문', answer: '지우 xA' });
    expect(rest[10]).toEqual({ id: 'xB', question: null, answer: '지우 xB' });
  });
});
