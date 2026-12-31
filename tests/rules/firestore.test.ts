import {
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';

import {
  addGoal,
  addQuestion,
  addYear,
  completePlan,
  confirmSheet,
  outgoing,
  reopenRecap,
  saveGoalEdits,
  startGoalEdits,
  toggleGoal,
  type Room,
  type Side,
} from '../../src/domain';
import {
  asMe,
  asPartner,
  finishRecap,
  lockSheet,
  makeRoom,
  NOW,
  openRecap,
} from '../../src/domain/__tests__/helpers';
import { as, CODE, push, roomDoc, seed, sideDoc, startEnv, yearDoc } from './helpers';

const Y = 2026;
const PLAN = 2027;

let env: RulesTestEnvironment;
let a: Firestore; // 만든 사람
let b: Firestore; // 들어온 사람
let c: Firestore; // 방에 없는 사람

beforeAll(async () => {
  env = await startEnv();
  a = as(env, 'A');
  b = as(env, 'B');
  c = as(env, 'C');
});
afterEach(() => env.clearFirestore());
afterAll(() => env.cleanup());

const seedRoom = async (room: Room): Promise<Room> => {
  await seed(env, room.partner ? [room.me, room.partner] : [room.me]);
  return room;
};
const alone = (): Room => ({ ...makeRoom(), partner: null });
const finishPlan = (room: Room, year = PLAN): Side =>
  completePlan({ ...room, me: addGoal(room, year, { id: 'g1', text: '책 읽기' }) }, year);
const openPlan = (room: Room, year = PLAN): Room =>
  asPartner(
    asMe(room, (r) => finishPlan(r, year)),
    (r) => finishPlan(r, year),
  );
const left = (side: Side): Side => ({ ...side, left: true });

const createRoom = (db: Firestore, side: Side, members: string[], code = CODE) => {
  const batch = writeBatch(db);
  batch.set(roomDoc(db, code), { members });
  batch.set(sideDoc(db, side.id, code), outgoing(side).side);
  return batch.commit();
};
const join = (db: Firestore, side: Side, members: string[]) => {
  const batch = writeBatch(db);
  batch.update(roomDoc(db), { members });
  batch.set(sideDoc(db, side.id), outgoing(side).side);
  return batch.commit();
};

describe('방 만들기와 들어가기', () => {
  it('혼자 들어 있는 방을 만들고, 두 번째 사람이 들어온다', async () => {
    const { me, partner } = makeRoom();
    await assertSucceeds(createRoom(a, me, ['A']));
    await assertSucceeds(getDoc(roomDoc(b)));
    await assertSucceeds(join(b, partner!, ['A', 'B']));
    await assertSucceeds(getDoc(sideDoc(b, 'A')));
  });

  it('로그인하지 않으면 아무것도 읽을 수 없다', async () => {
    await seedRoom(alone());
    const nobody = env.unauthenticatedContext().firestore() as unknown as Firestore;
    await assertFails(getDoc(roomDoc(nobody)));
  });

  it('다른 사람을 넣거나 두 명인 채로 방을 만들 수 없다', async () => {
    const { me } = makeRoom();
    await assertFails(createRoom(a, me, ['B']));
    await assertFails(createRoom(a, me, ['A', 'B']));
    await assertFails(createRoom(a, me, ['A'], 'O0I1zz'));
    await assertFails(setDoc(roomDoc(a), { members: ['A'] })); // 내 문서 없이 방만
  });

  it('이미 있는 방을 새 방으로 덮어쓸 수 없다', async () => {
    await seedRoom(alone());
    await assertFails(createRoom(b, { ...makeRoom().me, id: 'B' }, ['B']));
  });

  it('들어가면서 만든 사람을 바꾸거나 순서를 바꿀 수 없다', async () => {
    const { partner } = await seedRoom(alone()).then(makeRoom);
    await assertFails(join(b, partner!, ['B', 'A']));
    await assertFails(join(b, partner!, ['B']));
    await assertFails(join(b, { ...partner!, role: 'host' }, ['A', 'B']));
  });

  it('세 번째 사람은 들어오거나 방을 볼 수 없다', async () => {
    const { partner } = await seedRoom(makeRoom());
    await assertFails(getDoc(roomDoc(c)));
    await assertFails(join(c, { ...partner!, id: 'C' }, ['A', 'B', 'C']));
    await assertFails(join(c, { ...partner!, id: 'C' }, ['A', 'C']));
  });

  it('없는 코드는 없다고 알 수 있다', async () => {
    const snapshot = await assertSucceeds(getDoc(roomDoc(b, 'ZZZZZZ')));
    expect(snapshot.exists()).toBe(false);
  });

  it('만든 사람이 나간 방에는 들어갈 수 없다', async () => {
    const { me } = alone();
    await seed(env, [left(me)]);
    await assertFails(join(b, makeRoom().partner!, ['A', 'B']));
  });

  it('방은 지울 수 없다', async () => {
    await seedRoom(alone());
    await assertFails(deleteDoc(roomDoc(a)));
  });
});

describe('방 목록 조회', () => {
  const mine = (db: Firestore, uid: string) =>
    getDocs(query(collection(db, 'rooms'), where('members', 'array-contains', uid)));

  it('내가 멤버인 방만 찾을 수 있다', async () => {
    await seedRoom(makeRoom());
    const found = await assertSucceeds(mine(b, 'B'));
    expect(found.docs.map((d) => d.id)).toEqual([CODE]);
    expect((await assertSucceeds(mine(c, 'C'))).size).toBe(0);
  });

  it('조건 없이 찾거나 다른 사람의 방을 찾을 수 없다', async () => {
    await seedRoom(alone());
    await assertFails(getDocs(collection(c, 'rooms')));
    await assertFails(mine(c, 'A'));
  });
});

describe('서로의 문서', () => {
  it('멤버는 상대의 이름과 질문지를 읽고, 멤버가 아니면 읽을 수 없다', async () => {
    await seedRoom(makeRoom());
    await assertSucceeds(getDoc(sideDoc(b, 'A')));
    await assertSucceeds(getDoc(yearDoc(b, 'A', 'sheets', Y)));
    await assertSucceeds(getDocs(collection(b, 'rooms', CODE, 'sides', 'A', 'sheets')));
    await assertFails(getDoc(sideDoc(c, 'A')));
    await assertFails(getDoc(yearDoc(c, 'A', 'sheets', Y)));
  });

  it('자리가 남은 방이라도 들어가기 전에는 만든 사람의 문서를 읽을 수 없다', async () => {
    await seedRoom(alone());
    await assertFails(getDoc(sideDoc(b, 'A')));
  });

  it('상대 문서는 쓰거나 지울 수 없다', async () => {
    const room = await seedRoom(openPlan(openRecap(makeRoom(), Y)));
    const theirs = outgoing(room.me);
    await assertFails(updateDoc(sideDoc(b, 'A'), { name: '바꿈' }));
    await assertFails(setDoc(yearDoc(b, 'A', 'sheets', 2025), theirs.sheets[Y]!));
    await assertFails(setDoc(yearDoc(b, 'A', 'plans', PLAN), theirs.plans[PLAN]!));
    await assertFails(deleteDoc(yearDoc(b, 'A', 'plans', PLAN)));
    await assertFails(deleteDoc(yearDoc(b, 'A', 'recaps', Y)));
  });

  it('역할을 바꾸거나 정해지지 않은 값을 넣을 수 없다', async () => {
    await seedRoom(makeRoom());
    await assertFails(updateDoc(sideDoc(b, 'B'), { role: 'host' }));
    await assertFails(updateDoc(sideDoc(b, 'B'), { answers: { q1: '답' } }));
    await assertFails(updateDoc(sideDoc(b, 'B'), { name: '가'.repeat(13) }));
    await assertSucceeds(updateDoc(sideDoc(b, 'B'), { name: '민준이' }));
  });
});

describe('질문지', () => {
  it('확정되기 전에는 바꾸고 확인할 수 있다', async () => {
    const room = await seedRoom(makeRoom());
    const added = asMe(room, (r) => addQuestion(r, Y, { id: 'xA', text: '질문' }));
    await assertSucceeds(push(a, room.me, added.me));
    await assertSucceeds(push(a, added.me, confirmSheet(added, Y)));
  });

  it('새 해를 추가하고, 연결 전에도 질문을 고를 수 있다', async () => {
    const room = await seedRoom(alone());
    const added = asMe(room, (r) => addYear(r, 'recaps', 2024, NOW));
    await assertSucceeds(push(a, room.me, added.me));
    await assertSucceeds(deleteDoc(yearDoc(a, 'A', 'sheets', 2024)));
  });

  it('확정된 질문지는 고치거나 지울 수 없다', async () => {
    const room = await seedRoom(lockSheet(makeRoom(), Y));
    const sheet = outgoing(room.me).sheets[Y]!;
    await assertFails(updateDoc(yearDoc(a, 'A', 'sheets', Y), { sheetSig: '' }));
    await assertFails(
      setDoc(yearDoc(a, 'A', 'sheets', Y), { ...sheet, extras: [{ id: 'x', text: '새 질문' }] }),
    );
    await assertFails(deleteDoc(yearDoc(a, 'A', 'sheets', Y)));
    // 응답을 못 받아 같은 내용을 다시 올리는 것은 괜찮다.
    await assertSucceeds(setDoc(yearDoc(a, 'A', 'sheets', Y), sheet));
  });

  it('해가 아닌 이름의 문서는 만들 수 없다', async () => {
    const room = await seedRoom(makeRoom());
    await assertFails(setDoc(yearDoc(a, 'A', 'sheets', 'memo'), outgoing(room.me).sheets[Y]!));
  });
});

describe('결산 답', () => {
  const locked = () => lockSheet(makeRoom(), Y);

  it('나만 완료하면 상대 답을, 상대만 완료하면 상대도 내 답을 읽을 수 없다', async () => {
    await seedRoom(asMe(locked(), (r) => finishRecap(r, Y)));
    await assertFails(getDoc(yearDoc(b, 'A', 'recaps', Y))); // 상대만 완료한 쪽
    await assertFails(getDoc(yearDoc(a, 'B', 'recaps', Y))); // 나만 완료한 쪽
    await assertSucceeds(getDoc(yearDoc(a, 'A', 'recaps', Y)));
  });

  it('둘 다 완료하면 서로 읽을 수 있고, 다른 사람은 읽을 수 없다', async () => {
    const room = await seedRoom(asMe(locked(), (r) => finishRecap(r, Y)));
    const done = asPartner(room, (r) => finishRecap(r, Y));
    await assertSucceeds(push(b, room.partner, done.partner!));
    await assertSucceeds(getDoc(yearDoc(b, 'A', 'recaps', Y)));
    await assertSucceeds(getDoc(yearDoc(a, 'B', 'recaps', Y)));
    await assertFails(getDoc(yearDoc(c, 'A', 'recaps', Y)));
  });

  it('2025년이 열렸어도 2026년 답은 읽을 수 없다', async () => {
    let room = asMe(makeRoom(), (r) => addYear(r, 'recaps', 2025, NOW));
    room = lockSheet(openRecap(room, 2025), Y);
    await seedRoom(asMe(room, (r) => finishRecap(r, Y)));
    await assertSucceeds(getDoc(yearDoc(b, 'A', 'recaps', 2025)));
    await assertFails(getDoc(yearDoc(b, 'A', 'recaps', Y)));
    await assertFails(getDocs(collection(b, 'rooms', CODE, 'sides', 'A', 'recaps')));
    await assertSucceeds(getDocs(collection(a, 'rooms', CODE, 'sides', 'A', 'recaps')));
  });

  it('질문지 지문이 다르면 둘 다 완료했어도 읽을 수 없다', async () => {
    const room = openRecap(makeRoom(), Y);
    const recap = { ...room.me.recaps[Y]!, sheetSig: 'q1' };
    await seedRoom({ ...room, me: { ...room.me, recaps: { [Y]: recap } } });
    await assertFails(getDoc(yearDoc(b, 'A', 'recaps', Y)));
  });

  it('답을 올리지 않고 완료 표시만 해서는 상대 답을 읽을 수 없다', async () => {
    await seedRoom(asMe(locked(), (r) => finishRecap(r, Y)));
    await assertSucceeds(updateDoc(sideDoc(b, 'B'), { recapsDone: [String(Y)] }));
    await assertFails(getDoc(yearDoc(b, 'A', 'recaps', Y)));
  });

  it('완료하지 않은 해의 답이나 확정 전의 답은 올릴 수 없다', async () => {
    const room = await seedRoom(locked());
    await assertFails(setDoc(yearDoc(a, 'A', 'recaps', Y), { answers: { q1: '비밀' } }));
    await assertSucceeds(push(a, room.me, finishRecap(room, Y)));

    await env.clearFirestore();
    await seedRoom(makeRoom());
    const batch = writeBatch(a);
    batch.update(sideDoc(a, 'A'), { recapsDone: [String(Y)] });
    batch.set(yearDoc(a, 'A', 'recaps', Y), { answers: { q1: '답' } });
    await assertFails(batch.commit());
  });

  it('열리기 전에는 완료를 취소하고 답을 지울 수 있다', async () => {
    const room = await seedRoom(asMe(locked(), (r) => finishRecap(r, Y)));
    await assertFails(deleteDoc(yearDoc(a, 'A', 'recaps', Y))); // 완료 표시를 남긴 채로는 안 된다
    await assertSucceeds(push(a, room.me, reopenRecap(room, Y)));
  });

  it('열린 뒤에는 답을 고치거나 완료를 취소할 수 없다', async () => {
    const room = await seedRoom(openRecap(makeRoom(), Y));
    const recap = room.me.recaps[Y]!;
    const undone = { ...room.me, recaps: { [Y]: { ...recap, done: false } } };
    await assertFails(push(a, room.me, undone));
    await assertFails(updateDoc(sideDoc(a, 'A'), { recapsDone: [] }));
    await assertFails(updateDoc(yearDoc(a, 'A', 'recaps', Y), { 'answers.q1': '바꿈' }));
    await assertFails(deleteDoc(yearDoc(a, 'A', 'recaps', Y)));
    await assertSucceeds(setDoc(yearDoc(a, 'A', 'recaps', Y), { answers: recap.answers }));
  });
});

describe('목표', () => {
  it('둘 다 완료해야 서로 읽을 수 있다', async () => {
    const room = await seedRoom(asMe(makeRoom(), finishPlan));
    await assertFails(getDoc(yearDoc(b, 'A', 'plans', PLAN)));
    await assertFails(getDoc(yearDoc(a, 'B', 'plans', PLAN)));
    await assertSucceeds(push(b, room.partner, asPartner(room, finishPlan).partner!));
    await assertSucceeds(getDoc(yearDoc(b, 'A', 'plans', PLAN)));
    await assertSucceeds(getDoc(yearDoc(a, 'B', 'plans', PLAN)));
    await assertFails(getDoc(yearDoc(c, 'A', 'plans', PLAN)));
  });

  it('목표를 올리지 않고 완료 표시만 해서는 읽을 수 없다', async () => {
    await seedRoom(asMe(makeRoom(), finishPlan));
    await assertSucceeds(updateDoc(sideDoc(b, 'B'), { plansDone: [String(PLAN)] }));
    await assertFails(getDoc(yearDoc(b, 'A', 'plans', PLAN)));
  });

  it('완료하지 않은 목표나 빈 목록은 올릴 수 없다', async () => {
    const room = await seedRoom(makeRoom());
    const goals = [{ id: 'g1', text: '몰래', done: false }];
    await assertFails(setDoc(yearDoc(a, 'A', 'plans', PLAN), { goals }));
    await assertSucceeds(push(a, room.me, finishPlan(room)));
    await assertFails(setDoc(yearDoc(a, 'A', 'plans', PLAN), { goals: [] }));
  });

  it('열린 뒤에도 자기 목표를 체크하고 고칠 수 있지만 지울 수는 없다', async () => {
    const room = await seedRoom(openPlan(makeRoom()));
    const checked = asMe(room, (r) => toggleGoal(r, PLAN, 'g1'));
    await assertSucceeds(push(a, room.me, checked.me));
    let edited = asMe(checked, (r) => startGoalEdits(r, PLAN));
    edited = asMe(edited, (r) => addGoal(r, PLAN, { id: 'g2', text: '달리기' }));
    await assertSucceeds(push(a, checked.me, saveGoalEdits(edited, PLAN)));
    await assertFails(deleteDoc(yearDoc(a, 'A', 'plans', PLAN)));
    await assertFails(updateDoc(sideDoc(a, 'A'), { plansDone: [] }));
  });
});

describe('나가기', () => {
  const tenYears = (): Room => {
    let room = makeRoom();
    const since = { year: 2010, at: NOW.getTime() };
    room = { ...room, me: { ...room.me, since } };
    for (let year = 2017; year <= 2025; year++) {
      room = asMe(room, (r) => addYear(r, 'recaps', year, NOW));
    }
    for (let year = 2018; year <= 2026; year++) {
      room = asMe(room, (r) => addYear(r, 'plans', year, NOW));
    }
    for (let year = 2017; year <= 2026; year++) room = openRecap(room, year);
    for (let year = 2018; year <= 2027; year++) room = openPlan(room, year);
    return room;
  };

  it('10년 치 열린 결산과 목표가 있어도 한 번에 모두 지우고 나갈 수 있다', async () => {
    const room = await seedRoom(tenYears());
    expect(Object.keys(outgoing(room.me).recaps)).toHaveLength(10);
    expect(Object.keys(outgoing(room.me).plans)).toHaveLength(10);
    await assertSucceeds(push(a, room.me, left(room.me)));
    expect((await getDocs(collection(a, 'rooms', CODE, 'sides', 'A', 'recaps'))).size).toBe(0);
    expect((await getDoc(sideDoc(b, 'A'))).data()).toEqual({ role: 'host', left: true });
  });

  it('나갔다는 표시 없이는 열린 글을 지울 수 없고, 이름을 남긴 채 나갈 수도 없다', async () => {
    await seedRoom(openRecap(makeRoom(), Y));
    await assertFails(deleteDoc(yearDoc(a, 'A', 'recaps', Y)));
    await assertFails(updateDoc(sideDoc(a, 'A'), { left: true }));
    await assertFails(deleteDoc(sideDoc(a, 'A')));
  });

  it('나간 뒤에는 다시 쓸 수 없다', async () => {
    const room = makeRoom();
    await seed(env, [left(room.me), room.partner!]);
    await assertFails(setDoc(sideDoc(a, 'A'), outgoing(room.me).side));
    await assertFails(setDoc(yearDoc(a, 'A', 'sheets', Y), outgoing(room.me).sheets[Y]!));
  });

  it('연결하기 전에 나간 방에도 다시 쓸 수 없다', async () => {
    const { me } = alone();
    await seed(env, [left(me)]);
    await assertFails(setDoc(sideDoc(a, 'A'), outgoing(me).side));
  });

  it('상대가 나가도 남은 사람은 자기 글을 읽을 수 있다', async () => {
    const room = openPlan(openRecap(makeRoom(), Y));
    await seed(env, [left(room.me), room.partner!]);
    await assertSucceeds(getDoc(yearDoc(b, 'B', 'recaps', Y)));
    await assertSucceeds(getDoc(yearDoc(b, 'B', 'plans', PLAN)));
    await assertSucceeds(getDoc(sideDoc(b, 'A')));
  });
});
