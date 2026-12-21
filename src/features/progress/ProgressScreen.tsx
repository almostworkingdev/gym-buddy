import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Platform, View } from 'react-native';

import { getExercise } from '@/domain/catalog';
import { measureSeries, navyBodyFat, strengthSeries, weekStreak, weightChange, weightSeries } from '@/domain/progress';
import { summarizeSession } from '@/domain/session';
import type { MeasureKey } from '@/domain/types';
import { parseDecimal } from '@/domain/units';
import { deletePhoto, photoExists, takeOrPickPhoto } from '@/services/photos';
import { useAppStore } from '@/state/useAppStore';
import { unitsFor } from '@/ui/format';
import { Button, Card, Chip, ChipRow, LineChart, ListRow, Screen, SectionHeader, StatTile, Text, TextField, useTheme } from '@/ui';

export const MEASURES: { key: MeasureKey; label: string }[] = [
  { key: 'waist', label: 'Waist' }, { key: 'chest', label: 'Chest' }, { key: 'arm', label: 'Arm' },
  { key: 'thigh', label: 'Thigh' }, { key: 'neck', label: 'Neck' }, { key: 'hips', label: 'Hips' },
];

export function ProgressScreen() {
  const t = useTheme();
  const s = useAppStore();
  const u = unitsFor(s.settings.units);
  const [weightText, setWeightText] = useState('');
  const [measure, setMeasure] = useState<MeasureKey>('waist');
  const [picked, setPicked] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  if (!s.profile) return null;

  const signed = (kg: number | null) => (kg === null ? '—' : `${kg > 0 ? '+' : ''}${u.weightText(kg)}`);
  const week = signed(weightChange(s.bodyLogs, 7, now));
  const month = signed(weightChange(s.bodyLogs, 30, now));
  const latestCm = Object.fromEntries(MEASURES.map(({ key }) => [key, measureSeries(s.bodyLogs, key).at(-1)?.v]));
  const bodyFat = navyBodyFat(s.profile.sex, s.profile.heightCm, latestCm);
  const photos = s.bodyLogs.filter((l) => l.photo && photoExists(l.photo)).reverse(); // oldest first
  const strengthIds = [...new Set(s.sessions.flatMap((x) => x.exercises.map((l) => l.exerciseId)))]
    .filter((id) => getExercise(id, s.customExercises)?.kind === 'strength');
  const exId = picked ?? strengthIds[0];
  const series = exId ? strengthSeries(s.sessions, exId) : [];
  const totalKg = s.sessions.reduce((a, x) => a + summarizeSession(x, [], x.finishedAt ?? 0).volumeKg, 0);

  const logWeight = () => {
    const v = parseDecimal(weightText);
    if (v === null || v <= 0) return;
    s.addBodyLog({ weightKg: u.fromWeight(v)! });
    setWeightText('');
  };
  const remove = (id: string, photo?: string) => {
    const go = () => { if (photo) deletePhoto(photo); s.deleteBodyLog(id); };
    if (Platform.OS === 'web') { if (globalThis.confirm?.('Delete this entry?') ?? true) go(); return; }
    Alert.alert('Delete this entry?', photo ? 'The photo is deleted from this phone.' : 'This can’t be undone.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: go }]);
  };
  const recent = s.bodyLogs.filter((l) => l.weightKg || l.photo || l.cm).slice(0, 8);
  const addPhoto = async (src: 'camera' | 'library') => {
    const uri = await takeOrPickPhoto(src).catch((e: Error) => {
      if (e.message === 'camera-denied') {
        Alert.alert('Camera blocked', 'Allow camera access for Gym Buddy in your phone’s Settings → Apps → Gym Buddy → Permissions.');
      }
      return null;
    });
    if (uri) s.addBodyLog({ photo: uri });
  };

  return (
    <Screen title="Progress" subtitle={`${s.sessions.length} workouts`}>
      <View style={{ flexDirection: 'row', gap: t.space(3) }}>
        <StatTile label="Week streak" value={String(weekStreak(s.sessions, s.schedule?.gymDays.length || 3, now))} delta="weeks on target" tone="primary" />
        <StatTile label="Lifted" value={u.volume(totalKg)} delta="all time" />
      </View>
      <ListRow title="History" detail="Every workout you’ve logged" onPress={() => router.push('/history')} />

      <SectionHeader title="Body weight" />
      <Card>
        <LineChart points={weightSeries(s.bodyLogs).map((p) => u.toWeight(p.v)!)} label={`Body weight over time in ${u.weight}`} />
        <View style={{ flexDirection: 'row', gap: t.space(6) }}>
          <View accessible accessibilityLabel={`Change this week: ${week}`}><Text variant="caption" muted>This week</Text><Text>{week}</Text></View>
          <View accessible accessibilityLabel={`Change this month: ${month}`}><Text variant="caption" muted>This month</Text><Text>{month}</Text></View>
        </View>
        <View style={{ flexDirection: 'row', gap: t.space(3), alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}><TextField label="New weight" value={weightText} onChangeText={setWeightText} keyboardType="decimal-pad" placeholder={u.weight} /></View>
          <Button label="Log weight" onPress={logWeight} disabled={!parseDecimal(weightText)} />
        </View>
      </Card>

      {s.profile.measuringEnabled ? (
        <>
          <SectionHeader title="Body" action={<Button label="Log measurements" variant="ghost" onPress={() => router.push('/check-in')} />} />
          <Card>
            <Text variant="caption" muted>Estimated body fat (US Navy method)</Text>
            <Text variant="number" color={t.color.accent}>{bodyFat === null ? '—' : `${bodyFat}%`}</Text>
            {bodyFat === null ? <Text variant="caption" muted>Needs waist and neck{s.profile.sex === 'female' ? ' and hips' : ''}.</Text> : null}
            <ChipRow>{MEASURES.map((m) => <Chip key={m.key} label={m.label} selected={measure === m.key} onPress={() => setMeasure(m.key)} />)}</ChipRow>
            <LineChart points={measureSeries(s.bodyLogs, measure).map((p) => u.toLength(p.v)!)} label={`${measure} over time in ${u.length}`} color={t.color.primary} />
          </Card>
        </>
      ) : null}

      <SectionHeader title="Photos" />
      {Platform.OS === 'web' ? <Card><Text muted>Progress photos are in the Android app for now. Browsers can’t keep them safely.</Text></Card> : (
      <Card>
        {photos.length > 0 ? (
          <View style={{ flexDirection: 'row', gap: t.space(2) }}>
            {[photos[0], ...(photos.length > 1 ? [photos.at(-1)!] : [])].map((p, i) => (
              <View key={p.id} style={{ flex: 1, gap: 4 }}>
                <Image source={{ uri: p.photo }} accessibilityLabel={`Progress photo ${i === 0 ? 'first' : 'latest'}`} style={{ aspectRatio: 3 / 4, borderRadius: t.radius.md }} />
                <Text variant="caption" muted>{i === 0 ? 'First' : 'Latest'} · {new Date(p.at).toLocaleDateString()}</Text>
              </View>
            ))}
          </View>
        ) : <Text muted>Before-and-after photos show change the scale misses.</Text>}
        <View style={{ flexDirection: 'row', gap: t.space(3) }}>
          <View style={{ flex: 1 }}><Button label="Take photo" variant="secondary" onPress={() => void addPhoto('camera')} /></View>
          <View style={{ flex: 1 }}><Button label="Choose photo" variant="secondary" onPress={() => void addPhoto('library')} /></View>
        </View>
        <Text variant="caption" muted>Photos stay on this phone and aren’t in backups.</Text>
      </Card>)}

      {recent.length ? (
        <>
          <SectionHeader title="Recent entries" />
          <Card>
            {recent.map((l) => {
              const what = [l.weightKg ? u.weightText(l.weightKg) : null, l.cm ? 'measurements' : null, l.photo ? 'photo' : null].filter(Boolean).join(' · ');
              const when = new Date(l.at).toLocaleDateString();
              return (
                <View key={l.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text>{when} · {what}</Text>
                  <Button label="Delete" variant="ghost" accessibilityLabel={`Delete entry ${when} ${what}`} onPress={() => remove(l.id, l.photo)} />
                </View>
              );
            })}
          </Card>
        </>
      ) : null}

      <SectionHeader title="Strength" />
      <Card>
        {strengthIds.length === 0 ? <Text muted>Finish a workout with weights to see your strength trend.</Text> : (
          <>
            <ChipRow>{strengthIds.slice(0, 12).map((id) => <Chip key={id} label={getExercise(id, s.customExercises)!.name} selected={id === exId} onPress={() => setPicked(id)} />)}</ChipRow>
            <Text variant="caption" muted>Estimated 1-rep max</Text>
            <LineChart points={series.map((p) => u.toWeight(p.v)!)} label={`Estimated 1-rep max over time in ${u.weight}`} color={t.color.success} />
            {series.length ? <Text>Best: {u.weightText(Math.max(...series.map((p) => p.v)))} (est. 1RM)</Text> : null}
          </>
        )}
      </Card>
    </Screen>
  );
}
