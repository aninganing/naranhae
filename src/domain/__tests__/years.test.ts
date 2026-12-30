import { addQuestion } from '../sheet';
import {
  addYear,
  addableYears,
  canRemoveYear,
  initialYears,
  parseSinceYear,
  removeYear,
  setSinceYear,
  sinceYear,
  yearsOf,
} from '../years';
import { asMe, asPartner, makeRoom, NOW, partnerLeaves } from './helpers';

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);

describe('시작하는 해', () => {
  it.each([
    ['1월 1일은 지난해 결산과 올해 목표', day(2027, 1, 1), 2020, 2026, 2027],
    ['6월 30일도 지난해 결산과 올해 목표', day(2027, 6, 30), 2020, 2026, 2027],
    ['7월 1일부터 올해 결산과 내년 목표', day(2027, 7, 1), 2020, 2027, 2028],
    ['12월 31일은 올해 결산과 내년 목표', day(2027, 12, 31), 2020, 2027, 2028],
    ['올해 처음 만났고 상반기면 둘 다 올해', day(2027, 3, 1), 2027, 2027, 2027],
    ['올해 처음 만났고 하반기면 올해 결산과 내년 목표', day(2027, 9, 1), 2027, 2027, 2028],
  ])('%s', (_, now, since, recap, plan) => {
    expect(initialYears(now, since)).toEqual({ recap, plan });
  });
});

describe('처음 만난 해', () => {
  it.each([
    ['2021', 2021],
    [' 2021 ', 2021],
    ['1950', 1950],
    ['2026', 2026],
    ['1949', null],
    ['2027', null],
    ['21', null],
    ['이천', null],
    ['', null],
  ])('"%s" → %s', (text, year) => {
    expect(parseSinceYear(text, NOW)).toBe(year);
  });

  it('들어온 사람도 만든 사람이 적은 해를 쓴다', () => {
    const room = asPartner(makeRoom(), (r) => r.me);
    expect(room.partner?.since).toBeUndefined();
    expect(sinceYear(room)).toBe(2023);
  });

  it('나중에 고친 쪽을 따른다', () => {
    let room = asPartner(makeRoom(), (r) => setSinceYear(r, 2020, day(2026, 12, 31)));
    expect(sinceYear(room)).toBe(2020);
    room = asMe(room, (r) => setSinceYear(r, 2022, day(2027, 1, 2)));
    expect(sinceYear(room)).toBe(2022);
  });

  it('내 시계가 느려도 방금 고친 것이 반영된다', () => {
    const room = asPartner(makeRoom(), (r) => setSinceYear(r, 2020, day(2027, 5, 1)));
    expect(sinceYear(asMe(room, (r) => setSinceYear(r, 2021, day(2026, 12, 30))))).toBe(2021);
  });

  it('시각이 같으면 만든 사람 쪽을 따라 두 폰이 같은 결과를 본다', () => {
    const { me, partner } = makeRoom();
    const host = { ...me, since: { year: 2020, at: 5 } };
    const guest = { ...partner!, since: { year: 2021, at: 5 } };
    expect(sinceYear({ me: host, partner: guest })).toBe(2020);
    expect(sinceYear({ me: guest, partner: host })).toBe(2020);
  });

  it('범위를 벗어난 해로는 고칠 수 없다', () => {
    const room = makeRoom();
    expect(setSinceYear(room, 2027, NOW)).toBe(room.me);
    expect(setSinceYear(room, 1949, NOW)).toBe(room.me);
  });
});

describe('연도 목록과 추가', () => {
  it('처음 만난 해부터 결산은 올해, 목표는 내년까지 고른다', () => {
    const room = makeRoom();
    expect(addableYears(room, 'recaps', day(2026, 12, 31))).toEqual([2025, 2024, 2023]);
    expect(addableYears(room, 'plans', day(2026, 12, 31))).toEqual([2026, 2025, 2024, 2023]);
  });

  it('1월 1일이 되면 고를 수 있는 해가 하나 늘어난다', () => {
    const room = makeRoom();
    expect(addableYears(room, 'recaps', day(2027, 1, 1))).toEqual([2027, 2025, 2024, 2023]);
    expect(addableYears(room, 'plans', day(2027, 1, 1))).toEqual([2028, 2026, 2025, 2024, 2023]);
  });

  it('한 명이 추가하면 상대 목록에도 최근 순으로 보인다', () => {
    const room = asPartner(makeRoom(), (r) => addYear(r, 'recaps', 2024, NOW));
    expect(yearsOf(room, 'recaps')).toEqual([2026, 2024]);
    expect(yearsOf(room, 'plans')).toEqual([2027]);
    expect(addableYears(room, 'recaps', NOW)).toEqual([2025, 2023]);
  });

  it('고를 수 없는 해나 이미 있는 해는 추가되지 않는다', () => {
    const room = makeRoom();
    expect(addYear(room, 'recaps', 2027, NOW)).toBe(room.me);
    expect(addYear(room, 'recaps', 2022, NOW)).toBe(room.me);
    expect(addYear(room, 'recaps', 2026, NOW)).toBe(room.me);
  });

  it('처음 만난 해를 늦춰도 전에 만든 해는 남는다', () => {
    let room = asMe(makeRoom(), (r) => addYear(r, 'recaps', 2023, NOW));
    room = asMe(room, (r) => setSinceYear(r, 2025, NOW));
    expect(yearsOf(room, 'recaps')).toEqual([2026, 2023]);
    expect(addableYears(room, 'recaps', NOW)).toEqual([2025]);
  });
});

describe('해 빼기', () => {
  const added = () => asMe(makeRoom(), (r) => addYear(r, 'recaps', 2024, NOW));

  it('내가 추가했고 아무것도 적지 않은 해는 뺄 수 있다', () => {
    const room = added();
    expect(canRemoveYear(room, 'recaps', 2024)).toBe(true);
    expect(yearsOf(asMe(room, (r) => removeYear(r, 'recaps', 2024)), 'recaps')).toEqual([2026]);
  });

  it('내가 질문을 추가한 해는 뺄 수 없다', () => {
    const room = asMe(added(), (r) => addQuestion(r, 2024, { id: 'x1', text: '질문' }));
    expect(canRemoveYear(room, 'recaps', 2024)).toBe(false);
    expect(removeYear(room, 'recaps', 2024)).toBe(room.me);
  });

  it('상대 쪽에 기록이 있는 해는 뺄 수 없다', () => {
    const room = asPartner(added(), (r) => addQuestion(r, 2024, { id: 'x1', text: '질문' }));
    expect(canRemoveYear(room, 'recaps', 2024)).toBe(false);
    expect(canRemoveYear(makeRoom(), 'recaps', 2026)).toBe(false);
    expect(canRemoveYear(makeRoom(), 'plans', 2027)).toBe(false);
  });

  it('상대만 추가한 해는 내가 뺄 수 없다', () => {
    const room = asPartner(makeRoom(), (r) => addYear(r, 'plans', 2025, NOW));
    expect(canRemoveYear(room, 'plans', 2025)).toBe(false);
  });
});

it('상대가 나간 뒤에는 해와 처음 만난 해를 바꿀 수 없다', () => {
  const room = partnerLeaves(asMe(makeRoom(), (r) => addYear(r, 'recaps', 2024, NOW)));
  expect(yearsOf(room, 'recaps')).toEqual([2026, 2024]);
  expect(addableYears(room, 'recaps', NOW)).toEqual([]);
  expect(addYear(room, 'recaps', 2025, NOW)).toBe(room.me);
  expect(removeYear(room, 'recaps', 2024)).toBe(room.me);
  expect(setSinceYear(room, 2020, NOW)).toBe(room.me);
});
