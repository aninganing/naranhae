import { createStore } from 'zustand/vanilla';

import { trimRedo, type Room, type Side } from '../../domain';
import type { SyncNotice, SyncState, Vault } from '../../sync/engine';
import { sessionSchema, type Session } from '../../sync/schema';

const KEY = 'naranhae/session';
const BROKEN_KEY = 'naranhae/session-broken';

export type Notice = SyncNotice | 'notSaved' | 'signedOut';

export type RoomState = {
  /** 폰에 저장된 내용을 다 읽었는가 */
  ready: boolean;
  session: Session | null;
  sync: SyncState;
  notice: Notice | null;
};

export type KeyValueStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

export function createRoomStore(storage: KeyValueStorage) {
  const store = createStore<RoomState>(() => ({
    ready: false,
    session: null,
    sync: 'synced',
    notice: null,
  }));

  // 앞의 저장이 끝난 뒤 가장 새 내용을 저장한다. 순서가 바뀌어 옛 내용이 남는 일을 막는다.
  let last: Session | null = null;
  let writing: Promise<void> = Promise.resolve();
  let queued = false;

  function save() {
    if (queued) return;
    queued = true;
    writing = writing.then(async () => {
      queued = false;
      const { session } = store.getState();
      if (session === last) return;
      try {
        if (session) await storage.setItem(KEY, JSON.stringify(session));
        else await storage.removeItem(KEY);
        last = session;
      } catch {
        store.setState({ notice: 'notSaved' });
      }
    });
  }

  function set(session: Session | null) {
    // 방에서 나가면 보내지 못한 내용도 없다.
    store.setState(session ? { session } : { session, sync: 'synced' });
    save();
  }

  async function load() {
    const raw = await storage.getItem(KEY);
    let session: Session | null = null;
    if (raw !== null) {
      try {
        session = sessionSchema.parse(JSON.parse(raw));
      } catch {
        // 읽을 수 없어도 지우지 않고 따로 남긴다.
        await storage.setItem(BROKEN_KEY, raw);
      }
    }
    last = session;
    store.setState({ ready: true, session });
  }

  const vault: Vault = {
    get: () => store.getState().session,
    set,
    saved: () => writing,
    subscribe: (listener) =>
      store.subscribe((now, before) => {
        if (now.session !== before.session) listener();
      }),
    setState: (sync) => store.setState({ sync }),
    notify: (notice) => store.setState({ notice }),
  };

  return {
    store,
    vault,
    load,
    /** domain 함수로 내 몫을 바꾼다. 바로 화면에 보이고 폰에 저장된다. */
    update(act: (room: Room) => Side) {
      const { session } = store.getState();
      if (!session) return;
      const me = act({ me: session.me, partner: session.partner });
      if (me !== session.me) set({ ...session, me, redo: trimRedo(me, session.redo) });
    },
  };
}

export type RoomStore = ReturnType<typeof createRoomStore>;
