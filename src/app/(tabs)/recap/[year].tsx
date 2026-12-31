import { Redirect, router } from 'expo-router';

import { recapStatus, type Room } from '@/domain';
import { RecapYear } from '@/features/recap/RecapYear';
import { useListOnNewRoom } from '@/features/room/useListOnNewRoom';
import { useRoomYear } from '@/features/room/useRoomYear';
import { BackHead } from '@/ui/BackHead';
import { Screen } from '@/ui/Screen';
import { T } from '@/ui/T';
import { useKeepScroll } from '@/ui/useKeepScroll';

export default function RecapYearScreen() {
  useListOnNewRoom();
  const found = useRoomYear('recaps');
  if (!found) return <Redirect href="/recap" />;
  const { kind } = recapStatus(found.room, found.year);
  // 질문지가 확정되거나 결산이 열리면 새 내용을 맨 위부터 보여 준다.
  return <Year key={kind === 'waiting' ? 'writing' : kind} {...found} />;
}

function Year({ room, year }: { room: Room; year: number }) {
  const scroll = useKeepScroll();
  return (
    <Screen scroll={scroll}>
      <BackHead label="결산" onPress={() => router.dismissTo('/recap')} />
      <T variant="title" accessibilityRole="header">
        {`${year}년 결산`}
      </T>
      <RecapYear room={room} year={year} />
    </Screen>
  );
}
