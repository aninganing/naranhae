import { deleteApp, initializeApp, type FirebaseOptions } from 'firebase/app';
import {
  connectAuthEmulator,
  initializeAuth,
  inMemoryPersistence,
  signInAnonymously,
  type Auth,
  type Dependencies,
} from 'firebase/auth';
import { connectFirestoreEmulator, initializeFirestore, type Firestore } from 'firebase/firestore';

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

/**
 * 사파리 엔진은 이어진 응답으로 온 새 소식을 최대 30초쯤 붙잡고 있다가 넘겨준다.
 * 소식이 올 때마다 응답을 끝내는 방식(긴 폴링)을 써서 바로 받는다. 웹에서는 브라우저와 상관없이 같은 방식을 쓴다.
 */
const dbSettings = typeof document === 'undefined' ? {} : { experimentalForceLongPolling: true };

type Firebase = { auth: Auth; db: Firestore };

function connect(authWith: Dependencies, name?: string): Firebase {
  const app = initializeApp(options(), name);
  const auth = initializeAuth(app, authWith);
  const db = initializeFirestore(app, dbSettings);
  if (useEmulator) {
    const host = process.env.EXPO_PUBLIC_EMULATOR_HOST || 'localhost';
    connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
    connectFirestoreEmulator(db, host, 8080);
  }
  return { auth, db };
}

let firebase: Firebase | null = null;

/** 처음 쓸 때 연결한다. */
export const getFirebase = (): Firebase => (firebase ??= connect(authOptions));

/** 지금 로그인은 그대로 두고, 다른 계정으로 잠깐 연결해 일한다. 폰에 남기지 않는다. */
export async function withOtherLogin<T>(run: (other: Firebase) => Promise<T>): Promise<T> {
  const other = connect({ persistence: inMemoryPersistence }, `other-${Date.now()}`);
  try {
    return await run(other);
  } finally {
    await deleteApp(other.auth.app);
  }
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
