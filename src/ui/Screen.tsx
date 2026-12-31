import type { ComponentProps, PropsWithChildren } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, space } from '@/theme';

import { useHideSplash } from './useHideSplash';

type Props = PropsWithChildren<{
  /** useKeepScroll이 돌려준 값 */
  scroll?: Pick<ComponentProps<typeof ScrollView>, 'ref' | 'onScroll' | 'scrollEventThrottle'>;
}>;

/** 노치와 상태 표시줄을 피하고 화면 여백을 맞춘다. 웹과 달리 RN의 View는 넘쳐도 스크롤되지 않아 ScrollView를 쓴다. */
export function Screen({ children, scroll }: Props) {
  const insets = useSafeAreaInsets();
  useHideSplash();
  return (
    <ScrollView
      {...scroll}
      // 키보드가 열린 채 버튼을 눌러도 한 번에 눌리게 한다.
      keyboardShouldPersistTaps="handled"
      // 웹에서 스크롤바가 생겼다 사라지면 폭이 바뀌어 화면이 떨린다.
      showsVerticalScrollIndicator={false}
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32 },
      ]}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: space.screen },
});
