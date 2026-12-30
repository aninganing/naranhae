import { limits } from './limits';
import { partnerLeft, planOf, withPlan } from './side';
import type { Goal, Plan, Room, Side } from './types';

export const isPlanOpen = (room: Room, year: number): boolean =>
  !partnerLeft(room) && planOf(room.me, year).done && planOf(room.partner, year).done;

/** 지금 고칠 수 있는 목록. 완료한 뒤에는 '목표 고치기'를 누른 동안의 draft만 고친다. */
const editable = ({ done, goals, draft }: Plan): Goal[] | undefined => (done ? draft : goals);

function editGoals(room: Room, year: number, edit: (goals: Goal[]) => Goal[]): Side {
  const plan = planOf(room.me, year);
  const goals = editable(plan);
  if (partnerLeft(room) || !goals) return room.me;
  const next = edit(goals);
  if (next === goals) return room.me;
  return withPlan(room.me, year, plan.done ? { ...plan, draft: next } : { ...plan, goals: next });
}

export function addGoal(room: Room, year: number, { id, text }: { id: string; text: string }): Side {
  const clean = text.trim();
  if (clean === '' || clean.length > limits.goal) return room.me;
  return editGoals(room, year, (goals) =>
    goals.length < limits.goals ? [...goals, { id, text: clean, done: false }] : goals,
  );
}

/** 쓰는 동안에는 빈 글자도 둔다. 빈 목표는 완료할 때 빠진다. */
export const changeGoal = (room: Room, year: number, id: string, text: string): Side =>
  editGoals(room, year, (goals) =>
    goals.map((goal) => (goal.id === id ? { ...goal, text: text.slice(0, limits.goal) } : goal)),
  );

export const removeGoal = (room: Room, year: number, id: string): Side =>
  editGoals(room, year, (goals) => goals.filter((goal) => goal.id !== id));

/** 고치는 중인 목록을 완료된 목록으로 만든다. 목표가 하나도 없으면 바꾸지 않는다. */
function finish(room: Room, year: number): Side {
  const goals = (editable(planOf(room.me, year)) ?? [])
    .map((goal) => ({ ...goal, text: goal.text.trim() }))
    .filter((goal) => goal.text !== '');
  if (partnerLeft(room) || goals.length === 0) return room.me;
  return withPlan(room.me, year, { goals, done: true });
}

/** '목표 다 적었어요' */
export const completePlan = (room: Room, year: number): Side =>
  planOf(room.me, year).done ? room.me : finish(room, year);

/** '목표 고치기' */
export function startGoalEdits(room: Room, year: number): Side {
  const plan = planOf(room.me, year);
  if (partnerLeft(room) || !plan.done || plan.draft) return room.me;
  return withPlan(room.me, year, { ...plan, draft: plan.goals });
}

/** '다 고쳤어요' */
export const saveGoalEdits = (room: Room, year: number): Side =>
  planOf(room.me, year).done ? finish(room, year) : room.me;

/** 열린 뒤에만 체크한다. 고치는 동안 체크하면 draft와 어긋나므로 막는다. */
export function toggleGoal(room: Room, year: number, id: string): Side {
  const plan = planOf(room.me, year);
  if (!isPlanOpen(room, year) || plan.draft) return room.me;
  return withPlan(room.me, year, {
    ...plan,
    goals: plan.goals.map((goal) => (goal.id === id ? { ...goal, done: !goal.done } : goal)),
  });
}

export type PlanStatus =
  | { kind: 'writing'; partnerDone: boolean }
  | { kind: 'waiting' }
  | { kind: 'opened' }
  | { kind: 'partnerLeft' };

export function planStatus(room: Room, year: number): PlanStatus {
  if (partnerLeft(room)) return { kind: 'partnerLeft' };
  if (isPlanOpen(room, year)) return { kind: 'opened' };
  if (planOf(room.me, year).done) return { kind: 'waiting' };
  return { kind: 'writing', partnerDone: planOf(room.partner, year).done };
}

/** 달성률(0~100) */
export const percent = (goals: Goal[]): number =>
  goals.length === 0
    ? 0
    : Math.round((goals.filter((goal) => goal.done).length / goals.length) * 100);

export function cheer(value: number): string {
  if (value >= 100) return '다 해냈어요! 정말 멋졌어요';
  if (value >= 50) return '절반 넘었어요. 끝까지 힘내요!';
  if (value > 0) return '잘하고 있어요. 이대로 힘내요!';
  return '이제 시작이에요. 하나만 먼저 해봐요';
}
