import { makeSession } from '@/__tests__/session';

import { createRoomStore } from '../createRoomStore';

const KEY = 'naranhae/session';

function memory(initial?: string) {
  const data = new Map<string, string>(initial === undefined ? [] : [[KEY, initial]]);
  const storage = {
    getItem: async (key: string) => data.get(key) ?? null,
    setItem: jest.fn(async (key: string, value: string) => void data.set(key, value)),
    removeItem: async (key: string) => void data.delete(key),
  };
  return { data, storage };
}

it('저장한 방을 다시 읽는다', async () => {
  const { storage } = memory();
  const first = createRoomStore(storage);
  first.vault.set(makeSession());
  await first.vault.saved();

  const second = createRoomStore(storage);
  await second.load();
  expect(second.store.getState()).toMatchObject({ ready: true, session: makeSession() });
});

it('저장하는 동안 여러 번 바뀌면 마지막 내용이 남는다', async () => {
  const { data, storage } = memory();
  const { vault, update } = createRoomStore(storage);
  vault.set(makeSession());
  for (const name of ['가', '나', '다']) {
    update((room) => ({ ...room.me, name }));
    await Promise.resolve();
  }
  await vault.saved();
  expect(JSON.parse(data.get(KEY)!).me.name).toBe('다');
});

it('읽을 수 없는 내용은 지우지 않고 따로 남긴다', async () => {
  const { data, storage } = memory('{"code":1}');
  const { store, load } = createRoomStore(storage);
  await load();
  expect(store.getState()).toMatchObject({ ready: true, session: null });
  expect(data.get('naranhae/session-broken')).toBe('{"code":1}');
});

it('저장하지 못하면 알린다', async () => {
  const { storage } = memory();
  storage.setItem.mockRejectedValue(new Error('가득 참'));
  const { store, vault } = createRoomStore(storage);
  vault.set(makeSession());
  await vault.saved();
  expect(store.getState().notice).toBe('notSaved');
});

it('방에서 나가면 폰에서도 지운다', async () => {
  const { data, storage } = memory(JSON.stringify(makeSession()));
  const { vault, load } = createRoomStore(storage);
  await load();
  vault.set(null);
  await vault.saved();
  expect(data.has(KEY)).toBe(false);
});
