import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { canRemoveYear, recapStatus, removeYear, type Room } from '@/domain';
import { roomStore } from '@/features/room/roomStore';
import { TextButton } from '@/ui/TextButton';

import { AnswerCircles } from './AnswerCircles';
import { MyAnswers } from './MyAnswers';
import { OpenedRecap } from './OpenedRecap';
import { SheetEditor } from './SheetEditor';

type Props = { room: Room; year: number };

/** 한 해 결산. 두 사람의 상태에 맞는 화면을 고른다. */
export function RecapYear({ room, year }: Props) {
  function remove() {
    router.dismissTo('/recap');
    roomStore.update((now) => removeYear(now, 'recaps', year));
  }

  return (
    <>
      <Content room={room} year={year} />
      {canRemoveYear(room, 'recaps', year) && (
        <View style={styles.remove}>
          <TextButton label="이 해 빼기" color="bad" onPress={remove} />
        </View>
      )}
    </>
  );
}

function Content({ room, year }: Props) {
  switch (recapStatus(room, year).kind) {
    case 'choosing':
      return <SheetEditor room={room} year={year} />;
    case 'writing':
    case 'waiting':
      return <AnswerCircles room={room} year={year} />;
    case 'opened':
      return <OpenedRecap room={room} year={year} />;
    case 'partnerLeft':
      return <MyAnswers me={room.me} year={year} />;
  }
}

const styles = StyleSheet.create({ remove: { marginTop: 24 } });
