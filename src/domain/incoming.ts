import type { Outgoing } from './outgoing';
import { blankPlan, blankRecap } from './side';
import type { Plan, Recap, Side } from './types';

/**
 * 서버 문서를 폰에 저장하는 모양으로 바꾼다.
 * 상대 몫에서 아직 받지 못한 답과 목표는 빈 값이고, 완료했는지는 done으로만 안다.
 */
export function fromServer(id: string, docs: Outgoing): Side {
  const { side, sheets, recaps, plans } = docs;
  if ('left' in side) {
    return { id, role: side.role, name: '', recaps: {}, plans: {}, left: true, updatedAt: 0 };
  }
  const { role, name, since, planYears, recapsDone, plansDone, updatedAt } = side;
  return {
    id,
    role,
    name,
    ...(since && { since }),
    recaps: Object.fromEntries(
      Object.entries(sheets).map(([year, sheet]) => [
        year,
        { ...sheet, answers: recaps[year]?.answers ?? {}, done: recapsDone.includes(year) },
      ]),
    ),
    plans: Object.fromEntries(
      planYears.map((year) => [
        year,
        { goals: plans[year]?.goals ?? [], done: plansDone.includes(year) },
      ]),
    ),
    updatedAt,
  };
}

const hasAnswer = (recap: Recap) => Object.values(recap.answers).some((answer) => answer.trim());

/**
 * 다른 기기에서 고친 기록이 서버에 있을 때 내 몫을 맞춘다.
 * 서버를 따르되, 서버에 없는 것(완료하지 않은 해의 답과 목표, 고치는 중인 목표)은 폰의 것을 남긴다.
 * 이 폰에서 완료를 눌렀지만 올리지 못한 해는 글만 남기고 완료를 푼다. 오래된 답으로 열리지 않게 하기 위해서다.
 */
export function adoptServer(local: Side, docs: Outgoing): Side {
  const server = fromServer(local.id, docs);
  if (server.left) return server;

  const recaps = { ...server.recaps };
  for (const [year, mine] of Object.entries(local.recaps)) {
    if (recaps[year]?.done || !hasAnswer(mine)) continue;
    recaps[year] = { ...(recaps[year] ?? blankRecap()), answers: mine.answers };
  }

  const plans: Record<string, Plan> = { ...server.plans };
  for (const [year, mine] of Object.entries(local.plans)) {
    const theirs = plans[year] ?? blankPlan();
    if (theirs.done) {
      if (mine.draft) plans[year] = { ...theirs, draft: mine.draft };
    } else {
      const goals = mine.draft ?? mine.goals;
      if (goals.length > 0) plans[year] = { goals, done: false };
    }
  }
  return { ...server, recaps, plans };
}
