import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { useVisibleArea } from './useVisibleArea';

/**
 * 웹에서 키보드가 열린 동안 숨긴다. 아이폰은 아래쪽 입력칸을 누르면 화면을 통째로 밀어 올려서,
 * 그냥 두면 화면 아래에 붙은 것이 키보드 위로 올라온다. 쓰던 칸이 움직이지 않게 자리는 남긴다.
 */
export function HideOnKeyboard({ children }: PropsWithChildren) {
  const hidden = useVisibleArea()?.keyboard ?? false;
  return (
    <View aria-hidden={hidden} style={hidden && styles.hidden}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ hidden: { opacity: 0, pointerEvents: 'none' } });
