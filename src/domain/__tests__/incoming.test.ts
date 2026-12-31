import { adoptServer, fromServer } from '../incoming';
import { outgoing } from '../outgoing';
import { addGoal, completePlan, startGoalEdits } from '../plan';
import { setAnswer } from '../recap';
import { addQuestion } from '../sheet';
import type { Room } from '../types';
import { asMe, finishRecap, lockSheet, makeRoom, openRecap } from './helpers';

const Y = 2026;
const PLAN = 2027;
const withGoal = (room: Room, id: string) =>
  asMe(room, (r) => addGoal(r, PLAN, { id, text: `목표 ${id}` }));

describe('서버 문서를 폰의 모양으로', () => {
  it('완료한 내용은 그대로 돌아온다', () => {
    let room = openRecap(makeRoom(), Y);
    room = asMe(withGoal(room, 'g1'), (r) => completePlan(r, PLAN));
    expect(fromServer('A', outgoing(room.me))).toEqual(room.me);
  });

  it('완료하지 않은 답과 목표는 빈 값으로 온다', () => {
    let room = lockSheet(makeRoom(), Y);
    room = withGoal(asMe(room, (r) => setAnswer(r, Y, 'q1', '비밀')), 'g1');
    const side = fromServer('A', outgoing(room.me));
    expect(side.recaps[Y]).toMatchObject({ answers: {}, done: false });
    expect(side.plans[PLAN]).toEqual({ goals: [], done: false });
  });

  it('나간 사람은 글과 이름이 없다', () => {
    const me = { ...openRecap(makeRoom(), Y).me, left: true as const };
    expect(fromServer('A', outgoing(me))).toMatchObject({ left: true, name: '', recaps: {} });
  });
});

describe('다른 기기에서 고친 기록에 맞추기', () => {
  it('이름과 질문지는 서버를 따른다', () => {
    const room = makeRoom();
    const server = {
      ...asMe(room, (r) => addQuestion(r, Y, { id: 'x1', text: '새 질문' })).me,
      name: '새 이름',
    };
    const old = asMe(room, (r) => addQuestion(r, Y, { id: 'x2', text: '예전 질문' })).me;
    const result = adoptServer(old, outgoing(server));
    expect(result.name).toBe('새 이름');
    expect(result.recaps[Y]?.extras).toEqual([{ id: 'x1', text: '새 질문' }]);
  });

  it('완료하지 않은 답과 목표는 폰의 것을 남긴다', () => {
    const room = lockSheet(makeRoom(), Y);
    const local = withGoal(asMe(room, (r) => setAnswer(r, Y, 'q1', '쓰던 답')), 'g1').me;
    const result = adoptServer(local, outgoing(room.me));
    expect(result.recaps[Y]?.answers).toEqual({ q1: '쓰던 답' });
    expect(result.plans[PLAN]?.goals).toHaveLength(1);
  });

  it('서버에서 이미 완료한 해는 폰의 예전 글로 바꾸지 않는다', () => {
    const room = lockSheet(makeRoom(), Y);
    const local = asMe(room, (r) => setAnswer(r, Y, 'q1', '예전 답')).me;
    const done = finishRecap(room, Y);
    expect(adoptServer(local, outgoing(done)).recaps[Y]).toEqual(done.recaps[Y]);
  });

  it('올리지 못한 완료는 글을 남기고 완료만 푼다', () => {
    const room = lockSheet(makeRoom(), Y);
    const local = asMe(
      withGoal(
        asMe(room, (r) => finishRecap(r, Y)),
        'g1',
      ),
      (r) => completePlan(r, PLAN),
    ).me;
    const result = adoptServer(local, outgoing(room.me));
    expect(result.recaps[Y]).toEqual({ ...local.recaps[Y], done: false });
    expect(result.plans[PLAN]).toEqual({ ...local.plans[PLAN], done: false });
  });

  it('고치는 중인 목표는 남긴다', () => {
    const done = asMe(withGoal(makeRoom(), 'g1'), (r) => completePlan(r, PLAN));
    const local = withGoal(
      asMe(done, (r) => startGoalEdits(r, PLAN)),
      'g2',
    ).me;
    const plan = adoptServer(local, outgoing(done.me)).plans[PLAN];
    expect(plan).toMatchObject({ done: true, goals: [{ id: 'g1' }] });
    expect(plan?.draft).toHaveLength(2);
  });

  it('서버에 없는 해도 쓴 글이 있으면 남기고, 비어 있으면 뺀다', () => {
    const room = makeRoom();
    const local = withGoal(room, 'g1').me;
    const server = { ...room.me, plans: {} };
    expect(adoptServer(local, outgoing(server)).plans[PLAN]?.goals).toHaveLength(1);
    expect(adoptServer(room.me, outgoing(server)).plans).toEqual({});
  });

  it('다른 기기에서 방을 나갔으면 나간 상태가 된다', () => {
    const { me } = makeRoom();
    expect(adoptServer(me, outgoing({ ...me, left: true })).left).toBe(true);
  });
});
