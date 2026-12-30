import { render, screen } from '@testing-library/react-native';

import { colors } from '@/theme';

import { T } from '../T';

it.each([
  ['body', 'Pretendard-Regular'],
  ['label', 'Pretendard-SemiBold'],
  ['title', 'Pretendard-Bold'],
] as const)('%s 글자는 %s 글꼴로 그린다', async (variant, fontFamily) => {
  await render(<T variant={variant}>나란해</T>);
  expect(screen.getByText('나란해')).toHaveStyle({ fontFamily });
});

it('기본은 본문 크기와 본문 색이다', async () => {
  await render(<T>나란해</T>);
  expect(screen.getByText('나란해')).toHaveStyle({ fontSize: 15, lineHeight: 23, color: colors.ink });
});

it('한글을 낱말 단위로 줄바꿈하도록 iOS에 알린다', async () => {
  await render(<T>나란해</T>);
  expect(screen.getByText('나란해')).toHaveProp('lineBreakStrategyIOS', 'hangul-word');
});
