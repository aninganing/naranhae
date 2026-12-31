import { StyleSheet, View } from 'react-native';

import { partnerLeft, sinceYear } from '@/domain';
import { T } from '@/ui/T';

import { useRoom } from './roomStore';

/** 두 사람 이름과 연결 상태. 연결 전에는 초대 코드를 보여 준다. */
export function RoomInfo() {
  const session = useRoom((state) => state.session);
  if (!session) return null;
  const { code, me, partner } = session;
  const year = sinceYear(session);
  return (
    <View style={styles.info}>
      {!partner && (
        <>
          <T color="soft">상대에게 이 코드를 알려 주세요</T>
          <T variant="display" selectable accessibilityLabel={`초대 코드 ${[...code].join(' ')}`}>
            {code}
          </T>
        </>
      )}
      {partner && (
        <T variant="name">{partnerLeft(session) ? '상대가 나갔어요' : `${me.name}, ${partner.name}`}</T>
      )}
      {year && <T color="soft">{`${year}년에 처음 만났어요`}</T>}
    </View>
  );
}

const styles = StyleSheet.create({ info: { gap: 8, marginTop: 20 } });
