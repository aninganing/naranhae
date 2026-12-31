import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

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
  ['결산', '/recap', '2026년, 질문 고르는 중'],
  ['목표', '/goals', '2026년 보기'],
])('%s 목록에서 연도 상세로 갔다가 돌아온다', async (name, path, card) => {
  await open(path);
  await fireEvent.press(screen.getByRole('button', { name: card }));
  expect(screen).toHavePathname(`${path}/2026`);
  expect(screen.getByRole('header', { name: `2026년 ${name}` })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: `${name} 목록으로` }));
  expect(screen).toHavePathname(path);
});

it('상세로 바로 들어와도 목록으로 돌아갈 수 있다', async () => {
  await open('/goals/2025');
  await fireEvent.press(screen.getByRole('button', { name: '목표 목록으로' }));
  expect(screen).toHavePathname('/goals');
});
