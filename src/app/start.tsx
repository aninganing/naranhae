import { Redirect } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { StartForm } from '@/features/room/StartForm';
import { useRoom } from '@/features/room/roomStore';
import { SyncNotice } from '@/features/room/SyncNotice';
import { Screen } from '@/ui/Screen';
import { personColors } from '@/theme';
import { T } from '@/ui/T';
import { TwoCircles } from '@/ui/TwoCircles';

export default function Start() {
  const session = useRoom((state) => state.session);
  // 만든 직후에는 초대 코드가 있는 '우리', 들어온 직후에는 '결산'
  if (session) return <Redirect href={session.partner ? '/recap' : '/us'} />;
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
        <StartForm />
      </Screen>
      <SyncNotice />
    </>
  );
}

const styles = StyleSheet.create({ circles: { marginTop: 12, marginBottom: 20 } });
