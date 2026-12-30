import { createGuest, createHost } from '../room';
import { addYear, yearsOf } from '../years';
import { makeRoom, NOW } from './helpers';

it('만든 사람은 이번 결산과 다음 해 목표로 시작한다', () => {
  const me = createHost({ id: 'A', name: ' 지우 ', sinceYear: 2023, now: NOW });
  expect(me).toMatchObject({ role: 'host', name: '지우', since: { year: 2023 } });
  expect(yearsOf({ me, partner: null }, 'recaps')).toEqual([2026]);
  expect(yearsOf({ me, partner: null }, 'plans')).toEqual([2027]);
});

it('이름은 12자까지다', () => {
  expect(createHost({ id: 'A', name: '가'.repeat(13), sinceYear: 2023, now: NOW }).name).toHaveLength(12);
});

it('올해 처음 만난 두 사람이 상반기에 시작하면 올해 결산과 올해 목표다', () => {
  const me = createHost({ id: 'A', name: '지우', sinceYear: 2027, now: new Date(2027, 1, 1) });
  expect(Object.keys(me.recaps)).toEqual(['2027']);
  expect(Object.keys(me.plans)).toEqual(['2027']);
});

it('들어온 사람은 만든 사람 쪽에 있는 해로 시작하고 질문은 복사하지 않는다', () => {
  const host = addYear({ me: makeRoom().me, partner: null }, 'recaps', 2024, NOW);
  const guest = createGuest({ id: 'B', name: '민준', host, now: new Date(2027, 6, 1) });
  expect(Object.keys(guest.recaps)).toEqual(['2024', '2026']);
  expect(Object.keys(guest.plans)).toEqual(['2027']);
  expect(guest.recaps['2026']).toEqual({ base: {}, extras: [], sheetSig: '', answers: {}, done: false });
  expect(guest).not.toHaveProperty('since');
});
