import { indexedDBLocalPersistence } from 'firebase/auth';

/** 웹: 로그인을 브라우저에 남긴다. 네이티브는 persistence.native.ts를 쓴다. */
export const persistence = indexedDBLocalPersistence;
