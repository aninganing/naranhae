import { useLocalSearchParams } from 'expo-router';

import { yearsOf, type Room, type YearKind } from '@/domain';

import { useRoom } from './roomStore';

/** 주소에 적힌 해의 방. 방이 없거나 목록에 없는 해면 null */
export function useRoomYear(kind: YearKind): { room: Room; year: number } | null {
  const params = useLocalSearchParams<{ year: string }>();
  const room = useRoom((state) => state.session);
  const year = Number(params.year);
  return room && yearsOf(room, kind).includes(year) ? { room, year } : null;
}
