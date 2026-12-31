/** none: 앱을 바로 연다, openSafari: 앱 안의 브라우저라 사파리로 옮겨야 한다, addToHome: 홈 화면에 추가한다 */
export type InstallStep = 'none' | 'openSafari' | 'addToHome';

type Browser = { userAgent: string; standalone: boolean; development: boolean };

/** 카카오톡처럼 앱 안에서 열리는 브라우저. 여기서는 홈 화면에 추가할 수 없다. */
const inAppBrowser = /KAKAOTALK|Instagram|FBAN|FBAV|Line\/|NAVER\(inapp/i;

/** 사파리와 홈 화면 앱은 저장 공간이 달라서, 사파리에서 방을 만들기 전에 홈 화면으로 안내한다. */
export function installStep({ userAgent, standalone, development }: Browser): InstallStep {
  if (development || standalone || !/iPhone|iPod/.test(userAgent)) return 'none';
  return inAppBrowser.test(userAgent) ? 'openSafari' : 'addToHome';
}
