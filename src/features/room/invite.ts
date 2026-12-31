import * as Clipboard from 'expo-clipboard';
import { Platform, Share } from 'react-native';

const appUrl = () =>
  Platform.OS === 'web'
    ? window.location.origin
    : `https://${process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN}`;

export const inviteMessage = (name: string, code: string): string =>
  [
    `${name}님이 나란해에 초대했어요. 한 해 결산과 새 목표를 함께 적어요.`,
    `1. 사파리로 열어 홈 화면에 추가해 주세요: ${appUrl()}`,
    `2. 홈 화면의 나란해에서 초대 코드를 적어 주세요: ${code}`,
  ].join('\n');

export async function copy(text: string): Promise<boolean> {
  try {
    return await Clipboard.setStringAsync(text);
  } catch {
    return false;
  }
}

/** 공유 창을 연다. 공유 창이 없는 브라우저에서는 복사한다. */
export async function sendInvite(message: string): Promise<'shared' | 'copied' | 'failed'> {
  if (Platform.OS === 'web' && !navigator.share) {
    return (await copy(message)) ? 'copied' : 'failed';
  }
  try {
    await Share.share({ message });
    return 'shared';
  } catch (error) {
    // 공유 창을 그냥 닫은 것은 실패가 아니다.
    return (error as Error).name === 'AbortError' ? 'shared' : 'failed';
  }
}
