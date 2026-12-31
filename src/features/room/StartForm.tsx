import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { limits, parseSinceYear } from '@/domain';
import { CODE_LENGTH, parseCode } from '@/sync/rooms';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { T } from '@/ui/T';
import { TextButton } from '@/ui/TextButton';

import { enterCode, startNew } from './actions';

/** 새로 시작하거나 초대 코드로 들어간다. */
export function StartForm() {
  const [invited, setInvited] = useState(false);
  const [name, setName] = useState('');
  const [year, setYear] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!name.trim()) return setError('이름을 적어 주세요.');
    const sinceYear = parseSinceYear(year, new Date());
    const parsedCode = parseCode(code);
    if (invited && !parsedCode) return setError('초대 코드는 여섯 글자예요. 다시 확인해 주세요.');
    if (!invited && !sinceYear) {
      return setError(`처음 만난 해를 ${limits.firstYear}년부터 올해까지 네 자리로 적어 주세요.`);
    }
    setError(null);
    setBusy(true);
    const failed = await (invited ? enterCode(name, parsedCode!) : startNew(name, sinceYear!));
    setBusy(false);
    setError(failed);
  }

  return (
    <View style={styles.form}>
      <Field
        label="내 이름"
        value={name}
        onChangeText={setName}
        maxLength={limits.name}
        autoComplete="off"
      />
      {invited ? (
        <Field
          key="code"
          label="초대 코드"
          value={code}
          onChangeText={setCode}
          // 붙여 넣을 때 섞인 빈칸은 parseCode가 지운다.
          maxLength={CODE_LENGTH + 4}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
        />
      ) : (
        <Field
          key="year"
          label="처음 만난 해"
          value={year}
          onChangeText={setYear}
          placeholder="2023"
          maxLength={4}
          inputMode="numeric"
          autoComplete="off"
        />
      )}
      {error && (
        <T color="bad" accessibilityRole="alert">
          {error}
        </T>
      )}
      <Button
        label={busy ? '연결하고 있어요' : invited ? '들어가기' : '새로 시작하기'}
        disabled={busy}
        onPress={submit}
      />
      <TextButton
        label={invited ? '새로 시작할래요' : '초대 코드를 받았어요'}
        onPress={() => {
          setInvited(!invited);
          setError(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ form: { gap: 16, marginTop: 28 } });
