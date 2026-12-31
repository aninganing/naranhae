import { StyleSheet, View } from 'react-native';

import { partnerLeft } from '@/domain';
import { useAccount } from '@/features/account/account';
import { GoogleAccount } from '@/features/account/GoogleAccount';
import { RecordChoice } from '@/features/account/RecordChoice';
import { LeaveRoom } from '@/features/room/LeaveRoom';
import { Restart } from '@/features/room/Restart';
import { RoomInfo } from '@/features/room/RoomInfo';
import { useRoom } from '@/features/room/roomStore';
import { Screen } from '@/ui/Screen';
import { T } from '@/ui/T';

export default function Us() {
  const session = useRoom((state) => state.session);
  const step = useAccount((state) => state.step);
  if (step.kind === 'choose') {
    return (
      <Screen key="choose">
        <RecordChoice {...step} />
      </Screen>
    );
  }
  return (
    // 새 방으로 바뀌면 초대 코드가 보이게 맨 위부터 보여 준다.
    <Screen key={session?.code}>
      <T variant="title" accessibilityRole="header">
        우리
      </T>
      <RoomInfo />
      <GoogleAccount />
      {session?.partner && !partnerLeft(session) && (
        <View style={styles.restart}>
          <Restart partnerLeft={false} />
        </View>
      )}
      <LeaveRoom />
    </Screen>
  );
}

const styles = StyleSheet.create({ restart: { marginTop: 20 } });
