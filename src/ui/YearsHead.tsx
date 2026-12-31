import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, size } from '@/theme';

import { T } from './T';
import { TextButton } from './TextButton';

type Props = {
  title: string;
  /** 추가할 수 있는 해. 비어 있으면 버튼을 숨긴다 */
  addable: number[];
  onAdd: (year: number) => void;
};

/** 연도 목록의 제목과 '다른 해 추가' */
export function YearsHead({ title, addable, onAdd }: Props) {
  const [open, setOpen] = useState(false);
  const canAdd = addable.length > 0;
  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <T variant="title" accessibilityRole="header">
          {title}
        </T>
        {canAdd && (
          <TextButton label={open ? '닫기' : '다른 해 추가'} onPress={() => setOpen(!open)} />
        )}
      </View>
      {open && canAdd && (
        <View style={styles.years}>
          {addable.map((year) => (
            <Pressable
              key={year}
              accessibilityRole="button"
              accessibilityLabel={`${year}년 추가`}
              onPress={() => {
                setOpen(false);
                onAdd(year);
              }}
              style={({ pressed }) => [styles.year, pressed && styles.pressed]}>
              <T variant="action">{year}</T>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 8, marginBottom: 16 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  years: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  year: {
    minHeight: size.touch,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.line,
  },
  pressed: { opacity: 0.65 },
});
