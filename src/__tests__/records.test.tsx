import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import { addGoal, completePlan, movedSide, redoYears } from '@/domain';
import { asMe, lockSheet, makeRoom, NOW, partnerLeaves } from '@/domain/__tests__/helpers';
import { useAccount } from '@/features/account/account';
import { roomStore } from '@/features/room/roomStore';
import { currentAccount, goToGoogle, googleResult, roomsOrLink, signInWith } from '@/sync/google';
import { findRooms } from '@/sync/rooms';
import type { Session } from '@/sync/schema';

import { makeSession, saveSession } from './session';

// Google 로그인은 웹에만 있다.
jest.mock('@/features/account/account', () => {
  const { Platform } = jest.requireActual('react-native');
  const os = Platform.OS;
  Platform.OS = 'web';
  const actual = jest.requireActual('@/features/account/account');
  Platform.OS = os;
  return actual;
});
jest.mock('@/sync/rooms', () => ({
  ...jest.requireActual('@/sync/rooms'),
  findRooms: jest.fn(),
}));

const FLAG = 'naranhae/google';
const other = (code: string, change: Partial<Session> = {}) => makeSession({ code, ...change });
const credential = { providerId: 'google.com' } as never;

beforeEach(async () => {
  jest.clearAllMocks();
  jest.mocked(currentAccount).mockResolvedValue({ uid: 'A', google: null });
  await AsyncStorage.clear();
  useAccount.setState({ step: { kind: 'idle' } });
  roomStore.store.setState({ ready: false, session: null, notice: null, sync: 'synced' });
});

const open = (initialUrl: string) => renderRouter('./src/app', { initialUrl });
const press = async (name: string | RegExp) =>
  fireEvent.press(await screen.findByRole('button', { name }));
const code = () => roomStore.vault.get()?.code;

async function comeBack(result: Awaited<ReturnType<typeof googleResult>>) {
  await AsyncStorage.setItem(FLAG, 'load');
  jest.mocked(googleResult).mockResolvedValue(result);
}

it('시작 화면에서 Google 화면으로 가고, 다녀오는 중이라고 적어 둔다', async () => {
  await open('/start');
  await press('전에 쓰던 기록 불러오기');
  await waitFor(() => expect(goToGoogle).toHaveBeenCalledWith('load'));
  expect(await AsyncStorage.getItem(FLAG)).toBe('load');
});

it('Google 화면에 다녀오지 않았으면 결과를 묻지 않는다', async () => {
  await open('/start');
  await screen.findByLabelText('내 이름');
  expect(googleResult).not.toHaveBeenCalled();
});

it('찾은 기록이 하나면 바로 연다', async () => {
  await comeBack({ kind: 'signedIn', uid: 'A' });
  jest.mocked(findRooms).mockResolvedValue([other('AAAAAA')]);
  await open('/start');
  await waitFor(() => expect(code()).toBe('AAAAAA'));
  expect(await AsyncStorage.getItem(FLAG)).toBeNull();
});

it('여럿이면 고르게 한다', async () => {
  await comeBack({ kind: 'signedIn', uid: 'A' });
  jest
    .mocked(findRooms)
    .mockResolvedValue([other('AAAAAA'), other('BBBBBB', { partner: null })]);
  await open('/start');
  expect(await screen.findByText('어느 기록을 열까요?')).toBeOnTheScreen();
  expect(screen.getByText('지우, 민준 · 2023년에 처음 만남')).toBeOnTheScreen();
  expect(code()).toBeUndefined();
  await press('지우 · 아직 상대가 없음, 열기');
  await waitFor(() => expect(code()).toBe('BBBBBB'));
});

it('기록이 없거나 찾지 못하면 알리고 시작 화면을 보여 준다', async () => {
  await comeBack({ kind: 'signedIn', uid: 'A' });
  jest.mocked(findRooms).mockResolvedValue([]);
  await open('/start');
  expect(await screen.findByText(/쓰던 기록이 없어요/)).toBeOnTheScreen();
  expect(screen.getByLabelText('내 이름')).toBeOnTheScreen();
});

it('새 방에 들어가면 지난 안내를 지워서, 나간 뒤 시작 화면에 다시 나오지 않는다', async () => {
  await comeBack({ kind: 'signedIn', uid: 'A' });
  jest.mocked(findRooms).mockResolvedValue([]);
  await open('/start');
  await screen.findByText(/쓰던 기록이 없어요/);
  await act(async () => roomStore.vault.set(makeSession()));
  await act(async () => roomStore.vault.set(null));
  expect(await screen.findByLabelText('내 이름')).toBeOnTheScreen();
  expect(screen.queryByText(/쓰던 기록이 없어요/)).toBeNull();
});

it('찾는 중에 인터넷이 끊기면 기록이 없다고 하지 않는다', async () => {
  jest.spyOn(console, 'warn').mockImplementationOnce(() => {});
  await comeBack({ kind: 'signedIn', uid: 'A' });
  jest.mocked(findRooms).mockRejectedValue(new Error('offline'));
  await open('/start');
  expect(await screen.findByText(/인터넷을 확인/)).toBeOnTheScreen();
  expect(screen.queryByText(/기록이 없어요/)).toBeNull();
});

it('다른 기록이 있는 계정이면 지금 방을 두고, 한 번 더 확인한 뒤에만 연다', async () => {
  await saveSession(makeSession());
  await comeBack({ kind: 'taken', credential });
  jest.mocked(roomsOrLink).mockResolvedValue([other('AAAAAA')] as never);
  await open('/us');
  expect(await screen.findByText(/지금 방은 그대로예요/)).toBeOnTheScreen();
  await press(/열기$/);
  expect(screen.getByText(/지금 방은 다시 열 수 없어요/)).toBeOnTheScreen();
  expect(signInWith).not.toHaveBeenCalled();
  expect(code()).toBe('K7M2QX');

  await press('그대로 있기');
  await press(/열기$/);
  await press('지금 방을 두고 열기');
  await waitFor(() => expect(code()).toBe('AAAAAA'));
  expect(signInWith).toHaveBeenCalledWith(credential);
});

it('지금 방 계속 쓰기를 누르면 아무것도 바뀌지 않는다', async () => {
  await saveSession(makeSession());
  await comeBack({ kind: 'taken', credential });
  jest.mocked(roomsOrLink).mockResolvedValue([other('AAAAAA')] as never);
  await open('/us');
  await press('지금 방 계속 쓰기');
  expect(await screen.findByRole('header', { name: '우리' })).toBeOnTheScreen();
  expect(code()).toBe('K7M2QX');
  expect(signInWith).not.toHaveBeenCalled();
});

it('연결하지 않았으면 알리고, 연결했으면 계정을 보여 준다', async () => {
  await saveSession(makeSession());
  await open('/us');
  expect(await screen.findByText(/기록을 볼 수 없어요/)).toBeOnTheScreen();
  jest.mocked(currentAccount).mockResolvedValue({ uid: 'A', google: 'jiwoo@example.com' });
  await press('Google 계정 연결');
  expect(goToGoogle).toHaveBeenCalledWith('link');
  await act(async () => useAccount.setState({ step: { kind: 'idle' } }));
  expect(await screen.findByText('jiwoo@example.com')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Google 계정 연결' })).toBeNull();
});

describe('새 코드로 다시 시작하기', () => {
  it('상대가 나갔으면 바로, 있으면 글자 버튼으로 보여 주고 사라지는 것을 알린다', async () => {
    await saveSession(makeSession());
    await open('/us');
    await press('상대가 다시 들어올 수 없나요?');
    expect(screen.getByText(/상대의 글, 상대가 추가한 질문/)).toBeOnTheScreen();
    expect(screen.getByText(/지금 방에서는 내가 나가요/)).toBeOnTheScreen();
    await press('옮기고 다시 시작하기');
    expect(await screen.findByText(/인터넷을 확인/)).toBeOnTheScreen();
    expect(code()).toBe('K7M2QX');
  });

  it('상대가 나간 방에는 큰 버튼을 하나만 둔다', async () => {
    await saveSession(makeSession(partnerLeaves(makeRoom())));
    await open('/us');
    expect(await screen.findByRole('button', { name: '새 코드로 다시 시작하기' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: '상대가 다시 들어올 수 없나요?' })).toBeNull();
  });

  it('옮긴 뒤 다시 완료할 때까지 목록과 화면에서 알린다', async () => {
    let room = asMe(makeRoom(), (r) => addGoal(r, 2027, { id: 'g1', text: '수영' }));
    room = asMe(room, (r) => completePlan(r, 2027));
    const me = movedSide(room, NOW);
    await saveSession(makeSession({ me, partner: null, redo: redoYears(room) }));
    await open('/goals');
    await press('2027년, 다시 완료해 주세요');
    expect(await screen.findByText(/새 방으로 옮긴 목표예요/)).toBeOnTheScreen();
    await press('목표 다 적었어요');
    expect(screen.queryByText(/새 방으로 옮긴 목표예요/)).toBeNull();
    expect(roomStore.vault.get()?.redo).toBeUndefined();
  });

  it('질문지만 확인했던 결산은 확인할 때까지 알리고, 전 버전이 저장한 기록도 읽는다', async () => {
    const room = lockSheet(makeRoom(), 2026);
    const me = movedSide(room, NOW);
    await saveSession(makeSession({ me, partner: null, redo: redoYears(room) }));
    await open('/recap');
    await press('2026년, 질문지를 다시 확인해 주세요');
    expect(await screen.findByText(/새 방으로 옮긴 결산이에요/)).toBeOnTheScreen();
    await press('이 질문지로 할게요');
    expect(screen.queryByText(/새 방으로 옮긴 결산이에요/)).toBeNull();

    const old = { ...makeSession(), redo: { recaps: ['2026'], plans: [] } };
    await saveSession(old as never);
    await act(() => roomStore.load());
    expect(roomStore.vault.get()?.redo).toEqual({ recaps: ['2026'], plans: [], sheets: [] });
  });

  it('아직 상대가 없으면 보여 주지 않는다', async () => {
    await saveSession(makeSession({ partner: null }));
    await open('/us');
    await screen.findByText('K7M2QX');
    expect(screen.queryByRole('button', { name: /다시/ })).toBeNull();
  });
});
