import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRoom } from '@/features/room/roomStore';
import { currentAccount, type Account } from '@/sync/google';
import { colors, radius } from '@/theme';
import { T } from '@/ui/T';
import { TextButton } from '@/ui/TextButton';

import { canUseGoogle, openGoogle, useAccount } from './account';

/** '우리' 탭의 Google 계정 연결과 연결 상태 */
export function GoogleAccount() {
  const uid = useRoom((state) => state.session?.me.id);
  const step = useAccount((state) => state.step);
  const [account, setAccount] = useState<Account | null>();

  useEffect(() => {
    let ended = false;
    if (canUseGoogle) {
      currentAccount()
        .then((now) => !ended && setAccount(now))
        .catch((error) => console.warn('로그인 상태를 읽지 못함', error));
    }
    return () => {
      ended = true;
    };
  }, [step, uid]);

  if (account === undefined) return null;
  const signedOut = account?.uid !== uid;
  return (
    <View style={styles.card}>
      {signedOut ? (
        <T>로그인 정보가 사라졌어요. 전에 Google 계정을 연결했다면 다시 로그인해 주세요.</T>
      ) : account?.google ? (
        <>
          <T>Google 계정을 연결했어요. 폰을 바꿔도 기록을 불러올 수 있어요.</T>
          <T variant="label" color="soft">
            {account.google}
          </T>
        </>
      ) : (
        <T>연결하지 않으면 폰을 바꾸거나 홈 화면 앱을 지웠을 때 기록을 볼 수 없어요.</T>
      )}
      {step.kind === 'idle' && step.message && (
        <T color="bad" accessibilityRole="alert">
          {step.message}
        </T>
      )}
      {step.kind === 'busy' ? (
        <T color="soft">Google 계정을 확인하고 있어요</T>
      ) : (
        (signedOut || !account?.google) && (
          <TextButton
            label={signedOut ? 'Google 계정으로 다시 로그인' : 'Google 계정 연결'}
            color="ink"
            onPress={() => openGoogle(signedOut ? 'load' : 'link')}
          />
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 4,
    marginTop: 24,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: radius.card,
    backgroundColor: colors.tint,
  },
});
