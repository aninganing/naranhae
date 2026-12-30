export const space = {
  /** 화면 좌우 여백 */
  screen: 20,
} as const;

export const radius = {
  /** 연도 카드, 목표 카드 */
  card: 18,
  /** 답 카드 */
  answer: 16,
  /** 버튼, 입력칸 */
  control: 14,
} as const;

export const size = {
  /** 버튼과 입력칸 높이 */
  control: 52,
  /** 누를 수 있는 영역의 최소 크기 */
  touch: 44,
} as const;
