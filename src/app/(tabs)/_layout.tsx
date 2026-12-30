import { Tabs } from 'expo-router';

import { TabBar } from '@/ui/TabBar';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="recap" options={{ title: '결산' }} />
      <Tabs.Screen name="goals" options={{ title: '목표' }} />
      <Tabs.Screen name="us" options={{ title: '우리' }} />
    </Tabs>
  );
}
