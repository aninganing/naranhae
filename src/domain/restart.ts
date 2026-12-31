import { recapStatus } from './recap';
import { partnerLeft } from './side';
import { baseQuestions, questionsOf, sheetState } from './sheet';
import type { BaseMark, Plan, Recap, Room, Side, YearKind } from './types';
import { sinceYear } from './years';

/**
 * 새 방으로 옮길 내 몫을 만든다. 상대 몫이 없어져도 달라지지 않게, 지금 보이는 질문지와 처음 만난 해를 옮긴다.
 * 옮긴 해는 모두 완료 전으로 돌아가므로 새로 들어온 사람에게 바로 열리지 않는다.
 */
export function movedSide(room: Room, now: Date): Side {
  const { id, name, role, recaps, plans } = room.me;
  const at = now.getTime();
  const since = sinceYear(room);

  function moveRecap(key: string, { extras, answers }: Recap): Recap {
    const year = Number(key);
    // 상대가 추가한 질문은 옮기지 않으므로 거기에 쓴 답도 뺀다.
    const kept = new Set(
      questionsOf(room, year)
        .filter((q) => q.by === 'base' || q.by === role)
        .map((q) => q.id),
    );
    const base: Record<string, BaseMark> = {};
    for (const q of baseQuestions(year)) if (!kept.has(q.id)) base[q.id] = { off: true, at };
    return {
      base,
      extras,
      sheetSig: '',
      answers: Object.fromEntries(Object.entries(answers).filter(([q]) => kept.has(q))),
      done: false,
    };
  }
  const movePlan = ({ goals, draft }: Plan): Plan => ({ goals: draft ?? goals, done: false });

  return {
    id,
    role: 'host',
    name,
    ...(since !== null && { since: { year: since, at } }),
    recaps: Object.fromEntries(
      Object.entries(recaps).map(([year, recap]) => [year, moveRecap(year, recap)]),
    ),
    plans: Object.fromEntries(Object.entries(plans).map(([year, plan]) => [year, movePlan(plan)])),
    updatedAt: at,
  };
}

/** 옮기면서 풀린 해. recaps와 plans는 완료했던 해, sheets는 질문지만 확인했던 결산이다. */
export type Redo = Record<YearKind | 'sheets', string[]>;

export function redoYears({ me }: Room, before?: Redo): Redo {
  const done = (kind: YearKind) =>
    Object.keys(me[kind]).filter(
      (year) => me[kind][year]!.done || before?.[kind].includes(year),
    );
  const recaps = done('recaps');
  const sheets = Object.keys(me.recaps).filter(
    (year) =>
      !recaps.includes(year) &&
      (me.recaps[year]!.sheetSig !== '' || before?.sheets.includes(year)),
  );
  return { recaps, plans: done('plans'), sheets };
}

/** 다시 확인하거나 완료한 해와 뺀 해를 지운다. 남은 것이 없으면 undefined */
export function trimRedo(me: Side, redo: Redo | undefined): Redo | undefined {
  if (!redo) return undefined;
  const left = (kind: YearKind) => redo[kind].filter((year) => me[kind][year]?.done === false);
  const next = {
    recaps: left('recaps'),
    plans: left('plans'),
    sheets: redo.sheets.filter((year) => me.recaps[year]?.sheetSig === ''),
  };
  return Object.values(next).some((years) => years.length > 0) ? next : undefined;
}

/**
 * 옮긴 해에서 지금 내가 다시 할 일. complete: 다시 완료하기, sheet: 질문지 다시 확인하기.
 * 질문지를 확인하고 상대를 기다리는 동안은 할 일이 없다.
 */
export function redoOf(
  room: Room,
  redo: Redo | undefined,
  kind: YearKind,
  year: number,
): 'complete' | 'sheet' | null {
  const left = trimRedo(room.me, redo);
  if (!left || partnerLeft(room)) return null;
  const key = String(year);
  if (kind === 'recaps') {
    if (left.sheets.includes(key)) return 'sheet';
    if (recapStatus(room, year).kind === 'choosing' && sheetState(room, year).mine) return null;
  }
  return left[kind].includes(key) ? 'complete' : null;
}
