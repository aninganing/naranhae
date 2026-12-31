import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { colors } from '@/theme';

import { T } from './T';

type Props = { size: 66 | 108; percent: number; color: string; label: string };

/** 달성률 고리 */
export function Ring({ size, percent, color, label }: Props) {
  const stroke = size === 108 ? 12 : 8;
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  const shape = { cx: size / 2, cy: size / 2, r: radius, strokeWidth: stroke, fill: 'none' };
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${label} 달성률 ${percent}%`}
      style={[styles.box, { width: size, height: size }]}>
      <Svg width={size} height={size} style={styles.ring}>
        <Circle {...shape} stroke={colors.line} />
        {/* 끝이 둥글면 0%에도 점이 찍히므로 그리지 않는다. */}
        {percent > 0 && (
          <Circle
            {...shape}
            stroke={color}
            strokeLinecap={percent < 100 ? 'round' : 'butt'}
            strokeDasharray={percent < 100 ? [(length * percent) / 100, length] : undefined}
          />
        )}
      </Svg>
      <T variant={size === 108 ? 'year' : 'label'}>{`${percent}%`}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  // 12시에서 시작하게 돌린다.
  ring: { ...StyleSheet.absoluteFill, transform: [{ rotate: '-90deg' }] },
});
