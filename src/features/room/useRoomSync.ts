import { useEffect } from 'react';
import { AppState } from 'react-native';

import { connectRoom, retryNow } from './actions';
import { roomStore, useRoom } from './roomStore';

/** 폰에 저장된 내용을 읽고, 들어간 방이 있으면 공유를 켜 둔다. 다 읽었는지 돌려준다. */
export function useRoomSync(): boolean {
  const ready = useRoom((state) => state.ready);
  const code = useRoom((state) => state.session?.code);
  const uid = useRoom((state) => state.session?.me.id);

  useEffect(() => {
    void roomStore.load();
  }, []);

  useEffect(() => {
    if (code && uid) return connectRoom(uid);
  }, [code, uid]);

  useEffect(() => {
    // 앱으로 돌아오면 바로 다시 올려 본다. 웹에서는 탭이 다시 보일 때 불린다.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') retryNow();
    });
    return () => subscription.remove();
  }, []);

  return ready;
}
