import { addGoal } from '../../src/domain';
import { openRoom } from '../../src/sync/rooms';
import { closeAll, Phone, until } from './helpers';
import { couple, finishRecap, lockedCouple, NOW, PLAN, recap, serverDocs } from './people';

afterEach(closeAll);

describe('같은 사람이 두 기기에서 열 때', () => {
  it('예전 기기가 새 기록을 덮어쓰지 않고, 완료하지 않은 글은 남긴다', async () => {
    const { a } = await lockedCouple();
    const { code } = a.session;
    a.act((r) => addGoal(r, PLAN, { id: 'old', text: '예전 기기의 목표' }));
    await a.close();

    const fresh = await new Phone(a.account).open(
      await openRoom(a.account.db, code, a.account.uid, NOW),
    );
    finishRecap(fresh, '새 답');
    fresh.act((r) => ({ ...r.me, name: '새 이름' }));
    await fresh.settled();
    await fresh.close();

    await a.open();
    a.act((r) => ({ ...r.me, name: '예전 이름' }));
    await until(() => a.session.me.name === '새 이름');
    await a.settled();
    expect(recap(a)).toMatchObject({ done: true, answers: { q1: '지우 새 답' } });
    expect(a.session.me.plans[PLAN]?.goals).toMatchObject([{ id: 'old' }]);
    expect((await serverDocs(a)).side).toMatchObject({ name: '새 이름' });
  });

  it('둘 다 켜 두면 다른 기기에서 고친 것이 바로 보인다', async () => {
    const { a } = await couple();
    const { db, uid } = a.account;
    const second = await new Phone(a.account).open(await openRoom(db, a.session.code, uid, NOW));
    second.act((r) => ({ ...r.me, name: '둘째 폰' }));
    await until(() => a.session.me.name === '둘째 폰');
    expect(a.state.notice).toBeNull();
  });
});
