import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { canRemoveYear, removeYear, type Room, type YearKind } from '@/domain';
import { TextButton } from '@/ui/TextButton';

import { roomStore } from './roomStore';

type Props = { room: Room; kind: YearKind; year: number };

/** 뺄 수 있는 해에만 보인다. */
export function RemoveYear({ room, kind, year }: Props) {
  if (!canRemoveYear(room, kind, year)) return null;
  function remove() {
    router.dismissTo(kind === 'recaps' ? '/recap' : '/goals');
    roomStore.update((now) => removeYear(now, kind, year));
  }
  return (
    <View style={styles.box}>
      <TextButton label="이 해 빼기" color="bad" onPress={remove} />
    </View>
  );
}

const styles = StyleSheet.create({ box: { marginTop: 24 } });
