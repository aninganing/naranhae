import { Pressable, StyleSheet } from 'react-native';

import { colors, radius, size } from '@/theme';

import { T } from './T';

type Props = { label: string; onPress: () => void; disabled?: boolean };

/** 화면의 주요 버튼 */
export function Button({ label, onPress, disabled = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}>
      <T variant="button" color={disabled ? 'hint' : 'bg'}>
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: size.control,
    paddingHorizontal: 20,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
  disabled: { backgroundColor: colors.tint },
  pressed: { opacity: 0.65 },
});
