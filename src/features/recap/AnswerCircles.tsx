import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  canSubmitRecap,
  questionsOf,
  recapOf,
  recapStatus,
  reopenRecap,
  submitRecap,
  type Room,
} from '@/domain';
import { RedoNote } from '@/features/room/RedoNote';
import { roomStore } from '@/features/room/roomStore';
import { colors, personColors } from '@/theme';
import { Button } from '@/ui/Button';
import { T } from '@/ui/T';
import { TextButton } from '@/ui/TextButton';

type Props = { room: Room; year: number };

const rowsOf = <Item,>(items: Item[]): Item[][] =>
  items.flatMap((_, index) => (index % 2 === 0 ? [items.slice(index, index + 2)] : []));

/** 질문을 동그라미로 보여 준다. 적은 칸은 내 색, 빈칸은 점선이다. */
export function AnswerCircles({ room, year }: Props) {
  const status = recapStatus(room, year);
  const waiting = status.kind === 'waiting';
  const questions = questionsOf(room, year);
  const { answers } = recapOf(room.me, year);
  const partnerDone = status.kind === 'writing' && status.partnerDone;

  return (
    <View style={styles.box}>
      <RedoNote kind="recaps" year={year}>
        새 방으로 옮긴 결산이에요. 적은 답을 살펴보고 다시 보내 주세요.
      </RedoNote>
      <View>
        <T color="soft">
          {status.kind === 'writing'
            ? `${status.answered} / ${status.total}`
            : '다 적었어요. 상대를 기다려요'}
        </T>
        {partnerDone && <T color="soft">{`${room.partner?.name}님은 다 적었어요`}</T>}
      </View>

      <View style={styles.circles}>
        {rowsOf(questions).map((row) => (
          <View key={row[0].id} style={styles.row}>
            {row.map(({ id, text }, column) => {
              const answer = answers[id]?.trim();
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityLabel={`${text}, ${answer || '아직 안 적음'}`}
                  onPress={() => router.push(`/recap/${year}/${id}`)}
                  style={({ pressed }) => [
                    styles.circle,
                    column === 1 && styles.lowered,
                    answer ? { backgroundColor: personColors[room.me.role].bg } : styles.blank,
                    pressed && styles.pressed,
                  ]}>
                  <T
                    variant="circleQuestion"
                    numberOfLines={answer ? 2 : 3}
                    style={styles.center}>
                    {text}
                  </T>
                  {answer && (
                    <T variant="circleAnswer" numberOfLines={3} style={styles.center}>
                      {answer}
                    </T>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
        {/* 반 칸 내린 마지막 동그라미가 아래 버튼을 덮지 않게 자리를 둔다. */}
        {questions.length % 2 === 0 && <View style={styles.tail} />}
      </View>

      {waiting ? (
        <TextButton
          label="조금 더 고칠래요"
          onPress={() => roomStore.update((now) => reopenRecap(now, year))}
        />
      ) : (
        <Button
          label="다 적었어요, 보내기"
          disabled={!canSubmitRecap(room, year)}
          onPress={() => roomStore.update((now) => submitRecap(now, year))}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 20, marginTop: 4 },
  circles: { gap: 10 },
  // 두 개씩 직접 묶는다. flexWrap과 aspectRatio를 함께 쓰면 웹은 괜찮지만 네이티브에서는 원이 납작해진다.
  // box-none: 아랫줄이 윗줄에서 반 칸 내려온 원을 덮어 누르지 못하게 하는 것을 막는다.
  row: { flexDirection: 'row', justifyContent: 'space-between', pointerEvents: 'box-none' },
  // 글이 길어도 원이 늘어나지 않게 minHeight를 0으로 두고 넘치는 글을 자른다.
  circle: {
    width: '48.5%',
    aspectRatio: 1,
    minHeight: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: '6%',
    borderRadius: 999,
    overflow: 'hidden',
  },
  lowered: { transform: [{ translateY: '50%' }] },
  blank: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.dash },
  pressed: { opacity: 0.65 },
  center: { textAlign: 'center' },
  tail: { width: '100%', aspectRatio: 4, pointerEvents: 'none' },
});
