import { Pressable, StyleSheet } from 'react-native';

import { size } from '@/theme';

import { T } from './T';

type Props = {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
};

export function TextButton({ label, onPress, accessibilityLabel = label }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <T variant="action" color="soft">
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: size.touch, alignSelf: 'flex-start', justifyContent: 'center' },
  pressed: { opacity: 0.65 },
});
