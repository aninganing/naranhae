import { addGoal, changeGoal, completePlan, isPlanOpen, isRecapOpen, reopenRecap, setAnswer, startGoalEdits, toggleGoal } from '../../src/domain';
import { closeAll, until, wait } from './helpers';
import { couple, finishRecap, lockedCouple, PLAN, recap, room, serverDocs, theirRecap, writeAnswers, Y } from './people';

afterEach(closeAll);

describe('결산과 목표', () => {
  it('한 명만 완료하면 상대 답이 오지 않고, 둘 다 완료하면 온다', async () => {
    const { a, b } = await lockedCouple();
    finishRecap(a);
    await a.settled();
    await until(() => theirRecap(b)?.done === true);
    await wait(300);
    expect(theirRecap(b)?.answers).toEqual({});
    expect(JSON.stringify(b.session)).not.toContain('지우 비밀');

    finishRecap(b);
    await until(() => theirRecap(b)?.answers.q1 === '지우 비밀');
    await until(() => theirRecap(a)?.answers.q1 === '민준 비밀');
    expect(isRecapOpen(room(a), Y) && isRecapOpen(room(b), Y)).toBe(true);
  });

  it('완료하지 않은 답과 목표는 서버에 없다', async () => {
    const { a } = await lockedCouple();
    const before = await serverDocs(a);
    writeAnswers(a);
    a.act((r) => addGoal(r, PLAN, { id: 'g1', text: '몰래 쓰는 목표' }));
    await wait(300);
    expect(await serverDocs(a)).toEqual(before); // updatedAt까지 그대로다
  });

  it('목표는 둘 다 완료하면 열리고, 체크가 상대에게 보인다', async () => {
    const { a, b } = await couple();
    for (const phone of [a, b]) {
      phone.act((r) => addGoal(r, PLAN, { id: 'g1', text: `${phone.session.me.name} 목표` }));
    }
    a.act((r) => completePlan(r, PLAN));
    await until(() => b.session.partner?.plans[PLAN]?.done === true);
    expect(b.session.partner?.plans[PLAN]?.goals).toEqual([]);

    b.act((r) => completePlan(r, PLAN));
    await until(() => b.session.partner?.plans[PLAN]?.goals[0]?.text === '지우 목표');
    await until(() => isPlanOpen(room(a), PLAN));

    a.act((r) => startGoalEdits(r, PLAN));
    a.act((r) => changeGoal(r, PLAN, 'g1', '고치는 중'));
    await wait(200);
    expect(b.session.partner?.plans[PLAN]?.goals[0]?.text).toBe('지우 목표');

    b.act((r) => toggleGoal(r, PLAN, 'g1'));
    await until(() => a.session.partner?.plans[PLAN]?.goals[0]?.done === true);
  });

  it('고치려는 순간 상대가 먼저 완료했으면 열림이 우선이고 알려 준다', async () => {
    const { a, b } = await lockedCouple();
    finishRecap(a);
    await a.settled();
    await until(() => theirRecap(b)?.done === true);

    a.account.relay.cut();
    finishRecap(b);
    await b.settled();
    expect(theirRecap(a)?.done).toBe(false); // 아직 모른다
    a.act((r) => reopenRecap(r, Y));
    a.act((r) => setAnswer(r, Y, 'q1', '몰래 고친 답'));
    a.account.relay.restore();

    await until(() => a.state.notice === 'rejected');
    await until(() => isRecapOpen(room(a), Y) && theirRecap(a)?.answers.q1 === '민준 비밀');
    expect(recap(a).answers.q1).toBe('지우 비밀');
    await a.settled();
  });
});
