import { router } from 'expo-router';

import { Screen } from '@/ui/Screen';
import { T } from '@/ui/T';
import { TextButton } from '@/ui/TextButton';

export default function GoalsYears() {
  return (
    <Screen>
      <T variant="title" accessibilityRole="header">
        목표
      </T>
      {/* 연도 목록을 만들기 전까지 쓰는 임시 버튼 */}
      <TextButton label="2026년 보기" onPress={() => router.push('/goals/2026')} />
    </Screen>
  );
}
