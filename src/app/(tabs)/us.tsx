import { LeaveRoom } from '@/features/room/LeaveRoom';
import { RoomInfo } from '@/features/room/RoomInfo';
import { Screen } from '@/ui/Screen';
import { T } from '@/ui/T';

export default function Us() {
  return (
    <Screen>
      <T variant="title" accessibilityRole="header">
        우리
      </T>
      <RoomInfo />
      <LeaveRoom />
    </Screen>
  );
}
