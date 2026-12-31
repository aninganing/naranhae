import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

import { T } from './T';

type Props = PropsWithChildren<{ year: number; status: string; onPress: () => void }>;

/** 연도와 상태. 더 보여 줄 것은 아래에 넣는다. */
export function YearCard({ year, status, onPress, children }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${year}년, ${status}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.row}>
        <T variant="year">{year}</T>
        <T variant="label" color="soft" style={styles.status}>
          {status}
        </T>
      </View>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 76,
    justifyContent: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: radius.card,
    backgroundColor: colors.tint,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  pressed: { opacity: 0.65 },
  status: { flex: 1, minWidth: 0, textAlign: 'right' },
});
