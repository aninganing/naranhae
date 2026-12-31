import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

import { roomStore } from '@/features/room/roomStore';

import { makeSession, saveSession } from './session';

beforeEach(() => saveSession(makeSession()));

async function open(initialUrl = '/') {
  await renderRouter('./src/app', { initialUrl });
  await screen.findByRole('tab', { name: '결산' });
}
const tab = (name: string) => screen.getByRole('tab', { name });

it('앱을 켜면 결산 탭이 열린다', async () => {
  await open();
  expect(screen).toHavePathname('/recap');
  expect(tab('결산')).toBeSelected();
});

it('세 탭을 오갈 수 있다', async () => {
  await open();
  await fireEvent.press(tab('목표'));
  expect(screen).toHavePathname('/goals');
  expect(tab('목표')).toBeSelected();
  await fireEvent.press(tab('우리'));
  expect(screen).toHavePathname('/us');
  await fireEvent.press(tab('결산'));
  expect(screen).toHavePathname('/recap');
});

it.each([
  ['결산', '/recap', 2026, '2026년, 질문 고르는 중'],
  ['목표', '/goals', 2027, '2027년, 적는 중'],
])('%s 목록에서 연도 상세로 갔다가 돌아온다', async (name, path, year, card) => {
  await open(path);
  await fireEvent.press(screen.getByRole('button', { name: card }));
  expect(screen).toHavePathname(`${path}/${year}`);
  expect(screen.getByRole('header', { name: `${year}년 ${name}` })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: `${name} 목록으로` }));
  expect(screen).toHavePathname(path);
});

it('상세로 바로 들어와도 목록으로 돌아갈 수 있다', async () => {
  await open('/goals/2027');
  await fireEvent.press(screen.getByRole('button', { name: '목표 목록으로' }));
  expect(screen).toHavePathname('/goals');
});

it('탭을 오가면 보던 해가 남지만, 다른 방으로 바뀌면 목록부터 보여 준다', async () => {
  await open('/recap');
  await fireEvent.press(screen.getByRole('button', { name: /^2026년/ }));
  await fireEvent.press(tab('목표'));
  await fireEvent.press(screen.getByRole('button', { name: /^2027년/ }));
  await fireEvent.press(tab('우리'));
  await fireEvent.press(tab('결산'));
  expect(screen).toHavePathname('/recap/2026');
  await fireEvent.press(tab('우리'));

  await act(async () => roomStore.vault.set(makeSession({ code: 'NEWNEW' })));
  expect(screen).toHavePathname('/us');
  await fireEvent.press(tab('결산'));
  expect(screen).toHavePathname('/recap');
  await fireEvent.press(tab('목표'));
  expect(screen).toHavePathname('/goals');
});

it('연도 주소로 바로 연 뒤 방이 바뀌어도 목록이 나온다', async () => {
  await open('/recap/2026');
  await fireEvent.press(tab('우리'));
  await act(async () => roomStore.vault.set(makeSession({ code: 'NEWNEW' })));
  await fireEvent.press(tab('결산'));
  expect(screen).toHavePathname('/recap');
  expect(screen.getByRole('button', { name: /^2026년/ })).toBeOnTheScreen();
});

it('없는 주소로 열면 처음 화면이 나온다', async () => {
  await open('/nowhere');
  expect(screen).toHavePathname('/recap');
});
