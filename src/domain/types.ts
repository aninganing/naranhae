export type Role = 'host' | 'guest';

/** 기본 질문을 빼거나 되돌린 기록 */
export type BaseMark = { off: boolean; at: number };

/** 내가 추가한 질문 */
export type Extra = { id: string; text: string };

export type Recap = {
  base: Record<string, BaseMark>;
  extras: Extra[];
  /** 내가 확인한 질문지의 지문. 확인하지 않았으면 빈 글자 */
  sheetSig: string;
  /** 질문 id → 답 */
  answers: Record<string, string>;
  done: boolean;
};

export type Goal = { id: string; text: string; done: boolean };

export type Plan = {
  goals: Goal[];
  /** 완료한 뒤 고치는 중인 목표. 폰에만 둔다 */
  draft?: Goal[];
  done: boolean;
};

export type Side = {
  /** Firebase uid */
  id: string;
  role: Role;
  name: string;
  since?: { year: number; at: number };
  /** '2026' → 결산 */
  recaps: Record<string, Recap>;
  /** '2027' → 목표 */
  plans: Record<string, Plan>;
  /** 방을 나감 */
  left?: true;
  /** 저장할 때 적는다. 여기 있는 함수는 고치지 않는다 */
  updatedAt: number;
};

/** 규칙은 늘 두 사람 몫을 함께 본다. 바꾸는 함수는 새 내 몫(Side)을 돌려준다. */
export type Room = { me: Side; partner: Side | null };

export type Question = { id: string; text: string; by: 'base' | Role };

export type YearKind = 'recaps' | 'plans';
