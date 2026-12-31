import { setDoc } from 'firebase/firestore';

import { addQuestion } from '../../src/domain';
import { fetchDocs, sideRef } from '../../src/sync/docs';
import { closeAll, until } from './helpers';
import { couple, finishRecap, guest, host, lockedCouple, recap, theirRecap, Y } from './people';

afterEach(closeAll);

describe('인터넷이 끊겼을 때', () => {
  it('오래 올리지 못하면 알리고, 다시 연결되면 올린다', async () => {
    const { a, b } = await couple();
    a.account.relay.cut();
    a.act((r) => addQuestion(r, Y, { id: 'x1', text: '끊긴 동안 쓴 질문' }));
    await until(() => a.state.sync === 'stuck');
    a.account.relay.restore();
    await a.settled();
    await until(() => theirRecap(b)?.extras.length === 1);
    expect(a.state.notice).toBeNull();
  });

  it('끊긴 채로 앱을 닫고, 연결된 뒤 다시 열어도 올라간다', async () => {
    const { a, b } = await lockedCouple();
    a.account.relay.cut();
    finishRecap(a);
    await until(() => a.state.sync === 'stuck');
    await a.close();
    a.account.relay.restore();
    // 방금 끊긴 연결 대신 상대의 연결로 서버를 본다.
    const seen = await fetchDocs(b.account.db, a.session.code, a.account.uid, { mine: false });
    expect(seen.side).toMatchObject({ recapsDone: [] });

    await a.open();
    await a.settled();
    await until(() => theirRecap(b)?.done === true);
  });

  it('올렸지만 응답을 못 받고 꺼졌으면, 그 뒤에 쓴 것까지 남는다', async () => {
    const { a, b } = await couple();
    const { code, synced } = a.session;
    await a.close();
    if ('left' in synced.side) throw new Error();
    // 서버에는 올라갔고 폰에는 시도한 기록만 남은 상태
    const attempt = synced.side.updatedAt + 5;
    await setDoc(sideRef(a.account.db, code, a.account.uid), {
      ...synced.side,
      name: '새 이름',
      updatedAt: attempt,
    });
    const me = { ...a.session.me, name: '새 이름' };
    await a.open({ ...a.session, me, attempt });
    a.act((r) => addQuestion(r, Y, { id: 'x1', text: '그 뒤에 쓴 질문' }));
    await a.settled();
    expect(a.state.notice).toBeNull();
    expect(recap(a).extras).toHaveLength(1);
    await until(() => theirRecap(b)?.extras.length === 1 && b.session.partner?.name === '새 이름');
  });
});

describe('앱으로 돌아와 연결을 새로 이을 때', () => {
  it('혼자 기다리던 방에 들어온 상대가 보인다', async () => {
    const a = await host();
    a.sync!.retryNow();
    a.sync!.retryNow();
    await guest(a.session.code);
    await until(() => a.session.partner?.name === '민준');
  });

  it('올리던 글을 잃지 않고, 상대 소식도 이어서 받는다', async () => {
    const { a, b } = await lockedCouple();
    finishRecap(a);
    a.sync!.retryNow();
    b.sync!.retryNow();
    await until(() => theirRecap(b)?.done === true, 20_000);
    finishRecap(b);
    b.sync!.retryNow();
    await until(() => theirRecap(a)?.answers.q1 === '민준 비밀', 20_000);
    await until(() => theirRecap(b)?.answers.q1 === '지우 비밀', 20_000);
    expect(a.state.notice).toBeNull();
  });
});
