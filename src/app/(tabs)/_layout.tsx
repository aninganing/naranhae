import { Redirect, Tabs } from 'expo-router';

import { useRoom } from '@/features/room/roomStore';
import { SyncNotice } from '@/features/room/SyncNotice';
import { HideOnKeyboard } from '@/ui/HideOnKeyboard';
import { TabBar } from '@/ui/TabBar';

export default function TabsLayout() {
  const inRoom = useRoom((state) => state.session !== null);
  if (!inRoom) return <Redirect href="/start" />;
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (
        <HideOnKeyboard>
          <SyncNotice />
          <TabBar {...props} />
        </HideOnKeyboard>
      )}>
      <Tabs.Screen name="recap" options={{ title: '결산' }} />
      <Tabs.Screen name="goals" options={{ title: '목표' }} />
      <Tabs.Screen name="us" options={{ title: '우리' }} />
    </Tabs>
  );
}
