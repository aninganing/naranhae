import { installStep } from '../installStep';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const SAFARI = `${IPHONE} Version/26.1 Mobile/15E148 Safari/604.1`;
const step = (userAgent: string, change = {}) =>
  installStep({ userAgent, standalone: false, development: false, ...change });

it('아이폰 사파리에서는 홈 화면에 추가하라고 안내한다', () => {
  expect(step(SAFARI)).toBe('addToHome');
});

it.each(['KAKAOTALK 25.9.0', 'Instagram 390.0', 'NAVER(inapp; search; 2000)'])(
  '앱 안의 브라우저(%s)에서는 사파리로 열라고 안내한다',
  (name) => expect(step(`${IPHONE} Mobile/15E148 ${name}`)).toBe('openSafari'),
);

it('홈 화면 앱, 개발 서버, 데스크톱에서는 바로 연다', () => {
  expect(step(SAFARI, { standalone: true })).toBe('none');
  expect(step(SAFARI, { development: true })).toBe('none');
  expect(step('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/143.0')).toBe('none');
});
