import { recapStatus, type Room } from '@/domain';

export function recapStatusText(room: Room, year: number): string {
  const status = recapStatus(room, year);
  switch (status.kind) {
    case 'choosing':
      return '질문 고르는 중';
    case 'writing':
      return `${status.answered} / ${status.total}`;
    case 'waiting':
      return '상대를 기다려요';
    case 'opened':
      return `${room.me.name}, ${room.partner?.name} 함께 열었어요`;
    case 'partnerLeft':
      return '상대가 나갔어요';
  }
}
