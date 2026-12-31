import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { create } from 'zustand';

import { OFFLINE } from '@/features/room/actions';
import { roomStore } from '@/features/room/roomStore';
import { getFirebase } from '@/sync/firebase';
import {
  goToGoogle,
  googleResult,
  roomsOrLink,
  signInWith,
  type OAuthCredential,
} from '@/sync/google';
import { findRooms } from '@/sync/rooms';
import type { Session } from '@/sync/schema';

/** Google 화면에 다녀오면 앱이 새로 열리므로, 다녀오는 중이라는 것을 폰에 적어 둔다. */
const KEY = 'naranhae/google';

/** 네이티브에는 리디렉션 로그인이 없다. */
export const canUseGoogle = Platform.OS === 'web';

export type AccountStep =
  | { kind: 'idle'; message?: string }
  | { kind: 'busy' }
  /** credential이 있으면 아직 그 계정으로 로그인하지 않았다 */
  | { kind: 'choose'; rooms: Session[]; credential: OAuthCredential | null; error?: string };

export const useAccount = create<{ step: AccountStep }>(() => ({ step: { kind: 'idle' } }));
const setStep = (step: AccountStep) => useAccount.setState({ step });

// 방에 들어가거나 나가면 전 화면에서 보여 준 안내는 지난 일이다.
roomStore.store.subscribe(({ session }, before) => {
  const { step } = useAccount.getState();
  if (session?.code !== before.session?.code && step.kind === 'idle' && step.message) closeChoice();
});

export async function openGoogle(intent: 'link' | 'load') {
  setStep({ kind: 'busy' });
  try {
    await roomStore.vault.saved();
    await AsyncStorage.setItem(KEY, intent);
    await goToGoogle(intent);
  } catch (error) {
    console.warn('Google 화면을 열지 못함', error);
    await AsyncStorage.removeItem(KEY);
    setStep({ kind: 'idle', message: OFFLINE });
  }
}

/** Google 화면에서 돌아왔으면 이어서 한다. 앱을 켤 때 한 번 부른다. */
export async function finishGoogle() {
  if (!canUseGoogle || !(await AsyncStorage.getItem(KEY))) return;
  setStep({ kind: 'busy' });
  try {
    setStep(await nextStepOf());
  } catch (error) {
    console.warn('Google 로그인을 마치지 못함', error);
    setStep({ kind: 'idle', message: OFFLINE });
  } finally {
    await AsyncStorage.removeItem(KEY);
  }
}

async function nextStepOf(): Promise<AccountStep> {
  const result = await googleResult();
  if (result.kind === 'taken') {
    const { credential } = result;
    const rooms = await roomsOrLink(credential, new Date());
    return rooms.length > 0 ? { kind: 'choose', rooms, credential } : { kind: 'idle' };
  }
  if (result.kind !== 'signedIn') return { kind: 'idle' };

  const current = roomStore.vault.get();
  if (current?.me.id === result.uid) return { kind: 'idle' };
  const rooms = await findRooms(getFirebase().db, result.uid, new Date());
  if (rooms.length === 0) {
    return { kind: 'idle', message: '이 Google 계정에는 쓰던 기록이 없어요.' };
  }
  // 이 폰에 쓰던 방이 있으면 하나뿐이어도 물어본다.
  if (current || rooms.length > 1) return { kind: 'choose', rooms, credential: null };
  enterRecord(rooms[0]!);
  return { kind: 'idle' };
}

function enterRecord(session: Session) {
  roomStore.store.setState({ notice: null });
  roomStore.vault.set(session);
}

export async function chooseRecord(session: Session) {
  const { step } = useAccount.getState();
  if (step.kind !== 'choose') return;
  setStep({ kind: 'busy' });
  try {
    if (step.credential) await signInWith(step.credential);
    enterRecord(session);
    setStep({ kind: 'idle' });
  } catch (error) {
    console.warn('기록을 열지 못함', error);
    setStep({ ...step, error: OFFLINE });
  }
}

export const closeChoice = () => setStep({ kind: 'idle' });

/** 뒤로 밀어 돌아오면 브라우저가 떠날 때의 화면을 그대로 되살린다. 기다리는 상태를 푼다. */
export function watchReturn(): () => void {
  if (!canUseGoogle || typeof window === 'undefined' || !window.addEventListener) return () => {};
  const onShow = (event: PageTransitionEvent) => {
    if (!event.persisted) return;
    void AsyncStorage.removeItem(KEY);
    closeChoice();
  };
  window.addEventListener('pageshow', onShow);
  return () => window.removeEventListener('pageshow', onShow);
}
