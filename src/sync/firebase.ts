import { initializeApp, type FirebaseOptions } from 'firebase/app';
import { connectAuthEmulator, initializeAuth, signInAnonymously, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';

import { authOptions } from './authOptions';

const useEmulator = process.env.EXPO_PUBLIC_USE_EMULATOR === '1';

function options(): FirebaseOptions {
  // demo-로 시작하는 프로젝트는 실제 서버에 연결되지 않는다.
  if (useEmulator) {
    return {
      projectId: 'demo-naranhae',
      apiKey: 'demo',
      authDomain: 'demo-naranhae.firebaseapp.com',
    };
  }
  // EXPO_PUBLIC_ 값은 빌드할 때 글자로 바뀌므로 이름을 그대로 적어야 한다.
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY;
  const authDomain = process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;
  const appId = process.env.EXPO_PUBLIC_FIREBASE_APP_ID;
  if (!apiKey || !authDomain || !projectId || !appId) {
    throw new Error('.env에 Firebase 값이 없다. docs/FIREBASE.md를 본다.');
  }
  return { apiKey, authDomain, projectId, appId };
}

let firebase: { auth: Auth; db: Firestore } | null = null;

/** 처음 쓸 때 연결한다. */
export function getFirebase() {
  if (firebase) return firebase;
  const app = initializeApp(options());
  const auth = initializeAuth(app, authOptions);
  const db = getFirestore(app);
  if (useEmulator) {
    const host = process.env.EXPO_PUBLIC_EMULATOR_HOST || 'localhost';
    connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, host, 8080);
  }
  firebase = { auth, db };
  return firebase;
}

/** 이 폰에 남아 있는 로그인. 없으면 null */
export async function currentUid(): Promise<string | null> {
  const { auth } = getFirebase();
  await auth.authStateReady();
  return auth.currentUser?.uid ?? null;
}

export async function signIn(): Promise<string> {
  const uid = await currentUid();
  return uid ?? (await signInAnonymously(getFirebase().auth)).user.uid;
}
