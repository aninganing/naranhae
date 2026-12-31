import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { limits, parseSinceYear, partnerLeft, setSinceYear, sinceYear, type Room } from '@/domain';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { T } from '@/ui/T';
import { TextButton } from '@/ui/TextButton';

import { roomStore } from './roomStore';

/** 처음 만난 해. 둘 다 고칠 수 있다. */
export function SinceYear({ room }: { room: Room }) {
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const year = sinceYear(room);

  function save() {
    const now = new Date();
    const next = parseSinceYear(text ?? '', now);
    if (next === null) return setError(true);
    roomStore.update((current) => setSinceYear(current, next, now));
    close();
  }
  function close() {
    setText(null);
    setError(false);
  }

  if (text === null) {
    return (
      <View style={styles.row}>
        <T style={styles.grow}>{year ? `${year}년에 처음 만났어요` : '처음 만난 해를 적어 주세요'}</T>
        {!partnerLeft(room) && (
          <TextButton
            label="고치기"
            accessibilityLabel="처음 만난 해 고치기"
            onPress={() => setText(year ? String(year) : '')}
          />
        )}
      </View>
    );
  }
  return (
    <View>
      <View style={styles.field}>
        <View style={styles.grow}>
          <Field
            label="처음 만난 해"
            value={text}
            onChangeText={setText}
            onSubmitEditing={save}
            maxLength={4}
            inputMode="numeric"
            autoComplete="off"
          />
        </View>
        <Button label="저장" onPress={save} />
      </View>
      {error && (
        <T color="bad" accessibilityRole="alert">
          {`${limits.firstYear}년부터 올해까지 네 자리로 적어 주세요.`}
        </T>
      )}
      <TextButton label="고치지 않기" onPress={close} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  field: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  grow: { flex: 1, minWidth: 0 },
});
