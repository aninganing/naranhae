/* global jest */
// 테스트에는 네이티브 저장소와 Firebase가 없다.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/sync/firebase');
jest.mock('@/sync/google');
