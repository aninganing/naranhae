import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useRoom } from '@/features/room/roomStore';
import type { Session } from '@/sync/schema';
import { colors, radius } from '@/theme';
import { T } from '@/ui/T';
import { TextButton } from '@/ui/TextButton';

import { chooseRecord, closeChoice } from './account';
import { recordText } from './recordText';

type Props = { rooms: Session[]; error?: string };

/** Google 계정에서 찾은 기록을 고른다. 이 폰에 쓰던 방이 있으면 한 번 더 확인한다. */
export function RecordChoice({ rooms, error }: Props) {
  const hasRoom = useRoom((state) => state.session !== null);
  const [picked, setPicked] = useState<Session | null>(null);

  return (
    <View style={styles.box}>
      <T variant="title" accessibilityRole="header">
        {hasRoom ? '이미 쓰던 기록이 있는 계정이에요' : '어느 기록을 열까요?'}
      </T>
      {hasRoom && (
        <T color="soft">
          이 Google 계정에는 다른 기록이 있어서 지금 방을 연결하지 않았어요. 지금 방은 그대로예요.
        </T>
      )}
      {error && (
        <T color="bad" accessibilityRole="alert">
          {error}
        </T>
      )}
      {picked ? (
        <View style={styles.box}>
          <T>{recordText(picked)}</T>
          <T>
            이 기록을 열면 지금 방은 다시 열 수 없어요. 지금 방에서 아직 완료하지 않은 답과 목표도
            사라져요.
          </T>
          <TextButton
            label="지금 방을 두고 열기"
            color="bad"
            onPress={() => chooseRecord(picked)}
          />
          <TextButton label="그대로 있기" onPress={() => setPicked(null)} />
        </View>
      ) : (
        <>
          {rooms.map((room) => (
            <Pressable
              key={room.code}
              accessibilityRole="button"
              accessibilityLabel={`${recordText(room)}, 열기`}
              onPress={() => (hasRoom ? setPicked(room) : chooseRecord(room))}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
              <T>{recordText(room)}</T>
            </Pressable>
          ))}
          <TextButton label={hasRoom ? '지금 방 계속 쓰기' : '새로 시작할래요'} onPress={closeChoice} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 12 },
  card: {
    minHeight: 64,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: radius.card,
    backgroundColor: colors.tint,
  },
  pressed: { opacity: 0.65 },
});
