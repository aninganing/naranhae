import {
  addQuestion,
  baseQuestions,
  confirmSheet,
  questionsOf,
  removedQuestions,
  removeQuestion,
  restoreQuestion,
  sheetState,
  signature,
} from '../sheet';
import type { Room } from '../types';
import { asMe, asPartner, lockSheet, makeRoom, partnerLeaves, swap } from './helpers';

const Y = 2026;
const ids = (room: Room) => questionsOf(room, Y).map((q) => q.id);
const removeAll = (room: Room) =>
  baseQuestions(Y).reduce((r, q) => asMe(r, (x) => removeQuestion(x, Y, q.id, 10)), room);

it('기본 질문은 9개이고 마지막 질문에 다음 해가 들어간다', () => {
  expect(baseQuestions(Y)).toHaveLength(9);
  expect(baseQuestions(Y)[8]?.text).toBe('2027의 나에게 (다짐)');
});

it('기본 질문, 만든 사람, 들어온 사람 순서이고 두 폰에서 같다', () => {
  let room = asPartner(makeRoom(), (r) => addQuestion(r, Y, { id: 'xB', text: '민준 질문' }));
  room = asMe(room, (r) => addQuestion(r, Y, { id: 'xA', text: '지우 질문' }));
  expect(ids(room).slice(-3)).toEqual(['q9', 'xA', 'xB']);
  expect(questionsOf(swap(room), Y)).toEqual(questionsOf(room, Y));
  expect(questionsOf(room, Y).slice(-2).map((q) => q.by)).toEqual(['host', 'guest']);
});

describe('기본 질문 빼기와 되돌리기', () => {
  it('뺀 질문은 따로 모이고 상대도 되돌릴 수 있다', () => {
    let room = asMe(makeRoom(), (r) => removeQuestion(r, Y, 'q2', 1));
    expect(ids(room)).not.toContain('q2');
    expect(removedQuestions(room, Y).map((q) => q.id)).toEqual(['q2']);
    room = asPartner(room, (r) => restoreQuestion(r, Y, 'q2', 2));
    expect(ids(room)).toContain('q2');
    expect(removedQuestions(room, Y)).toEqual([]);
  });

  it('둘이 빼고 되돌리면 나중 것을 따른다', () => {
    let room = asMe(makeRoom(), (r) => removeQuestion(r, Y, 'q1', 100));
    room = asPartner(room, (r) => restoreQuestion(r, Y, 'q1', 200));
    room = asMe(room, (r) => removeQuestion(r, Y, 'q1', 300));
    expect(ids(room)).not.toContain('q1');
    expect(ids(swap(room))).not.toContain('q1');
  });

  it('내 시계가 느려도 방금 되돌린 것이 반영된다', () => {
    let room = asPartner(makeRoom(), (r) => removeQuestion(r, Y, 'q1', 9_000));
    room = asMe(room, (r) => restoreQuestion(r, Y, 'q1', 10));
    expect(ids(room)).toContain('q1');
  });
});

describe('질문 추가', () => {
  it('앞뒤 공백과 줄바꿈을 정리하고, 빈 질문은 넣지 않는다', () => {
    const room = makeRoom();
    const me = addQuestion(room, Y, { id: 'x1', text: '  가장\n웃은 날 ' });
    expect(me.recaps[Y]?.extras).toEqual([{ id: 'x1', text: '가장 웃은 날' }]);
    expect(addQuestion(room, Y, { id: 'x1', text: '  ' })).toBe(room.me);
  });

  it('24자까지, 한 사람당 10개까지다', () => {
    let room = makeRoom();
    expect(addQuestion(room, Y, { id: 'x', text: '가'.repeat(25) })).toBe(room.me);
    for (let i = 0; i < 10; i++) {
      room = asMe(room, (r) => addQuestion(r, Y, { id: `x${i}`, text: '가'.repeat(24) }));
    }
    expect(room.me.recaps[Y]?.extras).toHaveLength(10);
    expect(addQuestion(room, Y, { id: 'x10', text: '하나 더' })).toBe(room.me);
    const partner = asPartner(room, (r) => addQuestion(r, Y, { id: 'y', text: '상대 질문' }));
    expect(ids(partner)).toHaveLength(20);
  });

  it('추가한 사람만 뺄 수 있다', () => {
    const room = asPartner(makeRoom(), (r) => addQuestion(r, Y, { id: 'xB', text: '질문' }));
    expect(removeQuestion(room, Y, 'xB', 1)).toBe(room.me);
    expect(ids(asPartner(room, (r) => removeQuestion(r, Y, 'xB', 1)))).not.toContain('xB');
  });
});

describe('확인과 확정', () => {
  it('둘 다 확인해야 확정된다', () => {
    const mine = asMe(makeRoom(), (r) => confirmSheet(r, Y));
    expect(sheetState(mine, Y)).toEqual({ mine: true, theirs: false, locked: false, changed: false });
    expect(sheetState(lockSheet(makeRoom(), Y), Y).locked).toBe(true);
  });

  it('질문이 하나도 없으면 확인도 확정도 되지 않는다', () => {
    const room = removeAll(makeRoom());
    expect(signature(room, Y)).toBe('');
    expect(confirmSheet(room, Y)).toBe(room.me);
    expect(sheetState(room, Y)).toEqual({ mine: false, theirs: false, locked: false, changed: false });
  });

  it('나만 확인했을 때 상대가 질문을 바꾸면 확인이 풀린다', () => {
    let room = asMe(makeRoom(), (r) => confirmSheet(r, Y));
    room = asPartner(room, (r) => addQuestion(r, Y, { id: 'xB', text: '새 질문' }));
    expect(sheetState(room, Y)).toMatchObject({ mine: false, changed: true });
    room = asPartner(room, (r) => confirmSheet(r, Y));
    expect(sheetState(room, Y).locked).toBe(false);
  });

  it('내가 질문을 바꾸면 내 확인도 풀린다', () => {
    const room = asMe(makeRoom(), (r) => confirmSheet(r, Y));
    expect(sheetState(asMe(room, (r) => removeQuestion(r, Y, 'q1', 1)), Y).mine).toBe(false);
  });

  it('둘 다 확인한 뒤에는 질문을 바꿀 수 없다', () => {
    let room = asMe(makeRoom(), (r) => addQuestion(r, Y, { id: 'xA', text: '질문' }));
    room = asMe(room, (r) => removeQuestion(r, Y, 'q2', 1));
    room = lockSheet(room, Y);
    expect(addQuestion(room, Y, { id: 'x2', text: '하나 더' })).toBe(room.me);
    expect(removeQuestion(room, Y, 'q1', 5)).toBe(room.me);
    expect(removeQuestion(room, Y, 'xA', 5)).toBe(room.me);
    expect(restoreQuestion(room, Y, 'q2', 5)).toBe(room.me);
  });

  it('지문에 기본 질문의 문구는 들어가지 않고 추가한 질문의 내용은 들어간다', () => {
    const room = asMe(makeRoom(), (r) => addQuestion(r, Y, { id: 'xA', text: '웃은 날' }));
    const sig = signature(room, Y);
    for (const q of baseQuestions(Y)) {
      expect(sig).toContain(q.id);
      expect(sig).not.toContain(q.text);
    }
    expect(sig).toContain('xA:웃은 날');
  });
});

it('상대가 나간 뒤에는 질문을 바꾸거나 확인할 수 없다', () => {
  const room = partnerLeaves(makeRoom());
  expect(addQuestion(room, Y, { id: 'x', text: '질문' })).toBe(room.me);
  expect(removeQuestion(room, Y, 'q1', 1)).toBe(room.me);
  expect(confirmSheet(room, Y)).toBe(room.me);
});
