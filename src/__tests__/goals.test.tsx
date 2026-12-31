import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import { addGoal, completePlan, openedCount, planOf, toggleGoal, type Room } from '@/domain';
import { asMe, asPartner, makeRoom, partnerLeaves } from '@/domain/__tests__/helpers';
import { roomStore } from '@/features/room/roomStore';

import { makeSession, saveSession } from './session';

const Y = 2027;
const withGoal = (id: string, text: string) => (room: Room) =>
  asMe(
    asMe(room, (r) => addGoal(r, Y, { id, text })),
    (r) => completePlan(r, Y),
  );
const mineDone = withGoal('g1', '한라산 가기');
const theirsDone = (room: Room) =>
  asPartner(
    asPartner(room, (r) => addGoal(r, Y, { id: 'g2', text: '책 열 권' })),
    (r) => completePlan(r, Y),
  );

beforeEach(async () => {
  await AsyncStorage.clear();
  roomStore.store.setState({ ready: false, session: null, notice: null, sync: 'synced' });
});

async function open(room: Room, initialUrl = `/goals/${Y}`) {
  await saveSession(makeSession(room));
  await renderRouter('./src/app', { initialUrl });
  await screen.findAllByRole('header');
}
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = async (name: string | RegExp) => fireEvent.press(button(name));
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const myPlan = () => planOf(roomStore.vault.get()!.me, Y);

it('목표를 추가하고 고치고 뺀다. 저장을 눌러야 바뀐다', async () => {
  await open(makeRoom());
  expect(button('목표 다 적었어요')).toBeDisabled();
  await type('목표 추가', '한라산 가기');
  await press('추가');
  await press('한라산 가기 고치기');
  await type('목표 고치기', '지리산 가기');
  expect(myPlan().goals[0]!.text).toBe('한라산 가기');
  expect(button('목표 다 적었어요')).toBeDisabled();
  await press('저장');
  expect(myPlan().goals[0]!.text).toBe('지리산 가기');
  await press('지리산 가기 빼기');
  expect(myPlan().goals).toHaveLength(0);
});

it('나만 완료하면 기다리고 체크할 수 없다', async () => {
  await open(mineDone(makeRoom()));
  expect(screen.getByText(/상대를 기다려요/)).toBeOnTheScreen();
  expect(screen.queryByRole('checkbox')).toBeNull();
});

it('상대만 완료하면 알리지만 상대 목표는 보여 주지 않는다', async () => {
  await open(theirsDone(makeRoom()));
  expect(screen.getByText('민준님은 다 적었어요')).toBeOnTheScreen();
  expect(screen.queryByText('책 열 권')).toBeNull();
});

it('열리면 내 목표만 체크할 수 있고 달성률이 바뀐다', async () => {
  await open(theirsDone(mineDone(makeRoom())));
  expect(screen.getByText('책 열 권')).toBeOnTheScreen();
  expect(screen.getAllByRole('checkbox')).toHaveLength(1);
  expect(screen.getByLabelText('지우 달성률 0%')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('checkbox', { name: '한라산 가기' }));
  expect(screen.getByLabelText('지우 달성률 100%')).toBeOnTheScreen();
  expect(screen.getByText(/다 해냈어요/)).toBeOnTheScreen();
});

it('열린 뒤 고치는 동안에는 폰에만 두고, 다 고쳤어요를 누르면 바뀐다', async () => {
  await open(theirsDone(mineDone(makeRoom())));
  await press('목표 고치기');
  await type('목표 추가', '수영 배우기');
  await press('추가');
  expect(myPlan().goals).toHaveLength(1);
  await press('다 고쳤어요');
  expect(myPlan().goals.map((goal) => goal.text)).toEqual(['한라산 가기', '수영 배우기']);
  expect(screen.getAllByRole('checkbox')).toHaveLength(2);
});

it('목록에는 열린 해만 두 사람의 달성률을 보여 준다', async () => {
  await open(mineDone(makeRoom()), '/goals');
  expect(screen.queryByLabelText(/달성률/)).toBeNull();
  await act(async () => {
    const session = roomStore.vault.get()!;
    roomStore.vault.set({ ...session, partner: theirsDone(session).partner });
  });
  expect(screen.getByLabelText('민준 달성률 0%')).toBeOnTheScreen();
});

it('상대가 나가면 내 목표를 읽기만 한다', async () => {
  const opened = theirsDone(mineDone(makeRoom()));
  await open(partnerLeaves(asMe(opened, (r) => toggleGoal(r, Y, 'g1'))));
  expect(screen.getByLabelText('한라산 가기, 했어요')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: '목표 고치기' })).toBeNull();
  expect(screen.queryByRole('checkbox')).toBeNull();
});

it('함께 연 햇수는 둘 다 완료한 해만 센다', () => {
  expect(openedCount(mineDone(makeRoom()), 'plans')).toBe(0);
  expect(openedCount(theirsDone(mineDone(makeRoom())), 'plans')).toBe(1);
});
