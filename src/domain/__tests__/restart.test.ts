import { addGoal, completePlan, startGoalEdits, toggleGoal } from '../plan';
import { isRecapOpen, setAnswer } from '../recap';
import { movedSide, redoOf, redoYears, trimRedo } from '../restart';
import { addQuestion, confirmSheet, questionsOf, removeQuestion } from '../sheet';
import type { Room } from '../types';
import { sinceYear } from '../years';
import { asMe, asPartner, lockSheet, makeRoom, NOW, openRecap, partnerLeaves, swap } from './helpers';

const Y = 2026;
const PLAN = 2027;
const move = (room: Room): Room => ({ me: movedSide(room, NOW), partner: null });

it('열렸던 결산도 답은 남기고 완료 전으로 돌린다', () => {
  const opened = openRecap(makeRoom(), Y);
  expect(isRecapOpen(opened, Y)).toBe(true);
  const { me } = move(opened);
  expect(me.recaps[Y]).toMatchObject({ done: false, sheetSig: '' });
  expect(me.recaps[Y]!.answers.q1).toBe('지우 q1');
});

it('상대가 뺀 질문은 빠진 채로 두고, 상대가 추가한 질문과 그 답은 옮기지 않는다', () => {
  let room = asPartner(makeRoom(), (r) => removeQuestion(r, Y, 'q5', NOW.getTime()));
  room = asPartner(room, (r) => addQuestion(r, Y, { id: 'theirs', text: '상대 질문' }));
  room = asMe(room, (r) => addQuestion(r, Y, { id: 'mine', text: '내 질문' }));
  room = lockSheet(room, Y);
  for (const id of ['q1', 'theirs', 'mine']) room = asMe(room, (r) => setAnswer(r, Y, id, id));
  const moved = move(room);
  const ids = questionsOf(moved, Y).map((q) => q.id);
  expect(ids).not.toContain('q5');
  expect(ids).not.toContain('theirs');
  expect(ids).toContain('mine');
  expect(moved.me.recaps[Y]!.answers).toEqual({ q1: 'q1', mine: 'mine' });
});

it('들어온 사람이 옮기면 만든 사람이 되고, 상대가 적은 처음 만난 해를 갖는다', () => {
  const moved = move(swap(makeRoom()));
  expect(moved.me).toMatchObject({ id: 'B', role: 'host', name: '민준' });
  expect(sinceYear(moved)).toBe(2023);
});

it('상대가 이미 나가서 처음 만난 해를 모르면 비워 둔다', () => {
  const { me } = move(partnerLeaves(swap(makeRoom())));
  expect(me).not.toHaveProperty('since');
});

it('목표와 체크를 옮기고, 고치는 중인 것이 있으면 그것을 옮긴다', () => {
  let room = asMe(makeRoom(), (r) => addGoal(r, PLAN, { id: 'g1', text: '하나' }));
  room = asPartner(room, (r) => addGoal(r, PLAN, { id: 'g2', text: '둘' }));
  room = asPartner(
    asMe(room, (r) => completePlan(r, PLAN)),
    (r) => completePlan(r, PLAN),
  );
  room = asMe(room, (r) => toggleGoal(r, PLAN, 'g1'));
  room = asMe(room, (r) => startGoalEdits(r, PLAN));
  room = asMe(room, (r) => addGoal(r, PLAN, { id: 'g3', text: '셋' }));
  expect(move(room).me.plans[PLAN]).toEqual({
    done: false,
    goals: [
      { id: 'g1', text: '하나', done: true },
      { id: 'g3', text: '셋', done: false },
    ],
  });
});

it('전에 완료한 해만 다시 완료하라고 알리고, 질문지를 확인하면 상대를 기다린다', () => {
  let before = openRecap(makeRoom(), Y);
  before = asMe(before, (r) => addGoal(r, PLAN, { id: 'g1', text: '하나' }));
  const redo = redoYears(before);
  expect(redo).toEqual({ recaps: ['2026'], plans: [], sheets: [] });
  const moved = move(before);
  expect(redoOf(moved, redo, 'recaps', Y)).toBe('complete');
  expect(redoOf(moved, redo, 'plans', PLAN)).toBeNull();
  expect(redoOf(asMe(moved, (r) => confirmSheet(r, Y)), redo, 'recaps', Y)).toBeNull();
});

it('다시 완료하면 알림을 지우고, 완료하기 전에 또 옮기면 이어 간다', () => {
  let before = asMe(makeRoom(), (r) => addGoal(r, PLAN, { id: 'g1', text: '하나' }));
  before = asMe(before, (r) => completePlan(r, PLAN));
  const redo = redoYears(before);
  const moved = move(before);
  expect(redoYears(moved, redo)).toEqual(redo);
  expect(trimRedo(moved.me, redo)).toEqual(redo);
  expect(trimRedo(completePlan(moved, PLAN), redo)).toBeUndefined();
});

it('질문지만 확인했던 결산은 질문지를 다시 확인하라고 알리고, 확인하면 지운다', () => {
  const before = lockSheet(makeRoom(), Y);
  const redo = redoYears(before);
  expect(redo).toEqual({ recaps: [], plans: [], sheets: ['2026'] });
  const moved = move(before);
  expect(redoOf(moved, redo, 'recaps', Y)).toBe('sheet');
  expect(redoYears(moved, redo)).toEqual(redo);
  expect(trimRedo(confirmSheet(moved, Y), redo)).toBeUndefined();
  expect(redoYears(makeRoom()).sheets).toEqual([]);
});
