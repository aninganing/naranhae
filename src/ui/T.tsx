import { Platform, Text, type TextProps, type TextStyle } from 'react-native';

import { colors, typography, type ColorName, type TypographyName } from '@/theme';

type Props = TextProps & {
  variant?: TypographyName;
  color?: ColorName;
};

// 웹에서만 쓰는 CSS라 RN 타입에는 없다. 한글을 낱말 단위로 줄바꿈하고, 한 줄보다 긴 낱말만 자른다.
const webWrap = Platform.select({
  web: { wordBreak: 'keep-all', overflowWrap: 'anywhere' } as TextStyle,
});

/** 앱의 모든 글자는 이 컴포넌트로 그린다. 글꼴과 한글 줄바꿈을 여기서 정한다. */
export function T({ variant = 'body', color = 'ink', style, ...props }: Props) {
  return (
    <Text
      lineBreakStrategyIOS="hangul-word"
      {...props}
      style={[typography[variant], { color: colors[color] }, webWrap, style]}
    />
  );
}
