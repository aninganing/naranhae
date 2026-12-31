import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { cheer, percent, planOf, type Goal, type Side } from '@/domain';
import { colors, personColors, radius, size } from '@/theme';
import { Ring } from '@/ui/Ring';
import { T } from '@/ui/T';

type Props = PropsWithChildren<{
  side: Side;
  year: number;
  /** 있으면 체크할 수 있다. 내 목표에만 넣는다 */
  onToggle?: (id: string) => void;
}>;

/** 한 사람의 달성률과 목표 */
export function GoalCard({ side, year, onToggle, children }: Props) {
  const { goals } = planOf(side, year);
  const { mid, deep } = personColors[side.role];
  const rate = percent(goals);
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Ring size={108} percent={rate} color={mid} label={side.name} />
        <View style={styles.summary}>
          <T variant="name" accessibilityRole="header" style={{ color: deep }}>
            {side.name}
          </T>
          {goals.length > 0 ? (
            <>
              <T>{cheer(rate)}</T>
              <T variant="label" color="soft">
                {`${goals.length}개 중 ${goals.filter((goal) => goal.done).length}개 했어요`}
              </T>
            </>
          ) : (
            // 열린 직후에는 상대 목표를 받는 중일 수 있다.
            <T color="soft">목표를 받아오고 있어요</T>
          )}
        </View>
      </View>
      <View>
        {goals.map((goal) => (
          <GoalRow key={goal.id} goal={goal} color={mid} onToggle={onToggle} />
        ))}
      </View>
      {children}
    </View>
  );
}

type RowProps = { goal: Goal; color: string; onToggle?: (id: string) => void };

function GoalRow({ goal, color, onToggle }: RowProps) {
  const mark = (
    <>
      <View style={[styles.mark, goal.done && { backgroundColor: color, borderColor: color }]}>
        {goal.done && <View style={styles.tick} />}
      </View>
      <T style={styles.text}>{goal.text}</T>
    </>
  );
  if (!onToggle) {
    return (
      <View
        accessible
        accessibilityLabel={`${goal.text}, ${goal.done ? '했어요' : '아직이에요'}`}
        style={styles.row}>
        {mark}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: goal.done }}
      aria-checked={goal.done}
      accessibilityLabel={goal.text}
      onPress={() => onToggle(goal.id)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {mark}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { gap: 14, padding: 20, borderRadius: radius.card, backgroundColor: colors.tint },
  head: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  summary: { flex: 1, minWidth: 0, gap: 4 },
  row: {
    minHeight: size.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  pressed: { opacity: 0.65 },
  mark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.check,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 오른쪽과 아래 테두리만 그린 네모를 돌려 체크 표시로 쓴다.
  tick: {
    width: 6,
    height: 11,
    marginTop: -3,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.bg,
    transform: [{ rotate: '45deg' }],
  },
  text: { flex: 1, minWidth: 0 },
});
