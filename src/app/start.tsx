import { Redirect } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { canUseGoogle, openGoogle, useAccount } from '@/features/account/account';
import { RecordChoice } from '@/features/account/RecordChoice';
import { StartForm } from '@/features/room/StartForm';
import { useRoom } from '@/features/room/roomStore';
import { SyncNotice } from '@/features/room/SyncNotice';
import { Screen } from '@/ui/Screen';
import { personColors } from '@/theme';
import { T } from '@/ui/T';
import { TextButton } from '@/ui/TextButton';
import { TwoCircles } from '@/ui/TwoCircles';

export default function Start() {
  const session = useRoom((state) => state.session);
  const step = useAccount((state) => state.step);
  // 만든 직후에는 초대 코드가 있는 '우리', 들어온 직후에는 '결산'
  if (session) return <Redirect href={session.partner ? '/recap' : '/us'} />;
  if (step.kind === 'choose') {
    return (
      <Screen key="choose">
        <RecordChoice {...step} />
      </Screen>
    );
  }
  return (
    <>
      <Screen>
        <View style={styles.circles}>
          <TwoCircles
            left={{ color: personColors.host.bg }}
            right={{ color: personColors.guest.bg }}
          />
        </View>
        <T variant="display" accessibilityRole="header">
          나란해
        </T>
        <T color="soft">둘이서 한 해를 결산하고 새 목표를 적어요</T>
        {step.kind === 'busy' ? (
          <T style={styles.finding}>전에 쓰던 기록을 찾고 있어요</T>
        ) : (
          <>
            <StartForm />
            {step.message && (
              <T color="bad" accessibilityRole="alert">
                {step.message}
              </T>
            )}
            {canUseGoogle && (
              <TextButton label="전에 쓰던 기록 불러오기" onPress={() => openGoogle('load')} />
            )}
          </>
        )}
      </Screen>
      <SyncNotice />
    </>
  );
}

const styles = StyleSheet.create({ circles: { marginTop: 12, marginBottom: 20 }, finding: { marginTop: 28 } });
