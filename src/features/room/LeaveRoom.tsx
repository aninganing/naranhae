import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { T } from '@/ui/T';
import { TextButton } from '@/ui/TextButton';

import { leave } from './actions';

/** 웹에서는 RN의 Alert이 뜨지 않으므로 화면 안에서 한 번 더 확인한다. */
export function LeaveRoom() {
  const [step, setStep] = useState<'closed' | 'asking' | 'leaving'>('closed');
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setStep('leaving');
    setError(null);
    const failed = await leave();
    if (!failed) return; // 나가면 시작 화면으로 바뀐다
    setError(failed);
    setStep('asking');
  }

  if (step === 'closed') {
    return (
      <View style={styles.box}>
        <TextButton label="이 방 나가기" onPress={() => setStep('asking')} />
      </View>
    );
  }
  return (
    <View style={styles.box}>
      <T>내가 적은 결산과 목표가 이 폰과 서버, 상대 폰에서 모두 지워지고 되돌릴 수 없어요.</T>
      {error && (
        <T color="bad" accessibilityRole="alert">
          {error}
        </T>
      )}
      {step === 'leaving' ? (
        <T color="soft">나가고 있어요</T>
      ) : (
        <View style={styles.row}>
          <TextButton label="모두 지우고 나가기" color="bad" onPress={confirm} />
          <TextButton label="그대로 있기" onPress={() => setStep('closed')} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 40, gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 },
});
