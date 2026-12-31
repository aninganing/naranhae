import { useEffect } from 'react';

import { finishGoogle, watchReturn } from './account';

/** 폰에 저장된 방을 다 읽은 뒤, Google 화면에서 돌아온 결과를 이어받는다. */
export function useGoogleReturn(ready: boolean) {
  useEffect(() => {
    if (ready) void finishGoogle();
  }, [ready]);
  useEffect(watchReturn, []);
}
