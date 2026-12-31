import {
  deleteUser,
  getRedirectResult,
  GoogleAuthProvider,
  linkWithCredential,
  linkWithRedirect,
  signInWithCredential,
  signInWithRedirect,
  type AuthError,
  type OAuthCredential,
} from 'firebase/auth';

import { getFirebase, withOtherLogin } from './firebase';
import { findRooms } from './rooms';
import type { Session } from './schema';

export type { OAuthCredential };

/** 이 폰의 로그인. google은 연결한 Google 계정의 이메일이고, 연결하지 않았으면 null */
export type Account = { uid: string; google: string | null };

export async function currentAccount(): Promise<Account | null> {
  const { auth } = getFirebase();
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) return null;
  const google = user.providerData.find((info) => info.providerId === 'google.com');
  return { uid: user.uid, google: google ? (google.email ?? 'Google') : null };
}

/** link: 지금 로그인에 연결, load: 그 계정으로 로그인. 앱이 Google 화면으로 넘어간다. */
export async function goToGoogle(intent: 'link' | 'load'): Promise<void> {
  const { auth } = getFirebase();
  await auth.authStateReady();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  if (intent === 'load') await signInWithRedirect(auth, provider);
  else if (auth.currentUser) await linkWithRedirect(auth.currentUser, provider);
  else throw new Error('연결할 로그인이 없다');
}

export type GoogleResult =
  | { kind: 'none' }
  | { kind: 'linked' }
  | { kind: 'signedIn'; uid: string }
  /** 이미 다른 로그인이 쓰는 Google 계정이다. 지금 로그인은 바뀌지 않았다 */
  | { kind: 'taken'; credential: OAuthCredential };

const CANCELLED = ['auth/user-cancelled', 'auth/redirect-cancelled-by-user'];

/** Google 화면에서 돌아왔을 때의 결과 */
export async function googleResult(): Promise<GoogleResult> {
  try {
    const result = await getRedirectResult(getFirebase().auth);
    if (!result) return { kind: 'none' };
    return result.operationType === 'link'
      ? { kind: 'linked' }
      : { kind: 'signedIn', uid: result.user.uid };
  } catch (error) {
    const { code } = error as AuthError;
    if (CANCELLED.includes(code)) return { kind: 'none' };
    const credential =
      code === 'auth/credential-already-in-use'
        ? GoogleAuthProvider.credentialFromError(error as AuthError)
        : null;
    if (credential) return { kind: 'taken', credential };
    throw error;
  }
}

/**
 * 다른 로그인이 쓰는 Google 계정의 방을 찾는다. 지금 로그인은 그대로 둔다.
 * 방이 하나도 없으면 그 빈 로그인을 지우고 지금 로그인에 연결한다.
 */
export async function roomsOrLink(credential: OAuthCredential, now: Date): Promise<Session[]> {
  const rooms = await withOtherLogin(async ({ auth, db }) => {
    const { user } = await signInWithCredential(auth, credential);
    const found = await findRooms(db, user.uid, now);
    if (found.length === 0) await deleteUser(user);
    return found;
  });
  const { currentUser } = getFirebase().auth;
  if (rooms.length === 0 && currentUser) await linkWithCredential(currentUser, credential);
  return rooms;
}

export async function signInWith(credential: OAuthCredential): Promise<void> {
  await signInWithCredential(getFirebase().auth, credential);
}
