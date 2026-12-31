import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useGoogleReturn } from '@/features/account/useGoogleReturn';
import { currentStep } from '@/features/install/currentStep';
import { InstallGuide } from '@/features/install/InstallGuide';
import { useRoomSync } from '@/features/room/useRoomSync';
import { colors, fontFiles } from '@/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts(fontFiles);
  const roomReady = useRoomSync();
  useGoogleReturn(roomReady);
  // 글꼴을 못 불러와도 기본 글꼴로 앱을 연다.
  const ready = (loaded || error !== null) && roomReady;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  const step = currentStep();
  if (step !== 'none') return <InstallGuide step={step} />;

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}
      />
    </>
  );
}
