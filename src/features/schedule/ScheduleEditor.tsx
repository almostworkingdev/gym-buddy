import { Platform, View } from 'react-native';
import type { DayType, Schedule } from '@/domain/types';
import { suggestGymDays } from '@/domain/schedule';
import { Button, Card, Chip, ChipRow, Field, Text, TextField, useTheme } from '@/ui';

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const TYPES: { id: DayType; label: string }[] = [{ id: 'office', label: 'Office' }, { id: 'home', label: 'Home' }, { id: 'off', label: 'Day off' }];
const PREFS: { id: Schedule['trainPref']; label: string }[] = [
  { id: 'before', label: 'Before work' }, { id: 'lunch', label: 'Lunch' }, { id: 'after', label: 'After work' }, { id: 'any', label: 'Whenever' },
];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Turns "1730" into "17:30" as the user types. */
const formatTime = (s: string) => { const d = s.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d; };
export const scheduleValid = (s: Schedule) =>
  s.days.every((d) => d.type === 'off' || (TIME.test(d.start) && TIME.test(d.end))) && TIME.test(s.reminder.time);

export function ScheduleEditor({ value, onChange, suggestCount }: { value: Schedule; onChange: (s: Schedule) => void; suggestCount: number }) {
  const t = useTheme();
  const setDay = (i: number, patch: Partial<Schedule['days'][number]>) =>
    onChange({ ...value, days: value.days.map((d, j) => (j === i ? { ...d, ...patch } : d)) });
  const toggleGym = (i: number) => {
    const has = value.gymDays.includes(i);
    onChange({ ...value, gymDaysCustom: true, gymDays: (has ? value.gymDays.filter((x) => x !== i) : [...value.gymDays, i]).sort() });
  };
  return (
    <View style={{ gap: t.space(3) }}>
      {value.days.map((d, i) => (
        <Card key={i}>
          <Text variant="h2">{DAY_NAMES[i]}</Text>
          <ChipRow>{TYPES.map((ty) => <Chip key={ty.id} label={ty.label} selected={d.type === ty.id} onPress={() => setDay(i, { type: ty.id })} />)}</ChipRow>
          {d.type !== 'off' ? (
            <View style={{ flexDirection: 'row', gap: t.space(3) }}>
              <View style={{ flex: 1 }}><TextField label={`${DAY_NAMES[i]} start`} value={d.start} onChangeText={(s) => setDay(i, { start: formatTime(s) })} keyboardType="number-pad" maxLength={5} placeholder="08:00" /></View>
              <View style={{ flex: 1 }}><TextField label={`${DAY_NAMES[i]} finish`} value={d.end} onChangeText={(s) => setDay(i, { end: formatTime(s) })} keyboardType="number-pad" maxLength={5} placeholder="17:00" /></View>
            </View>
          ) : null}
          {d.type === 'office' ? (
            <TextField label="Travel each way (minutes)" value={d.commuteMin ? String(d.commuteMin) : ''} onChangeText={(s) => setDay(i, { commuteMin: Number(s.replace(/\D/g, '')) || 0 })} keyboardType="number-pad" placeholder="0" />
          ) : null}
        </Card>
      ))}
      <Field label="When do you like to train?">
        <ChipRow>{PREFS.map((p) => <Chip key={p.id} label={p.label} selected={value.trainPref === p.id} onPress={() => onChange({ ...value, trainPref: p.id })} />)}</ChipRow>
      </Field>
      <Field label="Gym days" hint={`Your plan suits ${suggestCount} days a week. Tap days to change them.`}>
        <ChipRow>{DAY_NAMES.map((n, i) => <Chip key={n} label={n.slice(0, 3)} selected={value.gymDays.includes(i)} onPress={() => toggleGym(i)} />)}</ChipRow>
        <Button label="Suggest for me" variant="secondary" accessibilityLabel="Suggest gym days for me"
          onPress={() => onChange({ ...value, gymDaysCustom: false, gymDays: suggestGymDays(value.days, suggestCount) })} />
      </Field>
      {Platform.OS === 'android' || Platform.OS === 'ios' ? (
        <Field label="Gym-day reminder" hint="A notification on your gym days. Off unless you turn it on.">
          <ChipRow>
            <Chip label="On" selected={value.reminder.enabled} onPress={() => onChange({ ...value, reminder: { ...value.reminder, enabled: true } })} />
            <Chip label="Off" selected={!value.reminder.enabled} onPress={() => onChange({ ...value, reminder: { ...value.reminder, enabled: false } })} />
          </ChipRow>
          {value.reminder.enabled ? <TextField label="Remind me at" value={value.reminder.time} onChangeText={(s) => onChange({ ...value, reminder: { ...value.reminder, time: formatTime(s) } })} keyboardType="number-pad" maxLength={5} /> : null}
        </Field>
      ) : null}
    </View>
  );
}
