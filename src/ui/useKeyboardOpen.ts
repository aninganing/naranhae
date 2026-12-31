import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { useVisibleArea } from './useVisibleArea';

/** 키보드가 내려가는 동안 기다리는 시간 */
const CLOSING_MS = 300;

/** 손가락으로 쓰는 기기에서 입력칸에 커서가 있는가. 이때는 키보드가 열려 있다. */
const isTyping = () =>
  window.matchMedia('(pointer: coarse)').matches &&
  document.activeElement !== null &&
  document.activeElement.matches('input, textarea');

/**
 * 웹에서 키보드가 열렸는가. 네이티브에서는 늘 false다.
 * 아이폰 홈 화면 앱은 키보드가 열리면 창 높이도 함께 바뀔 수 있어, 높이만으로는 알 수 없다.
 */
export function useKeyboardOpen(): boolean {
  const area = useVisibleArea();
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      clearTimeout(timer);
      // 열 때는 바로 숨기고, 닫거나 다른 칸으로 옮길 때는 키보드가 내려간 뒤에 보여 준다.
      if (isTyping()) setTyping(true);
      else timer = setTimeout(() => setTyping(isTyping()), CLOSING_MS);
    };
    // 커서가 있던 칸이 화면에서 없어지면 focusout이 오지 않을 수 있어, 누를 때와 높이가 바뀔 때도 본다.
    const events = ['focusin', 'focusout', 'click'] as const;
    for (const event of events) document.addEventListener(event, check);
    window.visualViewport?.addEventListener('resize', check);
    return () => {
      clearTimeout(timer);
      for (const event of events) document.removeEventListener(event, check);
      window.visualViewport?.removeEventListener('resize', check);
    };
  }, []);

  return typing || (area?.keyboard ?? false);
}
