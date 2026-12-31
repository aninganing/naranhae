import { startSync, type Sync } from '@/sync/engine';
import { currentUid, getFirebase, signIn } from '@/sync/firebase';
import { createRoom, joinRoom, RoomError } from '@/sync/rooms';
import type { Session } from '@/sync/schema';

import { roomStore } from './roomStore';

/** 화면에 보여 줄 오류 문구. 성공하면 null */
type Result = Promise<string | null>;

export const OFFLINE = '연결하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.';

const roomErrors = {
  notFound: '없는 코드예요. 받은 코드와 같은지 확인해 주세요.',
  full: '이미 두 명이 함께 쓰는 방이에요. 새 코드를 받아 주세요.',
  closed: '더 이상 쓸 수 없는 코드예요. 새 코드를 받아 주세요.',
};

async function enter(open: (uid: string) => Promise<Session>): Result {
  try {
    const session = await open(await signIn());
    roomStore.store.setState({ notice: null });
    roomStore.vault.set(session);
    return null;
  } catch (error) {
    if (error instanceof RoomError) return roomErrors[error.reason];
    console.warn('방에 들어가지 못함', error);
    return OFFLINE;
  }
}

export const startNew = (name: string, sinceYear: number): Result =>
  enter((uid) => createRoom(getFirebase().db, { uid, name, sinceYear, now: new Date() }));

export const enterCode = (name: string, code: string): Result =>
  enter((uid) => joinRoom(getFirebase().db, { uid, name, code, now: new Date() }));

let active: Sync | null = null;

/** 저장된 방의 공유를 시작한다. 돌려준 함수를 부르면 멈춘다. */
export function connectRoom(uid: string): () => void {
  let ended = false;
  let sync: Sync | null = null;
  currentUid()
    .then((signedIn) => {
      if (ended) return;
      if (signedIn !== uid) {
        // 다른 uid로는 내 문서를 쓸 수 없다. 폰의 글은 그대로 둔다.
        roomStore.store.setState({ notice: 'signedOut' });
        return;
      }
      sync = startSync({ db: getFirebase().db, vault: roomStore.vault });
      active = sync;
    })
    .catch((error) => {
      console.warn('공유를 시작하지 못함', error);
      roomStore.store.setState({ sync: 'stuck' });
    });
  return () => {
    ended = true;
    sync?.stop();
    if (active === sync) active = null;
  };
}

export const retryNow = () => active?.retryNow();

export async function leave(): Result {
  if (!active) return OFFLINE;
  try {
    await active.leave();
    roomStore.store.setState({ notice: null });
    return null;
  } catch (error) {
    console.warn('방에서 나가지 못함', error);
    return '나가지 못했어요. 서버의 글을 지우려면 인터넷이 필요해요.';
  }
}

export async function restart(): Result {
  if (!active) return OFFLINE;
  try {
    await active.restart(new Date());
    return null;
  } catch (error) {
    console.warn('새 코드로 다시 시작하지 못함', error);
    return '새 방을 만들지 못했어요. 지금 방은 그대로예요. 인터넷을 확인하고 다시 눌러 주세요.';
  }
}
