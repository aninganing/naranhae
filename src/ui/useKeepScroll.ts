import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, type ComponentRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollView } from 'react-native';

/**
 * 다른 화면에 다녀와도 보던 위치를 지킨다. 돌려준 값을 Screen의 scroll에 넣는다.
 * 웹에서는 뒤에 가려진 화면이 display: none이 되어 브라우저가 위치를 잊을 수 있다.
 */
export function useKeepScroll() {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const saved = useRef(0);
  const focused = useRef(false);

  useFocusEffect(
    useCallback(() => {
      ref.current?.scrollTo({ y: saved.current, animated: false });
      focused.current = true;
      return () => {
        focused.current = false;
      };
    }, []),
  );

  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (focused.current) saved.current = event.nativeEvent.contentOffset.y;
  }, []);

  return { ref, onScroll, scrollEventThrottle: 16 };
}
