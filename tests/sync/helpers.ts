/// <reference types="node" />
import { connect, createServer, type Socket } from 'node:net';

import { deleteApp, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  getFirestore,
  setLogLevel,
  type Firestore,
} from 'firebase/firestore';

import type { Room, Side } from '../../src/domain';
import { createRoomStore, type KeyValueStorage } from '../../src/features/room/createRoomStore';
import { startSync, type Sync } from '../../src/sync/engine';
import type { Session } from '../../src/sync/schema';

// 연결을 일부러 끊으므로 SDK가 남기는 경고는 끈다.
setLogLevel('silent');

const FIRESTORE_PORT = 8080;

/** 앱과 에뮬레이터 사이의 중계 서버. 끊으면 인터넷이 끊긴 것과 같다. */
async function createRelay() {
  const sockets = new Set<Socket>();
  let online = true;
  const server = createServer((client) => {
    if (!online) return void client.destroy();
    const upstream = connect(FIRESTORE_PORT, '127.0.0.1');
    for (const [from, to] of [
      [client, upstream],
      [upstream, client],
    ] as const) {
      sockets.add(from);
      from.on('data', (chunk) => to.write(chunk));
      from.on('error', () => to.destroy());
      from.on('close', () => {
        sockets.delete(from);
        to.destroy();
      });
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('중계 서버를 열지 못했다');
  return {
    port: address.port,
    cut() {
      online = false;
      for (const socket of sockets) socket.destroy();
    },
    restore() {
      online = true;
    },
    close() {
      for (const socket of sockets) socket.destroy();
      server.close();
    },
  };
}

const memoryStorage = (data = new Map<string, string>()): KeyValueStorage => ({
  getItem: async (key) => data.get(key) ?? null,
  setItem: async (key, value) => void data.set(key, value),
  removeItem: async (key) => void data.delete(key),
});

export type Account = { uid: string; db: Firestore; relay: Awaited<ReturnType<typeof createRelay>> };

const closers: (() => unknown)[] = [];
let count = 0;

/** 익명으로 로그인한 사람 */
export async function signIn(): Promise<Account> {
  const relay = await createRelay();
  const app = initializeApp({ projectId: 'demo-naranhae', apiKey: 'demo' }, `app${count++}`);
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, '127.0.0.1', relay.port);
  const { user } = await signInAnonymously(auth);
  closers.push(async () => {
    await deleteApp(app);
    relay.close();
  });
  return { uid: user.uid, db, relay };
}

/** 앱을 설치한 폰 하나. close로 닫았다가 open으로 다시 열 수 있다. */
export class Phone {
  private storage = memoryStorage();
  private room = createRoomStore(this.storage);
  sync: Sync | null = null;

  constructor(readonly account: Account) {}

  async open(session?: Session) {
    this.room = createRoomStore(this.storage);
    await this.room.load();
    if (session) this.room.vault.set(session);
    if (this.room.vault.get()) {
      this.sync = startSync({
        db: this.account.db,
        vault: this.room.vault,
        retryMs: 100,
        stuckMs: 400,
      });
    }
    closers.unshift(() => this.sync?.stop());
    return this;
  }

  async close() {
    await this.sync?.stop();
    await this.room.vault.saved();
  }

  get state() {
    return this.room.store.getState();
  }

  get session(): Session {
    if (!this.state.session) throw new Error('들어간 방이 없다');
    return this.state.session;
  }

  act(act: (room: Room) => Side) {
    this.room.update(act);
  }

  /** 올릴 것을 다 올릴 때까지 기다린다. */
  settled() {
    return until(() => this.state.sync === 'synced' && this.session.attempt === null);
  }
}

/**
 * 오래 끊겼다가 다시 이어질 때까지 기다리는 시간. Node용 SDK는 끊겨 있던 만큼 다시 시도하는 간격을 늘려서
 * 20초를 넘길 때가 있다. 웹은 엔진이 길어도 10초마다 다시 올린다.
 */
export const RECONNECT_MS = 45_000;

export async function until(check: () => boolean, ms = 10_000): Promise<void> {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error(`기다려도 되지 않았다: ${check}`);
    await wait(20);
  }
}

export const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function closeAll() {
  for (const close of closers.splice(0)) await close();
}
