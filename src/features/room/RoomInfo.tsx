import { StyleSheet, View } from 'react-native';

import { openedCount, partnerLeft, type Side } from '@/domain';
import { colors, personColors, radius } from '@/theme';
import { T } from '@/ui/T';
import { TwoCircles } from '@/ui/TwoCircles';

import { InviteCode } from './InviteCode';
import { Restart } from './Restart';
import { useRoom } from './roomStore';
import { SinceYear } from './SinceYear';

/** 두 사람 이름, 처음 만난 해, 함께 연 햇수. 연결 전에는 초대 코드를 보여 준다. */
export function RoomInfo() {
  const session = useRoom((state) => state.session);
  if (!session) return null;
  const { code, me, partner } = session;
  const left = partnerLeft(session);
  return (
    <View style={styles.info}>
      <TwoCircles left={person(me)} right={partner && !left ? person(partner) : undefined} />
      {left && (
        <>
          <T variant="name" style={styles.center}>
            상대가 나갔어요
          </T>
          <Restart partnerLeft />
        </>
      )}
      {!partner && <InviteCode name={me.name} code={code} />}
      {partner && !left && (
        <View style={styles.counts}>
          <Count label="함께 연 결산" value={openedCount(session, 'recaps')} />
          <Count label="함께 연 목표" value={openedCount(session, 'plans')} />
        </View>
      )}
      <SinceYear room={session} />
    </View>
  );
}

const person = ({ role, name }: Side) => ({
  color: personColors[role].bg,
  content: (
    <T variant="name" style={[styles.center, { color: personColors[role].deep }]}>
      {name}
    </T>
  ),
});

function Count({ label, value }: { label: string; value: number }) {
  return (
    <View accessible accessibilityLabel={`${label} ${value}년`} style={styles.count}>
      <T variant="count">{`${value}년`}</T>
      <T variant="label" color="soft">
        {label}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  info: { gap: 24, marginTop: 20 },
  center: { textAlign: 'center' },
  counts: { flexDirection: 'row', gap: 12 },
  count: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: radius.card,
    backgroundColor: colors.tint,
  },
});
