import { useNavigation } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useRoom } from './roomStore';

/**
 * 탭은 보던 해를 기억한다. 다른 방으로 바뀌면 지난 일이므로 목록으로 되돌린다.
 * 다른 탭을 보는 동안에도 연도 화면은 남아 있어서 여기서 알아챌 수 있다.
 */
export function useListOnNewRoom() {
  const navigation = useNavigation();
  const code = useRoom((state) => state.session?.code);
  const opened = useRef(code);
  useEffect(() => {
    if (!code || code === opened.current) return;
    opened.current = code;
    const state = navigation.getState();
    if (!state) return;
    // 연도 주소로 바로 열었으면 아래에 목록이 없다.
    const list = state.routes.find((route) => route.name === 'index');
    const routes = [list ?? { key: `index-${code}`, name: 'index' }];
    navigation.reset({ ...state, index: 0, routes } as Parameters<typeof navigation.reset>[0]);
  }, [code, navigation]);
}
