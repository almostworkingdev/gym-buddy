import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { connectHealth, healthAvailable } from '@/services/health';
import { useAppStore } from '@/state/useAppStore';
import { Button, Field, Text } from '@/ui';

/** Profile → Food: optional Health Connect for real steps and active calories (read-only). Android only. */
export function HealthConnectSetting() {
  const on = useAppStore((s) => !!s.settings.healthConnect);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { if (Platform.OS === 'android') void healthAvailable().then(setAvailable); }, []);
  if (Platform.OS !== 'android') return null;

  const hint = available === false ? 'Not available on this phone (needs the Health Connect app, Android 8+).'
    : on ? 'Connected: today’s active calories and steps are read on your phone, never sent anywhere.'
      : 'Optional. Reads steps and active calories from your phone or watch apps, so burned calories are real, not estimated.';
  return (
    <Field label="Health Connect" hint={hint}>
      {msg ? <Text muted>{msg}</Text> : null}
      {available === false ? null : on ? (
        <Button label="Stop using Health Connect" variant="ghost" onPress={() => { useAppStore.getState().setHealthConnect(false); setMsg('Turned off. You can also remove access in the Health Connect app.'); }} />
      ) : (
        <Button label="Connect Health Connect" variant="secondary" onPress={async () => {
          const ok = await connectHealth();
          useAppStore.getState().setHealthConnect(ok);
          setMsg(ok ? 'Connected ✓' : 'Not connected — permission wasn’t given.');
        }} />
      )}
    </Field>
  );
}
