import { Pressable, StyleSheet } from 'react-native';

import { size, type ColorName } from '@/theme';

import { T } from './T';

type Props = {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
  color?: ColorName;
};

export function TextButton({
  label,
  onPress,
  accessibilityLabel = label,
  color = 'soft',
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <T variant="action" color={color}>
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: size.touch, alignSelf: 'flex-start', justifyContent: 'center' },
  pressed: { opacity: 0.65 },
});
