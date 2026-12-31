import { useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { limits, recapOf, recapStatus, setAnswer, type Question, type Room } from '@/domain';
import { roomStore } from '@/features/room/roomStore';
import { colors, radius, space, typography, webWrap } from '@/theme';
import { BackHead } from '@/ui/BackHead';
import { Button } from '@/ui/Button';
import { T } from '@/ui/T';
import { useVisibleArea } from '@/ui/useVisibleArea';
import { useHideSplash } from '@/ui/useHideSplash';

type Props = { room: Room; year: number; question: Question; onClose: () => void };

/** '입력'을 눌러야 저장한다. 누르지 않고 나가면 이번에 적은 글은 사라진다. */
export function AnswerEditor({ room, year, question, onClose }: Props) {
  useHideSplash();
  const insets = useSafeAreaInsets();
  const area = useVisibleArea();
  const editable = recapStatus(room, year).kind === 'writing';
  const saved = recapOf(room.me, year).answers[question.id] ?? '';
  const [draft, setDraft] = useState(saved);

  function submit() {
    roomStore.update((now) => setAnswer(now, year, question.id, draft));
    onClose();
  }

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[
        styles.screen,
        area && { flexGrow: 0, flexBasis: 'auto', height: area.height, marginTop: area.top },
        { paddingTop: insets.top + 12 },
      ]}>
      <BackHead label={`${year}년 결산`} onPress={onClose} />
      <T variant="title" accessibilityRole="header">
        {question.text}
      </T>
      <TextInput
        accessibilityLabel={`${question.text} 답`}
        multiline
        editable={editable}
        maxLength={limits.answer}
        placeholder="여기에 적어 주세요"
        placeholderTextColor={colors.hint}
        value={editable ? draft : saved}
        onChangeText={setDraft}
        style={styles.input}
      />
      <View style={{ paddingBottom: area?.keyboard ? 12 : insets.bottom + 12 }}>
        {editable ? (
          <Button label="입력" onPress={submit} />
        ) : (
          <T color="soft">보낸 답이에요. 고치려면 목록에서 ‘조금 더 고칠래요’를 눌러 주세요.</T>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: 12, paddingHorizontal: space.screen, backgroundColor: colors.bg },
  input: {
    ...typography.answerInput,
    ...webWrap,
    flex: 1,
    minHeight: 0,
    padding: 16,
    borderRadius: radius.control,
    color: colors.ink,
    backgroundColor: colors.tint,
    textAlignVertical: 'top',
  },
});
