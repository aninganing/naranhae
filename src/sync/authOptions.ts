import { browserPopupRedirectResolver, indexedDBLocalPersistence } from 'firebase/auth';

/** 웹: 로그인을 브라우저에 남기고, Google 로그인 창을 쓸 수 있게 한다. 네이티브는 authOptions.native.ts를 쓴다. */
export const authOptions = {
  persistence: indexedDBLocalPersistence,
  popupRedirectResolver: browserPopupRedirectResolver,
};
