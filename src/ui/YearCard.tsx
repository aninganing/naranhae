import { Pressable, StyleSheet } from 'react-native';

import { colors, radius } from '@/theme';

import { T } from './T';

type Props = { year: number; status: string; onPress: () => void };

export function YearCard({ year, status, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${year}년, ${status}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <T variant="year">{year}</T>
      <T variant="label" color="soft" style={styles.status}>
        {status}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: radius.card,
    backgroundColor: colors.tint,
  },
  pressed: { opacity: 0.65 },
  status: { flex: 1, minWidth: 0, textAlign: 'right' },
});
