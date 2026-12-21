import { Barlow_400Regular, Barlow_600SemiBold } from '@expo-google-fonts/barlow';
import { BarlowCondensed_600SemiBold, BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { installNotificationHandler } from '@/services/restTimer';
import { installErrorLog } from '@/services/errorLog';
import { WidgetSync } from '@/features/home/WidgetSync';
import { useAppStore } from '@/state/useAppStore';
import { ThemeProvider, useTheme } from '@/ui/ThemeProvider';

SplashScreen.preventAutoHideAsync().catch(() => {});
installNotificationHandler();
installErrorLog();

function Navigator() {
  const t = useTheme();
  return (
    <>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.color.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        <Stack.Screen name="workout/add-exercise" options={{ presentation: 'modal' }} />
        <Stack.Screen name="workout/summary" options={{ animation: 'fade', gestureEnabled: false }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ BarlowCondensed_700Bold, BarlowCondensed_600SemiBold, Barlow_400Regular, Barlow_600SemiBold });
  const hydrated = useAppStore((s) => s.loaded);
  const theme = useAppStore((s) => s.settings.theme);
  const ready = fontsLoaded && hydrated;
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <ThemeProvider mode={theme}>
        <Navigator />
        <WidgetSync />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
