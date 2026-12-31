export const currentAccount = jest.fn(async () => ({ uid: 'A', google: null as string | null }));
export const goToGoogle = jest.fn(async () => {});
export const googleResult = jest.fn(async () => ({ kind: 'none' }));
export const roomsOrLink = jest.fn(async () => []);
export const signInWith = jest.fn(async () => {});
