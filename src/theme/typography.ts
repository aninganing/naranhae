import { Platform, type TextStyle } from 'react-native';

/**
 * 웹과 달리 RN은 직접 넣은 글꼴의 굵기를 fontWeight로 골라 주지 않는다.
 * 그래서 굵기마다 글꼴 이름을 따로 두고 fontFamily로 고른다.
 */
export const fonts = {
  regular: 'Pretendard-Regular',
  semiBold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
} as const;

const text = (fontSize: number, lineHeight: number, fontFamily: string) =>
  ({ fontSize, lineHeight, fontFamily }) satisfies TextStyle;

export const typography = {
  /** 앱 이름, 초대 코드 */
  display: text(34, 44, fonts.bold),
  /** 화면 제목 */
  title: text(24, 33, fonts.bold),
  /** 함께 연 햇수 */
  count: text(22, 30, fonts.bold),
  year: text(20, 28, fonts.bold),
  /** 겹친 원 속 글자, 목표 카드의 이름 */
  name: text(17, 24, fonts.semiBold),
  button: text(16, 23, fonts.semiBold),
  input: text(16, 23, fonts.regular),
  /** 함께 보기의 질문 */
  question: text(16, 23, fonts.bold),
  /** 본문, 답, 고르지 않은 탭 */
  body: text(15, 23, fonts.regular),
  /** 고른 탭, 글자 버튼, 뒤로 가기 */
  action: text(15, 23, fonts.semiBold),
  /** 답 쓰는 칸 */
  answerInput: text(17, 28, fonts.regular),
  /** 동그라미 속 질문 */
  circleQuestion: text(13, 18, fonts.semiBold),
  /** 동그라미 속 답 */
  circleAnswer: text(14, 20, fonts.regular),
  /** 상태, 이름표 */
  label: text(13, 20, fonts.semiBold),
} as const;

export type TypographyName = keyof typeof typography;

// 웹에서만 쓰는 CSS라 RN 타입에는 없다. 한글을 낱말 단위로 줄바꿈하고, 한 줄보다 긴 낱말만 자른다.
export const webWrap = Platform.select({
  web: { wordBreak: 'keep-all', overflowWrap: 'anywhere' } as TextStyle,
});
