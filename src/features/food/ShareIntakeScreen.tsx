import { clearSharedPayloads, getSharedPayloads } from 'expo-sharing';
import { router } from 'expo-router';
import { useEffect } from 'react';

import { useAppStore } from '@/state/useAppStore';
import { Screen, Text } from '@/ui';
import { routeForShare } from './shareRoute';

/** Android opens gymbuddy://expo-sharing when something is shared into the app. */
export function ShareIntakeScreen() {
  const onboarded = useAppStore((s) => s.profile !== null);
  useEffect(() => {
    const route = onboarded ? routeForShare(getSharedPayloads()) : null;
    // Shared files are read straight from the sharing app (content:// URIs); nothing to keep in our cache.
    if (!route || route.pathname !== '/recipes/read') clearSharedPayloads();
    if (route) router.replace(route);
    else router.replace(onboarded ? '/food' : '/onboarding');
  }, [onboarded]);
  return <Screen title="Opening…"><Text muted>Reading what you shared.</Text></Screen>;
}
