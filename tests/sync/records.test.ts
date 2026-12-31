import { getDoc } from 'firebase/firestore';

import { addYear, isRecapOpen, setAnswer } from '../../src/domain';
import { sideRef } from '../../src/sync/docs';
import { findRooms, joinRoom } from '../../src/sync/rooms';
import { closeAll, Phone, signIn, until } from './helpers';
import { couple, finishRecap, guest, host, lockedCouple, NOW, recap, room, theirRecap, Y } from './people';

afterEach(closeAll);

const sideOnServer = async (phone: Phone, code: string) =>
  (await getDoc(sideRef(phone.account.db, code, phone.account.uid))).data();

describe('기록 불러오기', () => {
  it('내 방을 찾아 보낸 답과 열린 상대 답까지 되찾는다', async () => {
    const { a, b } = await lockedCouple();
    finishRecap(a);
    finishRecap(b);
    await until(() => theirRecap(b)?.answers.q1 === '지우 비밀');
    await Promise.all([a.settled(), b.settled()]);
    await b.close();

    const found = await findRooms(b.account.db, b.account.uid, NOW);
    expect(found.map((session) => session.code)).toEqual([a.session.code]);
    const again = await new Phone(b.account).open(found[0]);
    expect(recap(again).answers.q1).toBe('민준 비밀');
    await until(() => theirRecap(again)?.answers.q1 === '지우 비밀');
  });

  it('나간 방은 빼고, 방이 여럿이면 모두 찾는다', async () => {
    const first = await host();
    const { db, uid } = first.account;
    const { code } = first.session;
    const other = await host();
    await joinRoom(db, { uid, name: '지우', code: other.session.code, now: NOW });
    expect((await findRooms(db, uid, NOW)).map((s) => s.code).sort()).toEqual(
      [code, other.session.code].sort(),
    );
    await first.sync!.leave();
    expect((await findRooms(db, uid, NOW)).map((s) => s.code)).toEqual([other.session.code]);
  });

  it('쓰던 방이 없으면 빈 목록이다', async () => {
    const { db, uid } = await signIn();
    expect(await findRooms(db, uid, NOW)).toEqual([]);
  });
});

describe('새 코드로 다시 시작하기', () => {
  it('글을 새 방으로 옮기고 전 방에서 나가며, 새로 들어온 사람에게 답이 보이지 않는다', async () => {
    const { a, b } = await lockedCouple();
    finishRecap(a);
    finishRecap(b);
    await until(() => isRecapOpen(room(a), Y));
    const old = a.session.code;
    a.act((r) => addYear(r, 'recaps', 2024, NOW));
    await a.settled();

    await a.sync!.restart(NOW);
    expect(a.session.code).not.toBe(old);
    expect(recap(a)).toMatchObject({ done: false, sheetSig: '' });
    expect(recap(a).answers.q1).toBe('지우 비밀');
    expect(a.session.redo).toEqual({ recaps: ['2026'], plans: [], sheets: [] });
    expect(a.state.notice).toBe('moved');
    await a.open();
    await until(() => a.session.leaving === undefined);
    expect(await sideOnServer(a, old)).toEqual({ role: 'host', left: true });
    await until(() => b.session.partner?.left === true);

    const c = await guest(a.session.code);
    expect(Object.keys(c.session.me.recaps).sort()).toEqual(['2024', '2026']);
    await until(() => theirRecap(c) !== undefined);
    expect(JSON.stringify(c.session)).not.toContain('비밀');
  });

  it('들어온 사람이 옮기면 만든 사람이 된다', async () => {
    const { b } = await couple();
    await b.sync!.restart(NOW);
    await b.open();
    await b.settled();
    expect(b.session.me.role).toBe('host');
    expect(await sideOnServer(b, b.session.code)).toMatchObject({
      role: 'host',
      since: { year: 2023 },
    });
  });

  it('새 방을 만들지 못하면 전 방을 그대로 쓴다', async () => {
    const { a, b } = await lockedCouple();
    const old = a.session.code;
    a.account.relay.cut();
    await expect(a.sync!.restart(NOW)).rejects.toThrow();
    expect(a.session.code).toBe(old);
    expect(a.session.leaving).toBeUndefined();
    a.account.relay.restore();
    a.act((r) => setAnswer(r, Y, 'q1', '계속 쓰기'));
    finishRecap(a);
    // 끊겼다가 다시 연결되기까지 몇 초 걸린다.
    await until(() => theirRecap(b)?.done === true, 20_000);
  });

  it('나가기 전에 끊기고 앱이 꺼져도, 다시 연결되면 전 방에서 나간다', async () => {
    const { a, b } = await couple();
    const old = a.session.code;
    await a.sync!.restart(NOW);
    a.account.relay.cut();
    await a.open();
    await a.close();
    expect(a.session.leaving).toEqual([old]);
    a.account.relay.restore();
    await a.open();
    await until(() => a.session.leaving === undefined, 20_000);
    await until(() => b.session.partner?.left === true);
  });
});
