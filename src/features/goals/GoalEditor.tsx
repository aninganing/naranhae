import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  addGoal,
  changeGoal,
  completePlan,
  limits,
  planOf,
  removeGoal,
  saveGoalEdits,
  type Goal,
  type Room,
  type Side,
} from '@/domain';
import { roomStore } from '@/features/room/roomStore';
import { randomCode } from '@/sync/rooms';
import { colors, size } from '@/theme';
import { Button } from '@/ui/Button';
import { Field } from '@/ui/Field';
import { T } from '@/ui/T';
import { TextButton } from '@/ui/TextButton';

type Props = { room: Room; year: number };

const update = (act: (room: Room) => Side) => roomStore.update(act);

/** 완료하기 전이나 '목표 고치기'를 누른 동안 내 목표를 적는다. */
export function GoalEditor({ room, year }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const { goals, draft, done } = planOf(room.me, year);
  const shown = draft ?? goals;
  return (
    <View style={styles.box}>
      {shown.length > 0 && (
        <View>
          {shown.map((goal) =>
            goal.id === editing ? (
              <EditGoal key={goal.id} year={year} goal={goal} onClose={() => setEditing(null)} />
            ) : (
              <View key={goal.id} style={styles.row}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${goal.text} 고치기`}
                  onPress={() => setEditing(goal.id)}
                  style={({ pressed }) => [styles.goal, pressed && styles.pressed]}>
                  <T>{goal.text}</T>
                </Pressable>
                <TextButton
                  label="빼기"
                  align="center"
                  accessibilityLabel={`${goal.text} 빼기`}
                  onPress={() => update((now) => removeGoal(now, year, goal.id))}
                />
              </View>
            ),
          )}
        </View>
      )}

      {shown.length < limits.goals ? (
        <AddGoal year={year} />
      ) : (
        <T color="soft">{`목표는 ${limits.goals}개까지 적을 수 있어요.`}</T>
      )}

      <View style={styles.finish}>
        {shown.length === 0 && <T color="soft">목표를 하나 이상 적으면 완료할 수 있어요.</T>}
        {/* 고치던 글을 저장하지 않은 채 완료하지 않게 막는다. */}
        <Button
          label={done ? '다 고쳤어요' : '목표 다 적었어요'}
          disabled={shown.length === 0 || shown.some((goal) => goal.id === editing)}
          onPress={() => update((now) => (done ? saveGoalEdits : completePlan)(now, year))}
        />
      </View>
    </View>
  );
}

function AddGoal({ year }: { year: number }) {
  const [text, setText] = useState('');
  function add() {
    if (!text.trim()) return;
    update((now) => addGoal(now, year, { id: randomCode(10), text }));
    setText('');
  }
  return (
    <GoalField label="목표 추가" action="추가" value={text} onChange={setText} onSubmit={add} />
  );
}

function EditGoal({ year, goal, onClose }: { year: number; goal: Goal; onClose: () => void }) {
  const [text, setText] = useState(goal.text);
  function save() {
    if (!text.trim()) return;
    update((now) => changeGoal(now, year, goal.id, text.trim()));
    onClose();
  }
  return (
    <View style={styles.edit}>
      <GoalField label="목표 고치기" action="저장" value={text} onChange={setText} onSubmit={save} />
      <TextButton label="고치지 않기" onPress={onClose} />
    </View>
  );
}

type FieldProps = {
  label: string;
  action: string;
  value: string;
  onChange: (text: string) => void;
  onSubmit: () => void;
};

function GoalField({ label, action, value, onChange, onSubmit }: FieldProps) {
  return (
    <View style={styles.field}>
      <View style={styles.input}>
        <Field
          label={label}
          placeholder="이루고 싶은 일"
          value={value}
          onChangeText={onChange}
          onSubmitEditing={onSubmit}
          maxLength={limits.goal}
          returnKeyType="done"
        />
      </View>
      <Button label={action} disabled={!value.trim()} onPress={onSubmit} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 20 },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  goal: { flex: 1, minWidth: 0, minHeight: size.touch, justifyContent: 'center', paddingVertical: 8 },
  pressed: { opacity: 0.65 },
  edit: { paddingTop: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  field: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  input: { flex: 1, minWidth: 0 },
  finish: { gap: 10 },
});
