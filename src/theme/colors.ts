export const colors = {
  bg: '#FFFFFF',
  tint: '#F6F6F5',
  line: '#E8E8E6',
  ink: '#24262B',
  soft: '#6A6D75',
  hint: '#74767D',
  dash: '#A9ABB0',
  check: '#8E9097',
  bad: '#B3261E',
  /** 겹친 두 원의 겹친 부분 */
  overlap: '#D9D3E2',
} as const;

export type ColorName = keyof typeof colors;

/** 사람마다 정해진 색. mid는 흰 바탕에서 글자색으로 쓰지 않는다. */
export const personColors = {
  host: { bg: '#EAF0FA', mid: '#8FAEDD', deep: '#3D5C8F' },
  guest: { bg: '#FBEFE9', mid: '#EBB39C', deep: '#8F5239' },
} as const;
