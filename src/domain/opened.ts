import { isPlanOpen } from './plan';
import { isRecapOpen } from './recap';
import type { Room, YearKind } from './types';
import { yearsOf } from './years';

/** 함께 연 햇수 */
export const openedCount = (room: Room, kind: YearKind): number =>
  yearsOf(room, kind).filter((year) =>
    kind === 'recaps' ? isRecapOpen(room, year) : isPlanOpen(room, year),
  ).length;
