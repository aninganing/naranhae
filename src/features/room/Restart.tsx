import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/ui/Button';
import { T } from '@/ui/T';
import { TextButton } from '@/ui/TextButton';

import { restart } from './actions';

/** 내 글을 갖고 새 방을 만든다. 사라지는 것을 알리고 한 번 더 확인한다. */
export function Restart({ partnerLeft }: { partnerLeft: boolean }) {
  const [step, setStep] = useState<'closed' | 'asking' | 'moving'>('closed');
  const [error, setError] = useState<string | null>(null);
  const ask = () => setStep('asking');

  async function confirm() {
    setStep('moving');
    setError(null);
    const failed = await restart();
    if (!failed) return; // 새 방의 초대 코드 화면으로 바뀐다
    setError(failed);
    setStep('asking');
  }

  if (step === 'closed') {
    return partnerLeft ? (
      <Button label="새 코드로 다시 시작하기" onPress={ask} />
    ) : (
      <TextButton label="상대가 다시 들어올 수 없나요?" onPress={ask} />
    );
  }
  return (
    <View style={styles.box}>
      {!partnerLeft && (
        <T>상대가 폰을 바꿔서 이 방에 들어올 수 없으면, 새 코드로 다시 시작할 수 있어요.</T>
      )}
      <T>내 글을 가지고 새 방을 만들어요. 상대는 새 초대 코드로 들어오면 돼요.</T>
      <T>
        상대의 글, 상대가 추가한 질문과 거기에 쓴 내 답은 사라져요. 열렸던 결산과 목표도 다시 잠겨서
        둘 다 다시 완료해야 열려요.
      </T>
      {!partnerLeft && (
        <T>지금 방에서는 내가 나가요. 상대에게는 ‘상대가 나갔어요’라고 보이고 내 글이 지워져요.</T>
      )}
      <T>되돌릴 수 없어요.</T>
      {error && (
        <T color="bad" accessibilityRole="alert">
          {error}
        </T>
      )}
      {step === 'moving' ? (
        <T color="soft">새 방을 만들고 있어요</T>
      ) : (
        <View style={styles.row}>
          <TextButton label="옮기고 다시 시작하기" color="bad" onPress={confirm} />
          <TextButton label="그대로 있기" onPress={() => setStep('closed')} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 },
});
