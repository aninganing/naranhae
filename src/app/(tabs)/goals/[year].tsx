import { router, useLocalSearchParams } from 'expo-router';

import { BackHead } from '@/ui/BackHead';
import { Screen } from '@/ui/Screen';
import { T } from '@/ui/T';

export default function GoalsYear() {
  const { year } = useLocalSearchParams<{ year: string }>();
  return (
    <Screen>
      <BackHead label="목표" onPress={() => router.dismissTo('/goals')} />
      <T variant="title" accessibilityRole="header">
        {year}년 목표
      </T>
    </Screen>
  );
}
