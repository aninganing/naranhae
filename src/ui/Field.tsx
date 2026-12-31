import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, radius, size, typography } from '@/theme';

import { T } from './T';

type Props = Omit<TextInputProps, 'style' | 'accessibilityLabel'> & { label: string };

/** 이름표가 있는 한 줄 입력칸. 글자가 16px보다 작으면 아이폰 웹이 화면을 확대한다. */
export function Field({ label, ...props }: Props) {
  return (
    <View style={styles.field}>
      <T variant="label" color="soft">
        {label}
      </T>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.hint}
        {...props}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  // lineHeight를 넣으면 iOS에서 한 줄 입력칸의 글자가 아래로 치우친다.
  input: {
    fontFamily: typography.input.fontFamily,
    fontSize: typography.input.fontSize,
    minHeight: size.control,
    borderRadius: radius.control,
    paddingHorizontal: 16,
    color: colors.ink,
    backgroundColor: colors.tint,
  },
});
