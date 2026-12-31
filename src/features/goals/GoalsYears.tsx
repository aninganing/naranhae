import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import {
  addableYears,
  addYear,
  needsRedo,
  percent,
  planOf,
  planStatus,
  yearsOf,
  type Room,
  type Side,
} from '@/domain';
import { roomStore, useRoom } from '@/features/room/roomStore';
import { personColors } from '@/theme';
import { Ring } from '@/ui/Ring';
import { T } from '@/ui/T';
import { YearCard } from '@/ui/YearCard';
import { YearsHead } from '@/ui/YearsHead';

function statusText(room: Room, year: number): string {
  switch (planStatus(room, year).kind) {
    case 'writing':
      return '적는 중';
    case 'waiting':
      return '상대를 기다려요';
    case 'opened':
      return `${room.me.name}, ${room.partner?.name} 함께 열었어요`;
    case 'partnerLeft':
      return '상대가 나갔어요';
  }
}

export function GoalsYears() {
  const room = useRoom((state) => state.session);
  if (!room) return null;
  return (
    <>
      <YearsHead
        title="목표"
        addable={addableYears(room, 'plans', new Date())}
        onAdd={(year) => roomStore.update((now) => addYear(now, 'plans', year, new Date()))}
      />
      <View style={styles.cards}>
        {yearsOf(room, 'plans').map((year) => (
          <YearCard
            key={year}
            year={year}
            status={
              needsRedo(room, room.redo, 'plans', year)
                ? '다시 완료해 주세요'
                : statusText(room, year)
            }
            onPress={() => router.push(`/goals/${year}`)}>
            {planStatus(room, year).kind === 'opened' && room.partner && (
              <View style={styles.rings}>
                <SmallRing side={room.me} year={year} />
                <SmallRing side={room.partner} year={year} />
              </View>
            )}
          </YearCard>
        ))}
      </View>
    </>
  );
}

function SmallRing({ side, year }: { side: Side; year: number }) {
  return (
    <View style={styles.ring}>
      <Ring
        size={66}
        percent={percent(planOf(side, year).goals)}
        color={personColors[side.role].mid}
        label={side.name}
      />
      <T variant="label" style={[styles.name, { color: personColors[side.role].deep }]}>
        {side.name}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  cards: { gap: 12 },
  rings: { flexDirection: 'row', gap: 12 },
  ring: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { flex: 1, minWidth: 0 },
});
