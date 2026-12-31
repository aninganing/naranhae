import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  addQuestion,
  confirmSheet,
  limits,
  questionsOf,
  recapOf,
  removedQuestions,
  removeQuestion,
  restoreQuestion,
  sheetState,
  sideOf,
  type Question,
  type Room,
  type Side,
} from '@/domain';
import { RedoNote } from '@/features/room/RedoNote';
import { roomStore } from '@/features/room/roomStore';
import { randomCode } from '@/sync/rooms';
import { colors, personColors } from '@/theme';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { T } from '@/ui/T';
import { TextButton } from '@/ui/TextButton';

type Props = { room: Room; year: number };

const update = (act: (room: Room) => Side) => roomStore.update(act);

/** 둘이 함께 이 해의 질문을 고른다. */
export function SheetEditor({ room, year }: Props) {
  const questions = questionsOf(room, year);
  const removed = removedQuestions(room, year);
  return (
    <View style={styles.box}>
      <RedoNote kind="recaps" year={year}>
        새 방으로 옮긴 결산이에요. 적은 답은 그대로 있어요. 질문지를 다시 확인해 주세요.
      </RedoNote>
      <T color="soft">둘 다 확인하면 질문지가 정해지고, 그 뒤에는 바꿀 수 없어요.</T>

      <View>
        {questions.map((question) => (
          <View key={question.id} style={styles.row}>
            <View style={styles.question}>
              <T>{question.text}</T>
              <AddedBy room={room} question={question} />
            </View>
            {(question.by === 'base' || question.by === room.me.role) && (
              <TextButton
                label="빼기"
                align="center"
                accessibilityLabel={`${question.text} 빼기`}
                onPress={() => update((now) => removeQuestion(now, year, question.id, Date.now()))}
              />
            )}
          </View>
        ))}
      </View>

      <AddQuestion room={room} year={year} />

      {removed.length > 0 && (
        <View>
          <T variant="label" color="soft">
            뺀 질문
          </T>
          {removed.map(({ id, text }) => (
            <View key={id} style={styles.row}>
              <T color="soft" style={styles.question}>
                {text}
              </T>
              <TextButton
                label="다시 넣기"
                align="center"
                accessibilityLabel={`${text} 다시 넣기`}
                onPress={() => update((now) => restoreQuestion(now, year, id, Date.now()))}
              />
            </View>
          ))}
        </View>
      )}

      <Confirm room={room} year={year} empty={questions.length === 0} />
    </View>
  );
}

function AddedBy({ room, question }: { room: Room; question: Question }) {
  if (question.by === 'base') return null;
  return (
    <T variant="label" style={{ color: personColors[question.by].deep }}>
      {`${sideOf(room, question.by)?.name}님이 추가`}
    </T>
  );
}

function AddQuestion({ room, year }: Props) {
  const [text, setText] = useState('');
  const full = recapOf(room.me, year).extras.length >= limits.extras;
  if (full) {
    return <T color="soft">{`질문은 한 사람이 ${limits.extras}개까지 추가할 수 있어요.`}</T>;
  }

  function add() {
    if (!text.trim()) return;
    update((now) => addQuestion(now, year, { id: randomCode(10), text }));
    setText('');
  }

  return (
    <View style={styles.add}>
      <View style={styles.input}>
        <Field
          label="질문 추가"
          placeholder="둘이 함께 답할 질문"
          value={text}
          onChangeText={setText}
          onSubmitEditing={add}
          maxLength={limits.question}
          returnKeyType="done"
        />
      </View>
      <Button label="추가" disabled={!text.trim()} onPress={add} />
    </View>
  );
}

function Confirm({ room, year, empty }: Props & { empty: boolean }) {
  const { mine, theirs, changed } = sheetState(room, year);
  const partner = room.partner?.name;
  return (
    <View style={styles.confirm}>
      <T color="soft">
        {partner
          ? theirs
            ? `${partner}님은 이 질문지로 확인했어요`
            : `${partner}님은 아직 확인하지 않았어요`
          : '상대가 들어와서 확인하면 답을 쓸 수 있어요'}
      </T>
      {empty && <T color="bad">질문이 하나도 없어요. 질문을 하나 이상 적어 주세요.</T>}
      {changed && !empty && <T color="bad">질문이 바뀌었어요. 다시 확인해 주세요.</T>}
      <Button
        label={mine ? '확인했어요' : '이 질문지로 할게요'}
        disabled={mine || empty}
        onPress={() => update((now) => confirmSheet(now, year))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 24, marginTop: 4 },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  question: { flex: 1, minWidth: 0 },
  add: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  input: { flex: 1, minWidth: 0 },
  confirm: { gap: 10 },
});
