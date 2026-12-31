import { StyleSheet, View } from 'react-native';

import { colors, space } from '@/theme';
import { T } from '@/ui/T';
import { TextButton } from '@/ui/TextButton';

import type { Notice } from './createRoomStore';
import { roomStore, useRoom } from './roomStore';

const messages: Record<Notice, string> = {
  rejected: '방금 바꾼 내용을 저장하지 못해서 서버의 기록으로 되돌렸어요.',
  opened: '그 사이 상대도 다 적어서 결산이 열렸어요. 이제 답을 고칠 수 없어요.',
  adopted: '다른 기기에서 고친 기록이 있어 그 기록으로 맞췄어요. 완료하지 않은 글은 남겨 뒀어요.',
  left: '다른 기기에서 이 방을 나갔어요.',
  moved: 
    '내 글을 새 방으로 옮겼어요. 전에 확인한 질문지와 완료한 결산, 목표는 다시 확인하고 완료해 주세요.',
  notSaved: '폰에 저장하지 못했어요. 저장 공간을 확인해 주세요.',
  signedOut: '로그인 정보가 사라져서 상대와 주고받을 수 없어요. 적은 글은 이 폰에 남아 있어요.',
};

/** 보내지 못한 내용이 있거나 알릴 일이 있을 때만 보인다. */
export function SyncNotice() {
  const notice = useRoom((state) => state.notice);
  const stuck = useRoom((state) => state.sync === 'stuck');
  if (!notice && !stuck) return null;
  return (
    <View style={styles.box} accessibilityRole="alert">
      <T style={styles.text}>
        {notice
          ? messages[notice]
          : '아직 보내지 못한 내용이 있어요. 인터넷이 연결되면 다시 보낼게요.'}
      </T>
      {notice && (
        <TextButton label="확인" onPress={() => roomStore.store.setState({ notice: null })} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: space.screen,
    paddingVertical: 10,
    backgroundColor: colors.tint,
  },
  text: { flex: 1, minWidth: 0 },
});
