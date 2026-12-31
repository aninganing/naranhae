import { createRoom, joinRoom, randomCode, RoomError } from '../../src/sync/rooms';
import { closeAll, signIn, until, wait } from './helpers';
import { couple, host, NOW, PLAN, Y } from './people';

afterEach(closeAll);

describe('방', () => {
  it('들어온 사람은 만든 사람의 해를 갖고 시작하고, 서로의 이름이 보인다', async () => {
    const { a, b } = await couple();
    expect(b.session.me).toMatchObject({ role: 'guest', recaps: { [Y]: {} }, plans: { [PLAN]: {} } });
    expect(b.session.partner?.name).toBe('지우');
    expect(a.session.partner?.name).toBe('민준');
  });

  it('코드를 받자마자 들어와도 만든 사람의 해를 빠짐없이 받는다', async () => {
    const a = await signIn();
    const b = await signIn();
    // 만든 사람의 폰이 아직 동기화를 시작하지 않은 때다.
    const { code } = await createRoom(a.db, { uid: a.uid, name: '지우', sinceYear: 2023, now: NOW });
    const { me } = await joinRoom(b.db, { uid: b.uid, name: '민준', code, now: NOW });
    expect(Object.keys(me.recaps)).toEqual([String(Y)]);
    expect(Object.keys(me.plans)).toEqual([String(PLAN)]);
  });

  it('없는 코드, 다 찬 방, 만든 사람이 나간 방을 구분해 알려 준다', async () => {
    const { a } = await couple();
    const c = await signIn();
    const join = (code: string) => joinRoom(c.db, { uid: c.uid, name: '서준', code, now: NOW });
    await expect(join('ZZZZZ2')).rejects.toEqual(new RoomError('notFound'));
    await expect(join(a.session.code)).rejects.toMatchObject({ reason: 'full' });

    const alone = await host();
    const { code } = alone.session;
    await alone.sync!.leave();
    await expect(join(code)).rejects.toMatchObject({ reason: 'closed' });
  });

  it('이미 쓰는 코드가 나오면 다른 코드로 만든다', async () => {
    const { a } = await couple();
    const alone = await host();
    const c = await signIn();
    const unused = randomCode();
    const codes = [a.session.code, alone.session.code, unused];
    const input = { uid: c.uid, name: '서준', sinceYear: 2020, now: NOW };
    const session = await createRoom(c.db, input, () => codes.shift()!);
    expect(session.code).toBe(unused);
  });

  it('들어갔지만 응답을 받지 못했으면 다시 눌러 이어서 들어간다', async () => {
    const a = await host();
    const b = await signIn();
    const input = { uid: b.uid, name: '민준', code: a.session.code, now: NOW };
    await joinRoom(b.db, input);
    const again = await joinRoom(b.db, input);
    expect(again.me).toMatchObject({ name: '민준', recaps: { [Y]: {} } });
  });

  it('여러 번 바꿔도 한 번에 하나씩만 올려서 자기 기록을 다른 기기로 착각하지 않는다', async () => {
    const { a, b } = await couple();
    for (let i = 0; i < 10; i++) {
      a.act((r) => ({ ...r.me, name: `이름${i}` }));
      await wait(i * 3);
    }
    await a.settled();
    expect(a.session.me.name).toBe('이름9');
    expect(a.state.notice).toBeNull();
    await until(() => b.session.partner?.name === '이름9');
  });
});
