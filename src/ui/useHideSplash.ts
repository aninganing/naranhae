import { useEffect } from 'react';

const FADE_MS = 200;

/**
 * public/index.html에 넣어 둔 초기 화면을 걷어 낸다.
 * 코드를 받는 동안에도 보이도록 React 밖에 있어서 직접 지운다. 네이티브에는 없다.
 */
function hideSplash() {
  if (typeof document === 'undefined') return;
  const splash = document.getElementById('splash');
  if (!splash) return;
  splash.classList.add('leaving');
  setTimeout(() => splash.remove(), FADE_MS);
}

/**
 * 화면이 처음 그려지면 초기 화면을 걷어 낸다.
 * 웹은 화면마다 코드를 나눠 받으므로, 루트 레이아웃에서 걷으면 화면이 오기 전에 하얗게 빈다.
 */
export function useHideSplash() {
  useEffect(hideSplash, []);
}
