import { StyleSheet, View } from 'react-native';

import { remainingAnswers, type Side } from '@/domain';
import { personColors, radius } from '@/theme';
import { T } from '@/ui/T';

/** 상대가 나간 뒤에는 내가 쓴 답만 읽을 수 있다. */
export function MyAnswers({ me, year }: { me: Side; year: number }) {
  const answers = remainingAnswers(me, year);
  return (
    <View style={styles.list}>
      <T color="soft">
        {answers.length > 0
          ? '상대가 나갔어요. 내가 쓴 답은 계속 읽을 수 있어요.'
          : '상대가 나갔어요. 이 해에 쓴 답은 없어요.'}
      </T>
      {answers.map(({ id, question, answer }) => (
        <View key={id} style={styles.question}>
          <T variant="question" accessibilityRole="header">
            {question ?? '상대가 추가한 질문'}
          </T>
          <View style={[styles.card, { backgroundColor: personColors[me.role].bg }]}>
            <T selectable>{answer}</T>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 28, marginTop: 4 },
  question: { gap: 10 },
  card: { padding: 16, borderRadius: radius.answer },
});
