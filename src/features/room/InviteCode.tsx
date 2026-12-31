import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/ui/Button';
import { T } from '@/ui/T';
import { TextButton } from '@/ui/TextButton';

import { copy, inviteMessage, sendInvite } from './invite';

/** 상대가 들어오기 전에 보이는 초대 코드 */
export function InviteCode({ name, code }: { name: string; code: string }) {
  const [result, setResult] = useState<string | null>(null);
  const failed = '복사하지 못했어요. 코드를 길게 눌러 복사해 주세요.';

  async function send() {
    const sent = await sendInvite(inviteMessage(name, code));
    if (sent === 'shared') setResult(null);
    else setResult(sent === 'copied' ? '초대 글을 복사했어요. 상대에게 붙여 넣어 주세요.' : failed);
  }

  return (
    <View style={styles.box}>
      <View style={styles.code}>
        <T color="soft">상대에게 이 코드를 알려 주세요</T>
        <T variant="display" selectable accessibilityLabel={`초대 코드 ${[...code].join(' ')}`}>
          {code}
        </T>
      </View>
      <Button label="초대 보내기" onPress={send} />
      <View style={styles.code}>
        <TextButton
          label="코드 복사"
          align="center"
          onPress={async () => setResult((await copy(code)) ? '코드를 복사했어요.' : failed)}
        />
        {result && <T accessibilityRole="alert">{result}</T>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 12 },
  code: { alignItems: 'center' },
});
