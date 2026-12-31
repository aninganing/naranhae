import { partnerLeft, sinceYear, type Room } from '@/domain';

/** 여러 기록 가운데 고를 때 보여 줄 글 */
export function recordText(room: Room): string {
  const { me, partner } = room;
  if (!partner) return `${me.name} · 아직 상대가 없음`;
  if (partnerLeft(room)) return `${me.name} · 상대가 나감`;
  const since = sinceYear(room);
  return `${me.name}, ${partner.name}${since ? ` · ${since}년에 처음 만남` : ''}`;
}
