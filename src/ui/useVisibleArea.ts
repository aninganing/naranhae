import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

type Area = { top: number; height: number; keyboard: boolean };

function measure(): Area | null {
  const view = Platform.OS === 'web' ? window.visualViewport : null;
  if (!view) return null;
  return {
    top: view.offsetTop,
    height: view.height,
    // 주소창이 접히는 정도의 변화는 키보드로 보지 않는다.
    // 아이폰은 키보드가 열리면 innerHeight도 줄 수 있어 문서 높이와 함께 본다.
    keyboard:
      Math.max(window.innerHeight, document.documentElement.clientHeight) - view.height > 120,
  };
}

/** 웹에서 키보드에 가려지지 않은 부분. 네이티브는 null이고 KeyboardAvoidingView가 맡는다. */
export function useVisibleArea(): Area | null {
  const [area, setArea] = useState(measure);
  useEffect(() => {
    const view = Platform.OS === 'web' ? window.visualViewport : null;
    if (!view) return;
    const update = () => setArea(measure());
    view.addEventListener('resize', update);
    view.addEventListener('scroll', update);
    return () => {
      view.removeEventListener('resize', update);
      view.removeEventListener('scroll', update);
    };
  }, []);
  return area;
}
