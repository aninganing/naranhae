import AsyncStorage from '@react-native-async-storage/async-storage';
import * as auth from 'firebase/auth';

// getReactNativePersistence는 네이티브 번들에만 있고 공개 타입에는 빠져 있다.
const { getReactNativePersistence } = auth as unknown as {
  getReactNativePersistence(storage: typeof AsyncStorage): auth.Persistence;
};

/** 네이티브: 로그인을 AsyncStorage에 남긴다. */
export const authOptions = { persistence: getReactNativePersistence(AsyncStorage) };
