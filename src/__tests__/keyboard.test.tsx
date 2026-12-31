import AsyncStorage from '@react-native-async-storage/async-storage';
import { renderRouter, screen } from 'expo-router/testing-library';

import { roomStore } from '@/features/room/roomStore';
import { useVisibleArea } from '@/ui/useVisibleArea';

import { makeSession, saveSession } from './session';

jest.mock('@/ui/useVisibleArea', () => ({ useVisibleArea: jest.fn() }));

it.each([
  [true, 0],
  [false, 3],
])('키보드가 열렸으면(%s) 탭이 %i개 보인다', async (keyboard, tabs) => {
  jest.mocked(useVisibleArea).mockReturnValue({ top: 0, height: 400, keyboard });
  await AsyncStorage.clear();
  roomStore.store.setState({ ready: false, session: null, notice: null, sync: 'synced' });
  await saveSession(makeSession());
  await renderRouter('./src/app', { initialUrl: '/goals/2027' });
  await screen.findByLabelText('목표 추가');
  expect(screen.queryAllByRole('tab')).toHaveLength(tabs);
});
