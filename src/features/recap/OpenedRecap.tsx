import { StyleSheet, View } from 'react-native';

import { questionsOf, recapOf, sideOf, type Room } from '@/domain';
import { personColors, radius } from '@/theme';
import { T } from '@/ui/T';

/** 질문마다 만든 사람, 들어온 사람 순서로 두 답을 보여 준다. */
export function OpenedRecap({ room, year }: { room: Room; year: number }) {
  return (
    <View style={styles.list}>
      {questionsOf(room, year).map(({ id, text }) => (
        <View key={id} style={styles.question}>
          <T variant="question" accessibilityRole="header">
            {text}
          </T>
          {(['host', 'guest'] as const).map((role) => {
            const side = sideOf(room, role);
            return (
              <View key={role} style={[styles.card, { backgroundColor: personColors[role].bg }]}>
                <T variant="label" style={{ color: personColors[role].deep }}>
                  {side?.name}
                </T>
                {/* 열린 직후에는 상대 답을 받는 중일 수 있다. */}
                <T selectable>{recapOf(side, year).answers[id] ?? '답을 받아오고 있어요'}</T>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 32, marginTop: 16 },
  question: { gap: 10 },
  card: { gap: 4, padding: 16, borderRadius: radius.answer },
});
