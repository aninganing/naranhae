import {
  addGoal,
  changeGoal,
  cheer,
  completePlan,
  isPlanOpen,
  percent,
  planStatus,
  removeGoal,
  saveGoalEdits,
  startGoalEdits,
  toggleGoal,
} from '../plan';
import type { Room } from '../types';
import { asMe, asPartner, makeRoom, partnerLeaves, swap } from './helpers';

const Y = 2027;
const add = (room: Room, id = 'g1', text = '책 읽기') => addGoal(room, Y, { id, text });
const finish = (room: Room) => completePlan({ ...room, me: add(room) }, Y);
const opened = () => asPartner(asMe(makeRoom(), finish), finish);
const goals = (room: Room) => room.me.plans[Y]?.goals;

describe('목표 쓰기', () => {
  it('연결 전에도 쓸 수 있다', () => {
    const room = { ...makeRoom(), partner: null };
    expect(add(room).plans[Y]?.goals).toEqual([{ id: 'g1', text: '책 읽기', done: false }]);
  });

  it('60자, 30개까지다', () => {
    let room = makeRoom();
    expect(add(room, 'g', '가'.repeat(61))).toBe(room.me);
    expect(add(room, 'g', ' ')).toBe(room.me);
    for (let i = 0; i < 30; i++) room = asMe(room, (r) => add(r, `g${i}`, '가'.repeat(60)));
    expect(goals(room)).toHaveLength(30);
    expect(add(room, 'g30')).toBe(room.me);
    expect(changeGoal(room, Y, 'g0', '나'.repeat(61)).plans[Y]?.goals[0]?.text).toHaveLength(60);
  });

  it('1개 이상 적어야 완료할 수 있고, 빈 목표는 빠진다', () => {
    let room = makeRoom();
    expect(completePlan(room, Y)).toBe(room.me);
    room = asMe(room, (r) => add(r, 'g1'));
    room = asMe(room, (r) => add(r, 'g2'));
    room = asMe(room, (r) => changeGoal(r, Y, 'g1', '  '));
    expect(completePlan(room, Y).plans[Y]).toEqual({
      done: true,
      goals: [{ id: 'g2', text: '책 읽기', done: false }],
    });
    room = asMe(room, (r) => removeGoal(r, Y, 'g2'));
    expect(completePlan(room, Y)).toBe(room.me);
  });
});

describe('열림과 체크', () => {
  it('둘 다 완료해야 열린다', () => {
    const room = asMe(makeRoom(), finish);
    expect(isPlanOpen(room, Y)).toBe(false);
    expect(isPlanOpen(swap(room), Y)).toBe(false);
    expect(isPlanOpen(opened(), Y)).toBe(true);
  });

  it('열리기 전에는 체크할 수 없다', () => {
    const room = asMe(makeRoom(), finish);
    expect(toggleGoal(room, Y, 'g1')).toBe(room.me);
  });

  it('열린 뒤에는 체크하고 풀 수 있다', () => {
    let room = asMe(opened(), (r) => toggleGoal(r, Y, 'g1'));
    expect(goals(room)?.[0]?.done).toBe(true);
    room = asMe(room, (r) => toggleGoal(r, Y, 'g1'));
    expect(goals(room)?.[0]?.done).toBe(false);
  });

  it('상태가 적는 중 → 기다리기 → 열림으로 바뀐다', () => {
    const room = asMe(makeRoom(), finish);
    expect(planStatus(makeRoom(), Y)).toEqual({ kind: 'writing', partnerDone: false });
    expect(planStatus(swap(room), Y)).toEqual({ kind: 'writing', partnerDone: true });
    expect(planStatus(room, Y)).toEqual({ kind: 'waiting' });
    expect(planStatus(opened(), Y)).toEqual({ kind: 'opened' });
  });
});

describe('완료한 뒤 고치기', () => {
  it('고치기를 누르기 전에는 바꿀 수 없다', () => {
    const room = opened();
    expect(add(room, 'g2')).toBe(room.me);
    expect(changeGoal(room, Y, 'g1', '바꿈')).toBe(room.me);
    expect(removeGoal(room, Y, 'g1')).toBe(room.me);
  });

  it('고치는 동안 보이는 목표는 그대로이고, 마치면 바뀐다', () => {
    let room = asMe(opened(), (r) => toggleGoal(r, Y, 'g1'));
    room = asMe(room, (r) => startGoalEdits(r, Y));
    room = asMe(room, (r) => add(r, 'g2', '달리기'));
    expect(goals(room)).toHaveLength(1);
    expect(toggleGoal(room, Y, 'g1')).toBe(room.me);
    room = asMe(room, (r) => saveGoalEdits(r, Y));
    expect(room.me.plans[Y]).toEqual({
      done: true,
      goals: [
        { id: 'g1', text: '책 읽기', done: true },
        { id: 'g2', text: '달리기', done: false },
      ],
    });
  });

  it('고치기를 다시 눌러도 쓰던 내용이 남는다', () => {
    let room = asMe(opened(), (r) => startGoalEdits(r, Y));
    room = asMe(room, (r) => add(r, 'g2'));
    expect(startGoalEdits(room, Y)).toBe(room.me);
  });

  it('목표를 모두 지운 채로는 마칠 수 없다', () => {
    let room = asMe(opened(), (r) => startGoalEdits(r, Y));
    room = asMe(room, (r) => removeGoal(r, Y, 'g1'));
    expect(saveGoalEdits(room, Y)).toBe(room.me);
    expect(isPlanOpen(room, Y)).toBe(true);
  });
});

describe('달성률', () => {
  const list = (done: number, total: number) =>
    Array.from({ length: total }, (_, i) => ({ id: `${i}`, text: '목표', done: i < done }));

  it.each([
    [0, 0, 0],
    [0, 3, 0],
    [1, 3, 33],
    [2, 3, 67],
    [29, 30, 97],
    [3, 3, 100],
  ])('%i / %i → %i%%', (done, total, result) => {
    expect(percent(list(done, total))).toBe(result);
  });

  it.each([
    [0, '이제 시작이에요. 하나만 먼저 해봐요'],
    [1, '잘하고 있어요. 이대로 힘내요!'],
    [49, '잘하고 있어요. 이대로 힘내요!'],
    [50, '절반 넘었어요. 끝까지 힘내요!'],
    [99, '절반 넘었어요. 끝까지 힘내요!'],
    [100, '다 해냈어요! 정말 멋졌어요'],
  ])('%i%% 문구', (value, text) => {
    expect(cheer(value)).toBe(text);
  });
});

it('상대가 나간 뒤에는 읽기만 할 수 있다', () => {
  const room = partnerLeaves(opened());
  expect(planStatus(room, Y)).toEqual({ kind: 'partnerLeft' });
  expect(goals(room)).toHaveLength(1);
  expect(toggleGoal(room, Y, 'g1')).toBe(room.me);
  expect(startGoalEdits(room, Y)).toBe(room.me);
  const writing = partnerLeaves(makeRoom());
  expect(add(writing)).toBe(writing.me);
  expect(completePlan(writing, Y)).toBe(writing.me);
});
