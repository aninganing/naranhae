import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { addableYears, addYear, yearsOf } from '@/domain';
import { redoText } from '@/features/room/redoText';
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
            status={redoText(room, 'recaps', year) ?? recapStatusText(room, year)}
            onPress={() => router.push(`/recap/${year}`)}
          />
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({ cards: { gap: 12 } });
