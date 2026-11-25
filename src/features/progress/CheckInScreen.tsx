import { router } from 'expo-router';
import { useState } from 'react';

import { checkInDue } from '@/domain/progress';
import type { BodyLog, CheckIn } from '@/domain/types';
import { parseDecimal } from '@/domain/units';
import { useAppStore } from '@/state/useAppStore';
import { unitsFor } from '@/ui/format';
import { Button, Card, Chip, ChipRow, Field, Screen, Text, TextField } from '@/ui';
import { MEASURES } from './ProgressScreen';

type Feel = Extract<CheckIn, { feel: string }>['feel'];
const FEELS: { id: Feel; label: string }[] = [{ id: 'easy', label: 'Too easy' }, { id: 'right', label: 'About right' }, { id: 'hard', label: 'Too hard' }];

export function CheckInScreen() {
  const s = useAppStore();
  const u = unitsFor(s.settings.units);
  const [weight, setWeight] = useState('');
  const [cm, setCm] = useState<Record<string, string>>({});
  const [feel, setFeel] = useState<Feel | null>(null);
  const [energy, setEnergy] = useState(3);
  const [sleep, setSleep] = useState(3);
  const [now] = useState(() => Date.now());
  // Only a due check-in asks how training felt, so targets can't be nudged twice in one period.
  const due = checkInDue(s.bodyLogs, s.sessions, s.settings.checkInDays ?? 7, now);

  const body = (): Pick<BodyLog, 'weightKg' | 'cm'> => {
    const w = parseDecimal(weight);
    const m = Object.fromEntries(Object.entries(cm).flatMap(([k, v]) => { const n = parseDecimal(v); return n ? [[k, u.fromLength(n)!]] : []; }));
    return { ...(w ? { weightKg: u.fromWeight(w)! } : {}), ...(Object.keys(m).length ? { cm: m } : {}) };
  };
  const save = () => {
    if (due && feel) s.submitCheckIn({ feel, energy, sleep }, body(), now);
    else s.addBodyLog(body());
    router.back();
  };
  const hasBody = Object.keys(body()).length > 0;
  const scale = (value: number, set: (n: number) => void, what: string) => (
    <ChipRow>{[1, 2, 3, 4, 5].map((n) => <Chip key={n} label={String(n)} accessibilityLabel={`${what} ${n} of 5`} selected={value === n} onPress={() => set(n)} />)}</ChipRow>
  );

  return (
    <Screen title={due ? 'Weekly check-in' : 'Log body'} subtitle={s.profile?.name} right={<Button label="Close" variant="ghost" onPress={() => router.back()} />}
      footer={<Button label={due ? 'Save check-in' : 'Save'} size="lg" onPress={save} disabled={due ? !feel : !hasBody} />}>
      <Text muted>{due ? 'Two minutes. Helps Gym Buddy set next week right.' : 'Your check-in is done for now. Log weight or measurements any time.'}</Text>
      <TextField label={`Weight (${u.weight})`} value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="Optional" />
      {due ? (<>
      <Field label="How did workouts feel?"><ChipRow>{FEELS.map((f) => <Chip key={f.id} label={f.label} selected={feel === f.id} onPress={() => setFeel(f.id)} />)}</ChipRow></Field>
      <Field label="Energy (1 low – 5 great)">{scale(energy, setEnergy, 'Energy')}</Field>
      <Field label="Sleep (1 bad – 5 great)">{scale(sleep, setSleep, 'Sleep')}</Field>
      </>) : null}
      {s.profile?.measuringEnabled ? (
        <Card>
          <Text variant="label" muted>Measurements ({u.length}) — optional</Text>
          {MEASURES.map((m) => (
            <TextField key={m.key} label={m.label} value={cm[m.key] ?? ''} onChangeText={(v) => setCm({ ...cm, [m.key]: v })} keyboardType="decimal-pad" />
          ))}
        </Card>
      ) : null}
      {due ? <Button label="Skip this week" variant="ghost" onPress={() => { s.submitCheckIn('skip', body(), now); router.back(); }} /> : null}
    </Screen>
  );
}
