import { addGoal, completePlan, outgoing, reopenRecap, setAnswer, type Outgoing } from '../../domain';
import { asMe, finishRecap, lockSheet, makeRoom } from '../../domain/__tests__/helpers';
import { nextStep, same } from '../diff';

const Y = 2026;

/** 더 올릴 것이 없을 때까지 올린다. */
function pushAll(synced: Outgoing, target: Outgoing) {
  const writes: string[] = [];
  for (let step = nextStep(synced, target); step; step = nextStep(synced, target)) {
    writes.push(step.write ? `${step.write.kind}/${step.write.year}` : 'side');
    synced = step.next;
  }
  return { writes, synced };
}

it('키 순서가 달라도 내용이 같으면 같다', () => {
  expect(same({ a: 1, b: [{ c: 1, d: 2 }] }, { b: [{ d: 2, c: 1 }], a: 1 })).toBe(true);
  expect(same([1, 2], [2, 1])).toBe(false);
  expect(same({ a: 1 }, { a: 1, b: undefined })).toBe(false);
});

it('답을 쓰는 동안에는 올릴 것이 없다', () => {
  const room = lockSheet(makeRoom(), Y);
  const writing = asMe(room, (r) => setAnswer(r, Y, 'q1', '쓰는 중'));
  expect(nextStep(outgoing(room.me), outgoing(writing.me))).toBeNull();
});

it('updatedAt만 다르면 올리지 않는다', () => {
  const { me } = makeRoom();
  expect(nextStep(outgoing(me), outgoing({ ...me, updatedAt: 1 }))).toBeNull();
});

it('질문지, 결산, 목표 순서로 하나씩 올린다', () => {
  const start = makeRoom();
  const locked = lockSheet(start, Y);
  let room = asMe(locked, (r) => finishRecap(r, Y));
  room = asMe(room, (r) => addGoal(r, 2027, { id: 'g1', text: '책 읽기' }));
  const me = { ...completePlan(room, 2027), name: '새 이름' };

  const { writes, synced } = pushAll(outgoing(start.me), outgoing(me));
  expect(writes).toEqual([`sheets/${Y}`, `recaps/${Y}`, 'plans/2027']);
  expect(synced).toEqual(outgoing(me));
});

it('완료를 취소하면 완료 표시와 답을 함께 뺀다', () => {
  const done = asMe(lockSheet(makeRoom(), Y), (r) => finishRecap(r, Y));
  const step = nextStep(outgoing(done.me), outgoing(reopenRecap(done, Y)));
  expect(step?.write).toEqual({ kind: 'recaps', year: String(Y), data: null });
  expect(step?.next.side).toMatchObject({ recapsDone: [] });
});

it('이름만 바뀌면 sides만 올린다', () => {
  const { me } = makeRoom();
  expect(pushAll(outgoing(me), outgoing({ ...me, name: '지우개' })).writes).toEqual(['side']);
});
