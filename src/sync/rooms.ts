import {
  collection,
  getDocFromServer,
  getDocsFromServer,
  query,
  runTransaction,
  where,
  type Firestore,
} from 'firebase/firestore';

import { createGuest, createHost, fromServer, outgoing, type Outgoing, type Side } from '../domain';
import { commitStep, fetchDocs, isDenied, retryDenied, roomRef, sideRef, updatedAtOf, yearRef } from './docs';
import { nextStep, type YearDocs } from './diff';
import { roomDocSchema, type Session } from './schema';

/** 헷갈리는 0, O, 1, I를 뺀 32자 */
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;

/** 초대 코드와 질문, 목표의 id로 쓴다. */
export function randomCode(length = CODE_LENGTH): string {
  const bytes = new Uint8Array(length);
  // RN 네이티브에는 crypto가 없을 수 있다. 웹에서는 늘 있다.
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else bytes.forEach((_, i) => (bytes[i] = Math.floor(Math.random() * 256)));
  return Array.from(bytes, (byte) => CODE_CHARS[byte % CODE_CHARS.length]).join('');
}

/** 입력칸의 글자를 초대 코드로 읽는다. 쓸 수 없는 값이면 null */
export function parseCode(text: string): string | null {
  const code = text.replace(/\s/g, '').toUpperCase();
  return code.length === CODE_LENGTH && [...code].every((char) => CODE_CHARS.includes(char))
    ? code
    : null;
}

export type RoomErrorReason = 'notFound' | 'full' | 'closed';

export class RoomError extends Error {
  constructor(readonly reason: RoomErrorReason) {
    super(reason);
  }
}

const onlySide = (side: Side): Outgoing => ({
  side: outgoing(side).side,
  sheets: {},
  recaps: {},
  plans: {},
});

/**
 * 새 방의 질문지를 모두 올린다. 규칙이 이미 있는 방을 보므로 방과 한 번에 올릴 수 없다.
 * 초대 코드를 보여 주기 전에 올려야, 바로 들어온 상대도 결산할 해를 받는다.
 */
async function uploadSheets(db: Firestore, created: Session): Promise<Session> {
  let session = created;
  for (;;) {
    const { code, me, synced } = session;
    const step = nextStep(synced, outgoing(me));
    if (step?.write?.kind !== 'sheets' || 'left' in step.next.side) return session;
    const before = updatedAtOf(synced);
    const updatedAt = Math.max(Date.now(), before + 1);
    const next: Outgoing = { ...step.next, side: { ...step.next.side, updatedAt } };
    try {
      await commitStep(db, code, me.id, { ...step, next }, before);
      session = { ...session, me: { ...me, updatedAt }, synced: next };
    } catch {
      // 방은 이미 만들었다. 올라갔는지 확인하고 다시 올리는 일은 engine이 이어서 한다.
      return { ...session, attempt: updatedAt };
    }
  }
}

type CreateInput = { uid: string; name: string; sinceYear: number; now: Date };

export const createRoom = (
  db: Firestore,
  { uid, name, sinceYear, now }: CreateInput,
  newCode?: () => string,
): Promise<Session> => createRoomWith(db, createHost({ id: uid, name, sinceYear, now }), newCode);

/** 내 몫을 갖고 새 방을 만든다. */
export async function createRoomWith(
  db: Firestore,
  me: Side,
  newCode: () => string = randomCode,
): Promise<Session> {
  const synced = onlySide(me);
  for (let tries = 0; tries < 5; tries++) {
    const code = newCode();
    let free = false;
    try {
      await runTransaction(db, async (tx) => {
        free = !(await tx.get(roomRef(db, code))).exists();
        if (!free) return;
        tx.set(roomRef(db, code), { members: [me.id] });
        tx.set(sideRef(db, code, me.id), synced.side);
      });
    } catch (error) {
      // 두 명이 찬 방은 읽을 수 없다. 이미 쓰는 코드이므로 다른 코드로 해 본다.
      if (!isDenied(error) || free) throw error;
    }
    if (free) return uploadSheets(db, { code, me, partner: null, synced, attempt: null });
  }
  throw new Error('쓸 수 있는 초대 코드를 찾지 못했다');
}

/** 이미 멤버인 방을 서버 기록으로 연다. */
export async function openRoom(
  db: Firestore,
  code: string,
  uid: string,
  now: Date,
): Promise<Session> {
  const room = roomDocSchema.parse((await getDocFromServer(roomRef(db, code))).data());
  const synced = await fetchDocs(db, code, uid, { mine: true });
  if ('left' in synced.side) throw new RoomError('closed');

  const partnerId = room.members.find((member) => member !== uid);
  const partner = partnerId
    ? fromServer(partnerId, await fetchDocs(db, code, partnerId, { mine: false }))
    : null;

  let me = fromServer(uid, synced);
  const fresh = Object.keys(me.recaps).length === 0 && Object.keys(me.plans).length === 0;
  if (me.role === 'guest' && fresh && partner && !partner.left) {
    me = createGuest({ id: uid, name: me.name, host: partner, now });
  }
  return { code, me, partner, synced, attempt: null };
}

/** 내가 멤버인 방을 모두 연다. 나간 방은 뺀다. */
export async function findRooms(db: Firestore, uid: string, now: Date): Promise<Session[]> {
  const mine = query(collection(db, 'rooms'), where('members', 'array-contains', uid));
  const { docs } = await getDocsFromServer(mine);
  const sessions = await Promise.all(
    docs.map(({ id: code }) =>
      openRoom(db, code, uid, now).catch((error) => {
        if (error instanceof RoomError && error.reason === 'closed') return null;
        // 하나라도 읽지 못하면 없는 것처럼 보이지 않게 실패로 알린다.
        throw error;
      }),
    ),
  );
  return sessions.filter((session) => session !== null);
}

type JoinInput = { uid: string; name: string; code: string; now: Date };

export async function joinRoom(
  db: Firestore,
  { uid, name, code, now }: JoinInput,
): Promise<Session> {
  // 들어가기 전에는 만든 사람의 글을 읽을 수 없다. 이름만 갖고 들어간 뒤 해 목록을 받는다.
  const empty: Side = {
    id: uid,
    role: 'guest',
    name: name.trim(),
    recaps: {},
    plans: {},
    updatedAt: now.getTime(),
  };
  let canRead = false;
  try {
    const enter = () => runTransaction(db, async (tx) => {
      canRead = false;
      const room = await tx.get(roomRef(db, code));
      canRead = true;
      if (!room.exists()) throw new RoomError('notFound');
      const { members } = roomDocSchema.parse(room.data());
      // 들어갔지만 응답을 받지 못해 다시 누른 경우
      if (members.includes(uid)) return;
      tx.update(roomRef(db, code), { members: [...members, uid] });
      tx.set(sideRef(db, code, uid), outgoing(empty).side);
    });
    await retryDenied(enter);
  } catch (error) {
    if (isDenied(error)) throw new RoomError(canRead ? 'closed' : 'full');
    throw error;
  }
  return openRoom(db, code, uid, now);
}

/** 서버에서 내 글을 모두 지우고 나갔다는 표시만 남긴다. */
export async function leaveRoom(db: Firestore, code: string, uid: string): Promise<void> {
  for (let tries = 0; tries < 5; tries++) {
    const docs = await fetchDocs(db, code, uid, { mine: true });
    if ('left' in docs.side) return;
    const { role } = docs.side;
    const erase = () => runTransaction(db, async (tx) => {
      const current = (await tx.get(sideRef(db, code, uid))).data();
      // 목록을 읽은 뒤 다른 기기가 글을 더 올렸으면 남는 글이 없게 다시 읽는다.
      if (current?.updatedAt !== updatedAtOf(docs)) return false;
      tx.set(sideRef(db, code, uid), { role, left: true });
      for (const kind of ['sheets', 'recaps', 'plans'] satisfies YearDocs[]) {
        for (const year of Object.keys(docs[kind])) tx.delete(yearRef(db, code, uid, kind, year));
      }
      return true;
    });
    if (await retryDenied(erase)) return;
  }
  throw new Error('나가는 동안 문서가 계속 바뀌었다');
}
