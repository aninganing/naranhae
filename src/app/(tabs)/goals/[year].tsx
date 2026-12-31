import { Redirect, router } from 'expo-router';

import { planStatus } from '@/domain';
import { GoalsYear } from '@/features/goals/GoalsYear';
import { useListOnNewRoom } from '@/features/room/useListOnNewRoom';
import { useRoomYear } from '@/features/room/useRoomYear';
import { BackHead } from '@/ui/BackHead';
import { Screen } from '@/ui/Screen';
import { T } from '@/ui/T';

export default function GoalsYearScreen() {
  useListOnNewRoom();
  const found = useRoomYear('plans');
  if (!found) return <Redirect href="/goals" />;
  return (
    // 목표가 열리면 새 내용을 맨 위부터 보여 준다.
    <Screen key={planStatus(found.room, found.year).kind}>
      <BackHead label="목표" onPress={() => router.dismissTo('/goals')} />
      <T variant="title" accessibilityRole="header">
        {`${found.year}년 목표`}
      </T>
      <GoalsYear {...found} />
    </Screen>
  );
}
