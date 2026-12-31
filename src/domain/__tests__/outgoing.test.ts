import { outgoing } from '../outgoing';
import { addGoal, completePlan, startGoalEdits } from '../plan';
import { setAnswer } from '../recap';
import { addYear } from '../years';
import { asMe, asPartner, lockSheet, makeRoom, NOW, openRecap, swap } from './helpers';

const goal = (id: string, text: string) => ({ id, text });

it('2025년은 열렸고 2026년은 쓰는 중이면 2026년 답은 나가지 않는다', () => {
  let room = asMe(makeRoom(), (r) => addYear(r, 'recaps', 2025, NOW));
  room = lockSheet(openRecap(room, 2025), 2026);
  room = asMe(room, (r) => setAnswer(r, 2026, 'q1', '아직 비밀'));
  const out = outgoing(room.me);
  expect(Object.keys(out.recaps)).toEqual(['2025']);
  expect(out.side).toMatchObject({ recapsDone: ['2025'] });
  expect(Object.keys(out.sheets)).toEqual(['2025', '2026']);
  expect(JSON.stringify(out)).not.toContain('아직 비밀');
});

it('완료하지 않은 목표는 해만 나가고 내용은 나가지 않는다', () => {
  const room = asMe(makeRoom(), (r) => addGoal(r, 2027, goal('g1', '몰래 준비')));
  const out = outgoing(room.me);
  expect(out.side).toMatchObject({ planYears: ['2027'], plansDone: [] });
  expect(out.plans).toEqual({});
  expect(JSON.stringify(out)).not.toContain('몰래 준비');
});

it('고치는 중인 목표는 나가지 않는다', () => {
  let room = asMe(makeRoom(), (r) => addGoal(r, 2027, goal('g1', '책 읽기')));
  room = asMe(room, (r) => completePlan(r, 2027));
  room = asMe(room, (r) => startGoalEdits(r, 2027));
  room = asMe(room, (r) => addGoal(r, 2027, goal('g2', '고치는 중')));
  const out = outgoing(room.me);
  expect(out.plans['2027']).toEqual({ goals: [{ id: 'g1', text: '책 읽기', done: false }] });
  expect(JSON.stringify(out)).not.toContain('고치는 중');
});

it('undefined인 값은 키를 만들지 않는다', () => {
  const guest = outgoing(swap(makeRoom()).me);
  expect(guest.side).not.toHaveProperty('since');
  expect(guest.side).not.toHaveProperty('left');
});

it('나가면 역할과 나갔다는 표시만 남는다', () => {
  const room = asPartner(openRecap(makeRoom(), 2026), (r) => r.me);
  expect(outgoing({ ...room.me, left: true })).toEqual({
    side: { role: 'host', left: true },
    sheets: {},
    recaps: {},
    plans: {},
  });
});
