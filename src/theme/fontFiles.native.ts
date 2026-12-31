import { fonts } from './typography';

/** 네이티브: woff2를 읽지 못해서 otf를 쓴다. */
export const fontFiles = {
  [fonts.regular]: require('@/assets/fonts/Pretendard-Regular.otf'),
  [fonts.semiBold]: require('@/assets/fonts/Pretendard-SemiBold.otf'),
  [fonts.bold]: require('@/assets/fonts/Pretendard-Bold.otf'),
};
