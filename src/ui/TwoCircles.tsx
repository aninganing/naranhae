import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from '@/theme';

const R = 74;
const GAP = 112;
const WIDTH = GAP + R * 2 + 4;
const HEIGHT = R * 2 + 4;
const [LEFT, RIGHT, Y] = [R + 2, R + 2 + GAP, R + 2];
const MIDDLE = (LEFT + RIGHT) / 2;
const HALF = Math.sqrt(R ** 2 - (GAP / 2) ** 2);
const LENS = `M${MIDDLE} ${Y - HALF}A${R} ${R} 0 0 1 ${MIDDLE} ${Y + HALF}A${R} ${R} 0 0 1 ${MIDDLE} ${Y - HALF}`;

type Props = {
  left: { color: string; content?: ReactNode };
  /** 없으면 점선으로 비워 둔다 */
  right?: { color: string; content?: ReactNode };
};

/** 살짝 겹친 두 원 */
export function TwoCircles({ left, right }: Props) {
  return (
    <View style={styles.box}>
      <Svg width={WIDTH} height={HEIGHT} style={StyleSheet.absoluteFill}>
        <Circle cx={LEFT} cy={Y} r={R} fill={left.color} />
        {right ? (
          <>
            <Circle cx={RIGHT} cy={Y} r={R} fill={right.color} />
            <Path d={LENS} fill={colors.overlap} />
          </>
        ) : (
          <Circle
            cx={RIGHT}
            cy={Y}
            r={R}
            fill="none"
            stroke={colors.dash}
            strokeWidth={1.5}
            strokeDasharray={[4, 4]}
          />
        )}
      </Svg>
      <View style={[styles.content, styles.left]}>{left.content}</View>
      <View style={[styles.content, styles.right]}>{right?.content}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: WIDTH, height: HEIGHT, alignSelf: 'center' },
  // 겹친 부분을 피해 글자를 둔다.
  content: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: GAP - 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  left: { left: 8 },
  right: { right: 8 },
});
