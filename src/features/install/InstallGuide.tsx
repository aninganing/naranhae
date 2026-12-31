import { StyleSheet, View } from 'react-native';

import { Screen } from '@/ui/Screen';
import { T } from '@/ui/T';

import type { InstallStep } from './installStep';

const guides = {
  openSafari: {
    why: '여기서는 홈 화면에 추가할 수 없어요. 사파리로 먼저 열어 주세요.',
    steps: [
      '화면 아래나 위에 있는 공유 버튼이나 메뉴를 눌러요',
      '‘Safari로 열기’를 골라요',
      '사파리에서 다음 안내를 따라 주세요',
    ],
    help: '‘Safari로 열기’가 없으면 링크를 복사해서 사파리 주소창에 붙여 넣어 주세요.',
  },
  addToHome: {
    why: '홈 화면에 추가해야 적은 글이 남아요. 여기서 적은 글은 홈 화면 앱에서 보이지 않아요.',
    steps: [
      '공유 버튼을 눌러요',
      '‘홈 화면에 추가’를 골라요',
      '‘웹 앱으로 열기’가 켜져 있는지 보고 ‘추가’를 눌러요',
      '홈 화면에서 나란해를 열어요',
    ],
    help: '공유 버튼이 안 보이면 주소창 옆 메뉴 안에 있어요.',
  },
};

export function InstallGuide({ step }: { step: Exclude<InstallStep, 'none'> }) {
  const { why, steps, help } = guides[step];
  return (
    <Screen>
      <T variant="display" accessibilityRole="header">
        나란해
      </T>
      <T color="soft">{why}</T>
      <View style={styles.steps}>
        {steps.map((text, index) => (
          <View key={text} style={styles.step}>
            <T variant="name">{index + 1}</T>
            <T style={styles.text}>{text}</T>
          </View>
        ))}
      </View>
      <T color="soft">{help}</T>
    </Screen>
  );
}

const styles = StyleSheet.create({
  steps: { gap: 16, marginVertical: 28 },
  step: { flexDirection: 'row', gap: 14 },
  text: { flex: 1, minWidth: 0 },
});
