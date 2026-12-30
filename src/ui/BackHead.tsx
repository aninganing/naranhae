import { Pressable, StyleSheet, View } from 'react-native';

import { colors, size } from '@/theme';

import { T } from './T';

type Props = {
  /** 돌아갈 목록 이름 */
  label: string;
  onPress: () => void;
};

export function BackHead({ label, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} 목록으로`}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <View style={styles.arrow} />
      <T variant="action">{label}</T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: size.touch,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 10,
  },
  pressed: { opacity: 0.65 },
  // 왼쪽과 아래 테두리만 그린 네모를 45도 돌려 화살표로 쓴다.
  arrow: {
    width: 10,
    height: 10,
    marginLeft: 3,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.ink,
    transform: [{ rotate: '45deg' }],
  },
});
