import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { addableYears, addYear, needsRedo, yearsOf } from '@/domain';
import { roomStore, useRoom } from '@/features/room/roomStore';
import { YearCard } from '@/ui/YearCard';
import { YearsHead } from '@/ui/YearsHead';

import { recapStatusText } from './recapText';

export function RecapYears() {
  const room = useRoom((state) => state.session);
  if (!room) return null;
  return (
    <>
      <YearsHead
        title="결산"
        addable={addableYears(room, 'recaps', new Date())}
        onAdd={(year) => roomStore.update((now) => addYear(now, 'recaps', year, new Date()))}
      />
      <View style={styles.cards}>
        {yearsOf(room, 'recaps').map((year) => (
          <YearCard
            key={year}
            year={year}
            status={
              needsRedo(room, room.redo, 'recaps', year)
                ? '다시 완료해 주세요'
                : recapStatusText(room, year)
            }
            onPress={() => router.push(`/recap/${year}`)}
          />
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({ cards: { gap: 12 } });
