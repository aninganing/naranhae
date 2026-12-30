import { router, useLocalSearchParams } from 'expo-router';

import { BackHead } from '@/ui/BackHead';
import { Screen } from '@/ui/Screen';
import { T } from '@/ui/T';

export default function RecapYear() {
  const { year } = useLocalSearchParams<{ year: string }>();
  return (
    <Screen>
      <BackHead label="결산" onPress={() => router.dismissTo('/recap')} />
      <T variant="title" accessibilityRole="header">
        {year}년 결산
      </T>
    </Screen>
  );
}
