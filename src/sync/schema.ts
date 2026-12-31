import { z } from 'zod';

const year = z.string().regex(/^\d{4}$/);
const role = z.enum(['host', 'guest']);
const since = z.object({ year: z.number(), at: z.number() });
const goal = z.object({ id: z.string(), text: z.string(), done: z.boolean() });

const sheet = {
  base: z.record(z.string(), z.object({ off: z.boolean(), at: z.number() })),
  extras: z.array(z.object({ id: z.string(), text: z.string() })),
  sheetSig: z.string(),
};
const answers = z.record(z.string(), z.string());

export const roomDocSchema = z.object({ members: z.array(z.string()).min(1).max(2) });

export const sideDocSchema = z.union([
  z.object({ role, left: z.literal(true) }),
  z.object({
    role,
    name: z.string(),
    since: since.optional(),
    planYears: z.array(year),
    recapsDone: z.array(year),
    plansDone: z.array(year),
    updatedAt: z.number(),
  }),
]);
export const sheetDocSchema = z.object(sheet);
export const recapDocSchema = z.object({ answers });
export const planDocSchema = z.object({ goals: z.array(goal) });

const outgoingSchema = z.object({
  side: sideDocSchema,
  sheets: z.record(year, sheetDocSchema),
  recaps: z.record(year, recapDocSchema),
  plans: z.record(year, planDocSchema),
});

const sideSchema = z.object({
  id: z.string(),
  role,
  name: z.string(),
  since: since.optional(),
  recaps: z.record(year, z.object({ ...sheet, answers, done: z.boolean() })),
  plans: z.record(
    year,
    z.object({ goals: z.array(goal), draft: z.array(goal).optional(), done: z.boolean() }),
  ),
  left: z.literal(true).optional(),
  updatedAt: z.number(),
});

/** 폰에 저장하는 것 전부 */
export const sessionSchema = z.object({
  code: z.string(),
  me: sideSchema,
  partner: sideSchema.nullable(),
  /** 서버에 있다고 확인한 내 문서. 이것과 다른 것만 올린다 */
  synced: outgoingSchema,
  /** 올렸지만 응답을 받지 못했을 수 있는 쓰기의 updatedAt */
  attempt: z.number().nullable(),
  /** 새 코드로 다시 시작한 뒤 아직 나가지 못한 전 방의 코드 */
  leaving: z.array(z.string()).optional(),
  /** 새 방으로 옮기면서 풀린 해. 다시 확인하거나 완료하면 지운다 */
  redo: z
    .object({
      recaps: z.array(year),
      plans: z.array(year),
      // 이 칸이 생기기 전에 저장한 기록에는 없다.
      sheets: z.array(year).default([]),
    })
    .optional(),
});

export type Session = z.infer<typeof sessionSchema>;
