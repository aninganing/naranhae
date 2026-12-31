import { readFileSync } from 'fs';

import { colors, personColors } from '@/theme';

const html = readFileSync('public/index.html', 'utf8');

it('초기 화면의 색은 theme에 있는 색만 쓴다', () => {
  const used = new Set(html.match(/#[0-9a-f]{6}\b/gi)?.map((color) => color.toUpperCase()));
  expect([...used].sort()).toEqual(
    [colors.bg, colors.soft, colors.overlap, personColors.host.bg, personColors.guest.bg].sort(),
  );
});

it('앱이 지울 초기 화면이 있다', () => {
  expect(html).toContain('id="splash"');
});
