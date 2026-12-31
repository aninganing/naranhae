import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import { roomStore } from '@/features/room/roomStore';
import { startSync } from '@/sync/engine';
import { currentUid } from '@/sync/firebase';
import { createRoom, joinRoom, RoomError } from '@/sync/rooms';

import { makeSession, saveSession } from './session';

jest.mock('@/sync/engine');
jest.mock('@/sync/rooms', () => ({
  ...jest.requireActual('@/sync/rooms'),
  createRoom: jest.fn(),
  joinRoom: jest.fn(),
}));

const open = () => renderRouter('./src/app', { initialUrl: '/' });
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  roomStore.store.setState({ ready: false, session: null, notice: null, sync: 'synced' });
});

it('들어간 방이 없으면 시작 화면이 열리고, 만들면 초대 코드가 보인다', async () => {
  jest.mocked(createRoom).mockResolvedValue(makeSession({ partner: null }));
  await open();
  await screen.findByLabelText('내 이름');
  expect(screen).toHavePathname('/start');

  await type('내 이름', '지우');
  await type('처음 만난 해', '2023');
  await press('새로 시작하기');
  expect(await screen.findByText('K7M2QX')).toBeOnTheScreen();
  expect(screen).toHavePathname('/us');
  expect(createRoom).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ name: '지우', sinceYear: 2023 }),
  );
});

it('코드로 들어가면 결산이 열린다', async () => {
  jest.mocked(joinRoom).mockResolvedValue(makeSession());
  await open();
  await press('초대 코드를 받았어요');
  await type('내 이름', '민준');
  await type('초대 코드', 'k7m 2qx');
  await press('들어가기');
  await screen.findByRole('tab', { name: '결산' });
  expect(screen).toHavePathname('/recap');
  expect(joinRoom).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ code: 'K7M2QX' }),
  );
});

it('빠뜨리거나 잘못 적으면 보내지 않고 알려 준다', async () => {
  await open();
  await press('새로 시작하기');
  expect(screen.getByText('이름을 적어 주세요.')).toBeOnTheScreen();
  await type('내 이름', '지우');
  await type('처음 만난 해', '1800');
  await press('새로 시작하기');
  expect(screen.getByText(/1950년부터/)).toBeOnTheScreen();
  expect(createRoom).not.toHaveBeenCalled();
});

it('들어갈 수 없는 까닭을 알려 준다', async () => {
  jest.mocked(joinRoom).mockRejectedValue(new RoomError('full'));
  await open();
  await press('초대 코드를 받았어요');
  await type('내 이름', '민준');
  await type('초대 코드', 'K7M2QX');
  await press('들어가기');
  expect(await screen.findByText(/이미 두 명이/)).toBeOnTheScreen();
});

it('보내지 못한 내용이 있으면 알리고, 다 보내면 사라진다', async () => {
  await saveSession(makeSession());
  await open();
  await screen.findByRole('tab', { name: '결산' });
  await act(async () => roomStore.vault.setState('stuck'));
  expect(screen.getByText(/아직 보내지 못한/)).toBeOnTheScreen();
  await act(async () => roomStore.vault.setState('synced'));
  expect(screen.queryByText(/아직 보내지 못한/)).toBeNull();
});

it('나가기는 한 번 더 확인하고, 연결되지 않았으면 나가지 않는다', async () => {
  await saveSession(makeSession());
  await open();
  await fireEvent.press(await screen.findByRole('tab', { name: '우리' }));
  await press('이 방 나가기');
  expect(screen.getByText(/되돌릴 수 없어요/)).toBeOnTheScreen();
  await press('모두 지우고 나가기');
  expect(await screen.findByText(/인터넷을 확인/)).toBeOnTheScreen();
  expect(roomStore.vault.get()).not.toBeNull();
});

it('방에서 나가면 그 방의 알림이 시작 화면에 남지 않는다', async () => {
  const leaving = jest.fn(async () => roomStore.vault.set(null));
  jest.mocked(currentUid).mockResolvedValueOnce('A');
  jest.mocked(startSync).mockReturnValueOnce({
    leave: leaving,
    stop: jest.fn(),
    retryNow: jest.fn(),
    restart: jest.fn(),
  } as never);
  await saveSession(makeSession());
  await open();
  await fireEvent.press(await screen.findByRole('tab', { name: '우리' }));
  await act(async () => roomStore.store.setState({ notice: 'moved', sync: 'stuck' }));
  await press('이 방 나가기');
  await press('모두 지우고 나가기');
  expect(await screen.findByLabelText('내 이름')).toBeOnTheScreen();
  expect(leaving).toHaveBeenCalled();
  expect(screen.queryByText(/새 방으로 옮겼어요/)).toBeNull();
  expect(screen.queryByText(/아직 보내지 못한/)).toBeNull();
});
