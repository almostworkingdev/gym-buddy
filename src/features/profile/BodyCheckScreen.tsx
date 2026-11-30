import { router } from 'expo-router';
import { useState } from 'react';

import { BUILDS } from '@/domain/body';
import { latestMeasures } from '@/domain/bodycheck';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, Screen, Text } from '@/ui';
import { BodyCheckForm, checkWith, type Tape } from './BodyCheckForm';
import { confirmRebuild } from './confirmRebuild';

export function BodyCheckScreen() {
  const profile = useAppStore((s) => s.profile);
  const units = useAppStore((s) => s.settings.units);
  const [tape, setTape] = useState<Tape>(() => {
    const m = latestMeasures(useAppStore.getState().bodyLogs);
    return { waist: m.waist, neck: m.neck, hips: m.hips };
  });
  const [saved, setSaved] = useState(false);
  if (!profile) return null;
  const c = checkWith(profile, tape);
  const save = () => {
    const st = useAppStore.getState();
    st.addBodyLog({ cm: Object.fromEntries(Object.entries(tape).filter(([, v]) => v)) });
    if (!profile.measuringEnabled) st.updateProfile({ measuringEnabled: true });
    setSaved(true);
  };
  return (
    <Screen title="Body check" subtitle="Tape measure · estimate">
      <BodyCheckForm profile={profile} units={units} tape={tape} onChange={(x) => { setTape(x); setSaved(false); }} />
      {saved && !c.rough && c.suggested !== profile.build ? (
        <Card highlight>
          <Text>Your numbers now fit <Text style={{ fontWeight: '700' }}>{BUILDS[c.suggested].name}</Text>. Switch your goal?</Text>
          <Button label={`Switch to ${BUILDS[c.suggested].name}`} onPress={() => { useAppStore.getState().updateProfile({ build: c.suggested }); confirmRebuild(); router.back(); }} />
        </Card>
      ) : null}
      {saved ? <Text muted>Saved ✓</Text> : <Button label="Save measurements" size="lg" onPress={save} disabled={c.rough} />}
    </Screen>
  );
}
