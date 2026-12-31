import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent } from '@testing-library/react-native';
import * as Clipboard from 'expo-clipboard';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Share } from 'react-native';

import type { Room } from '@/domain';
import { makeRoom, partnerLeaves } from '@/domain/__tests__/helpers';
import { roomStore } from '@/features/room/roomStore';

import { makeSession, saveSession } from './session';

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));

beforeEach(async () => {
  await AsyncStorage.clear();
  roomStore.store.setState({ ready: false, session: null, notice: null, sync: 'synced' });
});

async function open(room: Room) {
  await saveSession(makeSession(room));
  await renderRouter('./src/app', { initialUrl: '/us' });
  await screen.findByRole('header', { name: '우리' });
}
const press = async (name: string) => fireEvent.press(screen.getByRole('button', { name }));

it('연결 전에는 초대를 보내고 코드를 복사한다', async () => {
  const share = jest
    .spyOn(Share, 'share')
    .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
  await open({ ...makeRoom(), partner: null });
  await press('초대 보내기');
  expect(share).toHaveBeenCalledWith({ message: expect.stringMatching(/https:[^]*K7M2QX/) });
  await press('코드 복사');
  expect(Clipboard.setStringAsync).toHaveBeenCalledWith('K7M2QX');
  expect(await screen.findByText('코드를 복사했어요.')).toBeOnTheScreen();
});

it('처음 만난 해를 고치면 고를 수 있는 해가 바뀐다', async () => {
  await open(makeRoom());
  await press('처음 만난 해 고치기');
  await fireEvent.changeText(screen.getByLabelText('처음 만난 해'), '1800');
  await press('저장');
  expect(screen.getByText(/1950년부터/)).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText('처음 만난 해'), '2021');
  await press('저장');
  expect(screen.getByText('2021년에 처음 만났어요')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('tab', { name: '결산' }));
  await press('다른 해 추가');
  expect(screen.getByRole('button', { name: '2021년 추가' })).toBeOnTheScreen();
});

it('연결되면 코드 대신 두 이름과 함께 연 햇수를 보여 준다', async () => {
  await open(makeRoom());
  expect(screen.getByText('지우')).toBeOnTheScreen();
  expect(screen.getByText('민준')).toBeOnTheScreen();
  expect(screen.getByLabelText('함께 연 결산 0년')).toBeOnTheScreen();
  expect(screen.queryByText('K7M2QX')).toBeNull();
});

it('상대가 나가면 알리고 처음 만난 해를 고칠 수 없다', async () => {
  await open(partnerLeaves(makeRoom()));
  expect(screen.getByText('상대가 나갔어요')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: '처음 만난 해 고치기' })).toBeNull();
});
