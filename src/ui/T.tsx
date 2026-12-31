import { Text, type TextProps } from 'react-native';

import { colors, typography, webWrap, type ColorName, type TypographyName } from '@/theme';

type Props = TextProps & {
  variant?: TypographyName;
  color?: ColorName;
};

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
