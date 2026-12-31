import AsyncStorage from '@react-native-async-storage/async-storage';

import { outgoing } from '@/domain';
import { makeRoom } from '@/domain/__tests__/helpers';
import type { Session } from '@/sync/schema';

export function makeSession(change: Partial<Session> = {}): Session {
  const { me, partner } = makeRoom();
  return { code: 'K7M2QX', me, partner, synced: outgoing(me), attempt: null, ...change };
}

/** 폰에 저장된 방이 있는 상태로 만든다. */
export const saveSession = (session: Session) =>
  AsyncStorage.setItem('naranhae/session', JSON.stringify(session));
