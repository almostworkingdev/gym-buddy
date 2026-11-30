import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Tabs } from 'expo-router';
import { useAppStore } from '@/state/useAppStore';
import { useTheme } from '@/ui';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const icon = (name: IconName) => function TabIcon({ color, size }: { color: unknown; size: number }) {
  return <Ionicons name={name} color={color as string} size={size} />;
};

export default function TabsLayout() {
  const t = useTheme();
  const hasProfile = useAppStore((s) => s.profile !== null);
  if (!hasProfile) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.color.primary,
        tabBarInactiveTintColor: t.color.textMuted,
        tabBarStyle: { backgroundColor: t.color.surface, borderTopColor: t.color.border, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: t.font.bodyBold, fontSize: 12 },
        sceneStyle: { backgroundColor: t.color.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="food" options={{ title: 'Food', tabBarIcon: icon('restaurant') }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress', tabBarIcon: icon('trending-up') }} />
      <Tabs.Screen name="history" options={{ title: 'History', tabBarIcon: icon('stats-chart') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person-circle') }} />
    </Tabs>
  );
}
