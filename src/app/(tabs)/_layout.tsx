import { Redirect, Tabs } from 'expo-router';
import { useAppStore } from '@/state/useAppStore';
import { useTheme } from '@/ui';
import { QuietTabBar, type TabName } from '@/ui/components/QuietTabBar';
import { TabBarScrollProvider, useShowTabBar } from '@/ui/tabBarScroll';

function TabsInner() {
  const t = useTheme();
  const showBar = useShowTabBar();
  return (
    <Tabs
      tabBar={(p) => <QuietTabBar active={p.state.routes[p.state.index].name as TabName} onPress={(n) => { const r = p.state.routes.find((x) => x.name === n); if (r) p.navigateToTab(r.key); }} />}
      // Coming back to a tab always brings the bar back, even if it was hidden by scrolling.
      screenListeners={{ focus: showBar }}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: t.color.bg } }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="food" options={{ title: 'Food' }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress' }} />
      <Tabs.Screen name="profile" options={{ title: 'You' }} />
    </Tabs>
  );
}

export default function TabsLayout() {
  const hasProfile = useAppStore((s) => s.profile !== null);
  if (!hasProfile) return <Redirect href="/onboarding" />;
  return <TabBarScrollProvider><TabsInner /></TabBarScrollProvider>;
}
