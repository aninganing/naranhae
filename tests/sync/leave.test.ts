import { doc, getDoc, getDocs, setDoc } from 'firebase/firestore';

import { addQuestion } from '../../src/domain';
import { yearRef, yearsRef } from '../../src/sync/docs';
import { openRoom } from '../../src/sync/rooms';
import { closeAll, Phone, until, wait } from './helpers';
import { couple, finishRecap, lockedCouple, NOW, recap, theirRecap, Y } from './people';

afterEach(closeAll);

describe('나가기', () => {
  it('서버에서 내 글이 지워지고, 상대 폰에서도 지워지며 나갔다고 보인다', async () => {
    const { a, b } = await lockedCouple();
    finishRecap(a);
    finishRecap(b);
    await until(() => theirRecap(b)?.answers.q1 === '지우 비밀');
    const { code } = a.session;
    const { db, uid } = a.account;

    await a.sync!.leave();
    expect(a.state.session).toBeNull();
    for (const kind of ['sheets', 'recaps', 'plans'] as const) {
      expect((await getDocs(yearsRef(db, code, uid, kind))).size).toBe(0);
    }
    await until(() => b.session.partner?.left === true);
    expect(JSON.stringify(b.session)).not.toContain('지우');
    expect(recap(b).answers.q1).toBe('민준 비밀');
    await expect(getDoc(yearRef(b.account.db, code, uid, 'recaps', String(Y)))).rejects.toThrow();
  });

  it('인터넷이 없으면 나가지 않고 글이 그대로 남는다', async () => {
    const { a } = await couple();
    a.account.relay.cut();
    await expect(a.sync!.leave()).rejects.toThrow();
    expect(a.session.me.name).toBe('지우');
    a.account.relay.restore();
    a.act((r) => addQuestion(r, Y, { id: 'x1', text: '다시 쓰기' }));
    await a.settled();
  });

  it('다른 기기에서 나갔으면 이 폰에서도 지운다', async () => {
    const { a } = await couple();
    const { db, uid } = a.account;
    const second = await new Phone(a.account).open(await openRoom(db, a.session.code, uid, NOW));
    await second.sync!.leave();
    await until(() => a.state.session === null);
    expect(a.state.notice).toBe('left');
  });
});

it('서버의 문서 모양이 이상하면 화면에 넣지 않는다', async () => {
  const { a, b } = await couple();
  const { code } = a.session;
  // 규칙은 extras 안쪽 모양까지는 보지 않는다.
  await b.close();
  await setDoc(doc(yearsRef(b.account.db, code, b.account.uid, 'sheets'), String(Y)), {
    base: {},
    extras: [{ id: 1 }],
    sheetSig: '',
  });
  await wait(300);
  expect(theirRecap(a)?.extras).toEqual([]);
});
