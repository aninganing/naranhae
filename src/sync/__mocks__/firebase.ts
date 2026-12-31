export const getFirebase = jest.fn(() => ({ auth: {}, db: {} }));
/** 끝나지 않으면 공유가 시작되지 않아 화면만 시험할 수 있다. */
export const currentUid = jest.fn(() => new Promise<string | null>(() => {}));
export const signIn = jest.fn(async () => 'A');
