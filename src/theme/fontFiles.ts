import { fonts } from './typography';

/** 웹: 용량이 작은 woff2. 네이티브는 fontFiles.native.ts를 쓴다. */
export const fontFiles = {
  [fonts.regular]: require('@/assets/fonts/Pretendard-Regular.woff2'),
  [fonts.semiBold]: require('@/assets/fonts/Pretendard-SemiBold.woff2'),
  [fonts.bold]: require('@/assets/fonts/Pretendard-Bold.woff2'),
};
