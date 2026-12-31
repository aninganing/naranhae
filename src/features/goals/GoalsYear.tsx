import { StyleSheet, View } from 'react-native';

import { planOf, planStatus, startGoalEdits, toggleGoal, type Room } from '@/domain';
import { RedoNote } from '@/features/room/RedoNote';
import { RemoveYear } from '@/features/room/RemoveYear';
import { roomStore } from '@/features/room/roomStore';
import { T } from '@/ui/T';
import { TextButton } from '@/ui/TextButton';

import { GoalCard } from './GoalCard';
import { GoalEditor } from './GoalEditor';

type Props = { room: Room; year: number };

/** 한 해 목표. 내 것이 위, 상대 것이 아래다. */
export function GoalsYear({ room, year }: Props) {
  const { me, partner } = room;
  const status = planStatus(room, year);
  const mine = planOf(me, year);
  const opened = status.kind === 'opened';

  if (status.kind === 'partnerLeft') {
    return (
      <View style={styles.box}>
        <T color="soft">
          {mine.goals.length > 0
            ? '상대가 나갔어요. 내가 적은 목표는 계속 읽을 수 있어요.'
            : '상대가 나갔어요. 이 해에 적은 목표는 없어요.'}
        </T>
        {mine.goals.length > 0 && <GoalCard side={me} year={year} />}
      </View>
    );
  }

  const editing = !mine.done || mine.draft !== undefined;
  return (
    <View style={[styles.box, opened && styles.opened]}>
      <RedoNote kind="plans" year={year}>
        새 방으로 옮긴 목표예요. 살펴보고 ‘목표 다 적었어요’를 다시 눌러 주세요. 체크도 남아 있어요.
      </RedoNote>
      {status.kind === 'writing' && (
        <T color="soft">
          {status.partnerDone
            ? `${partner?.name}님은 다 적었어요`
            : '둘 다 적으면 서로의 목표가 열려요'}
        </T>
      )}
      {status.kind === 'waiting' && <T color="soft">다 적었어요. 상대를 기다려요</T>}

      {editing ? (
        <GoalEditor room={room} year={year} />
      ) : (
        <GoalCard
          side={me}
          year={year}
          onToggle={
            opened ? (id) => roomStore.update((now) => toggleGoal(now, year, id)) : undefined
          }>
          <TextButton
            label="목표 고치기"
            onPress={() => roomStore.update((now) => startGoalEdits(now, year))}
          />
        </GoalCard>
      )}
      {opened && partner && <GoalCard side={partner} year={year} />}
      <RemoveYear room={room} kind="plans" year={year} />
    </View>
  );
}

const styles = StyleSheet.create({ box: { gap: 16, marginTop: 4 }, opened: { marginTop: 16 } });
