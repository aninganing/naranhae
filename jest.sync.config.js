/**
 * Auth와 Firestore 에뮬레이터가 필요한 두 사람 테스트. npm run test:sync로 실행한다.
 * @type {import('jest').Config}
 */
module.exports = {
  ...require('./jest.rules.config.js'),
  roots: ['<rootDir>/tests/sync'],
  // 두 사람이 동시에 쓰면 에뮬레이터가 잠금을 풀 때까지 몇 초씩 걸리고, 끊긴 연결을 다시 잇는 데는 더 걸린다.
  testTimeout: 90_000,
};
