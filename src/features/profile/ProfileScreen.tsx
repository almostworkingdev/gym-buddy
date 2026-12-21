import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import Constants from 'expo-constants';
import { Alert, Linking, Platform, View } from 'react-native';

import { REPORT_EMAIL, SUPPORT_URL } from '@/config';
import { reportProblem } from '@/services/errorLog';

import { backupFileName, BACKUP_MESSAGES, parseBackup, serializeBackup } from '@/domain/backup';
import { BUILDS, EXPERIENCE, bmi } from '@/domain/body';
import { INJURIES } from '@/domain/catalog';
import { foodTargets } from '@/domain/nutrition';
import type { BuildId, Experience, InjuryId, Profile } from '@/domain/types';
import { exportBackupFile, pickBackupText } from '@/services/backupIO';
import { appData } from '@/state/store';
import { useAppStore } from '@/state/useAppStore';
import { SpeechModelSetting } from './SpeechModelSetting';
import { HealthConnectSetting } from './HealthConnectSetting';
import { confirmRebuild } from './confirmRebuild';
import { UpdateBanner } from '@/features/home/UpdateBanner';
import { bodyCheck } from '@/domain/bodycheck';
import { comebackWeek } from '@/domain/warmup';
import { unitsFor } from '@/ui/format';
import { Button, Card, Chip, ChipRow, Field, NumberField, Screen, SectionHeader, Text, TextField, useTheme } from '@/ui';

function notify(title: string, body: string) {
  if (Platform.OS === 'web') globalThis.alert?.(`${title}\n\n${body}`);
  else Alert.alert(title, body);
}

export function ProfileScreen() {
  const t = useTheme();
  const state = useAppStore();
  const { profile, settings, updateProfile, setUnits, setTheme, replaceAll } = state;
  const [today] = useState(() => new Date());
  const [checking, setChecking] = useState(0);
  const [noUpdate, setNoUpdate] = useState(false);
  const upToDate = useCallback(() => setNoUpdate(true), []);
  const u = unitsFor(settings.units);
  const [busy, setBusy] = useState(false);
  if (!profile) return null;
  const targets = foodTargets(profile, 0, state.food.targets, today);

  const changePlan = (patch: Partial<Pick<Profile, 'build' | 'experience'>>) => { updateProfile(patch); confirmRebuild(); };
  const toggleInjury = (i: InjuryId) =>
    updateProfile({ injuries: profile.injuries.includes(i) ? profile.injuries.filter((x) => x !== i) : [...profile.injuries, i] });

  const doExport = async () => {
    setBusy(true);
    try {
      const data = appData(state);
      await exportBackupFile(backupFileName(new Date()), serializeBackup(data, new Date()));
      state.markBackedUp(Date.now());
    } catch {
      notify('Backup failed', 'Something went wrong saving the file. Please try again.');
    } finally { setBusy(false); }
  };

  const doImport = async () => {
    let text: string | null;
    try { text = await pickBackupText(); } catch { notify('Couldn’t restore', BACKUP_MESSAGES.not_json); return; }
    if (text === null) return;
    const r = parseBackup(text);
    if (!r.ok) { notify('Couldn’t restore', BACKUP_MESSAGES[r.reason]); return; }
    // Older backups have no fact history: keep this phone's so facts don't start repeating.
    const data = r.data.facts.seen.length ? r.data : { ...r.data, facts: state.facts };
    const apply = () => { replaceAll(data); notify('Restored', 'All your training data is back.'); };
    if (Platform.OS === 'web') { if (globalThis.confirm?.('Restore this backup? It replaces everything on this device.') ?? true) apply(); return; }
    Alert.alert('Restore this backup?', 'This replaces everything on this phone with the backup.', [
      { text: 'Cancel', style: 'cancel' }, { text: 'Restore', style: 'destructive', onPress: apply },
    ]);
  };

  return (
    <Screen title={profile.name || 'Profile'} subtitle="Profile">
      <Card raised>
        <View style={{ flexDirection: 'row', gap: t.space(6) }}>
          <View><Text variant="caption" muted>Weight</Text><Text variant="h2">{u.weightText(profile.weightKg)}</Text></View>
          {(() => {
            // BMI can't tell muscle from fat; show body fat once there's a tape measurement.
            const bf = bodyCheck(profile, state.bodyLogs).bodyFat;
            return bf === null
              ? <View><Text variant="caption" muted>BMI (rough)</Text><Text variant="h2">{bmi(profile.weightKg, profile.heightCm)}</Text></View>
              : <View><Text variant="caption" muted>Body fat</Text><Text variant="h2">~{bf}%</Text></View>;
          })()}
          <View style={{ flex: 1 }}><Text variant="caption" muted>Build</Text><Text variant="h2" numberOfLines={1}>{BUILDS[profile.build].name}</Text></View>
        </View>
      </Card>

      {(() => {
        const c = bodyCheck(profile, state.bodyLogs);
        return (
          <Card onPress={() => router.push('/body-check')} accessibilityLabel="Body check">
            <Text variant="label" muted>Your build (estimate)</Text>
            {c.rough
              ? <Text>Rough read from BMI only. Tap to add a waist and neck measurement for a real read.</Text>
              : <Text>Body fat ~{c.bodyFat}% · muscle (FFMI) {c.ffmi}{c.waistToHeight !== null ? ` · waist/height ${c.waistToHeight}` : ''}</Text>}
            <Text variant="caption" muted>Body check →</Text>
          </Card>
        );
      })()}

      <SectionHeader title="You" />
      <TextField label="Name" value={profile.name} onChangeText={(name) => updateProfile({ name })} />
      <Field label={`Body weight (${u.weight})`}>
        <NumberField value={u.toWeight(profile.weightKg)} onChange={(v) => v !== null && v > 0 && updateProfile({ weightKg: u.fromWeight(v)! })} step={0.5} unit={u.weight} accessibilityLabel="Body weight" />
      </Field>
      <Field label={`Height (${u.length})`}>
        <NumberField value={u.toLength(profile.heightCm)} onChange={(v) => v !== null && v > 0 && updateProfile({ heightCm: u.fromLength(v)! })} step={1} unit={u.length} accessibilityLabel="Height" />
      </Field>
      <Field label="Build">
        <ChipRow>{(Object.keys(BUILDS) as BuildId[]).map((b) => <Chip key={b} label={BUILDS[b].name} selected={profile.build === b} onPress={() => profile.build !== b && changePlan({ build: b })} />)}</ChipRow>
      </Field>
      <Field label="Experience">
        <ChipRow>{(Object.keys(EXPERIENCE) as Experience[]).map((e) => <Chip key={e} label={EXPERIENCE[e]} selected={profile.experience === e} onPress={() => profile.experience !== e && changePlan({ experience: e })} />)}</ChipRow>
      </Field>
      <Field label="Go easy on">
        <ChipRow>{(Object.keys(INJURIES) as InjuryId[]).map((i) => <Chip key={i} label={INJURIES[i]} selected={profile.injuries.includes(i)} onPress={() => toggleInjury(i)} />)}</ChipRow>
      </Field>
      <Field label="Body measurements">
        <ChipRow>
          <Chip label="Track them" selected={profile.measuringEnabled} onPress={() => updateProfile({ measuringEnabled: true })} />
          <Chip label="Off" selected={!profile.measuringEnabled} onPress={() => updateProfile({ measuringEnabled: false })} />
        </ChipRow>
      </Field>

      <SectionHeader title="Training" />
      <Button label="Your week" variant="secondary" onPress={() => router.push('/schedule')} />
      <Button label="Your routine" variant="secondary" onPress={() => router.push('/routine')} />
      <Field label="Easing back in" hint={comebackWeek(state.training.comeback, today.getTime()) ? `On: week ${comebackWeek(state.training.comeback, today.getTime())} of 2: lighter weights, then back to normal.` : 'Coming back after a break? Two lighter weeks so the first sessions don’t flatten you. Starts by itself after 14 days off.'}>
        <ChipRow>
          <Chip label="Ease me back in" selected={!!comebackWeek(state.training.comeback, today.getTime())} onPress={() => state.setComeback(!comebackWeek(state.training.comeback, today.getTime()), Date.now())} />
        </ChipRow>
      </Field>
      <Field label="Rest timer alert" hint={Object.keys(settings.restSec ?? {}).length ? `${Object.keys(settings.restSec ?? {}).length} exercise(s) have their own rest time. Set one from the rest timer.` : 'Tip: on the rest timer you can keep a rest length for each exercise.'}>
        <ChipRow>
          <Chip label="Sound + vibrate" selected={(settings.restAlert ?? 'both') === 'both'} onPress={() => state.setRestAlert('both')} />
          <Chip label="Vibrate only" selected={settings.restAlert === 'vibrate'} onPress={() => state.setRestAlert('vibrate')} />
          <Chip label="Sound only" selected={settings.restAlert === 'sound'} onPress={() => state.setRestAlert('sound')} />
        </ChipRow>
        {Object.keys(settings.restSec ?? {}).length ? <Button label="Forget my rest times" variant="ghost" onPress={() => Object.keys(settings.restSec ?? {}).forEach((id) => state.setExerciseRest(id, null))} /> : null}
      </Field>
      <Field label="Check-in">
        <ChipRow>
          <Chip label="Every week" selected={(settings.checkInDays ?? 7) === 7} onPress={() => state.setCheckInDays(7)} />
          <Chip label="Every 2 weeks" selected={settings.checkInDays === 14} onPress={() => state.setCheckInDays(14)} />
        </ChipRow>
      </Field>
      <SectionHeader title="Food" />
      <Field label="Daily protein target (g)" hint={state.food.targets?.protein ? 'Your own number' : 'Automatic: from your weight and goal'}>
        <NumberField value={targets.protein} onChange={(v) => v !== null && v > 0 && state.setFoodTargets({ ...state.food.targets, protein: Math.round(v) })} step={5} unit="g" accessibilityLabel="Daily protein target" />
      </Field>
      <Field label="Daily calories before exercise (estimate)" hint={state.food.targets?.kcal ? 'Your own number. Calories you burn are still added each day.' : 'Automatic: from your body and goal. Calories you burn are added each day.'}>
        <NumberField value={targets.kcal} onChange={(v) => v !== null && v > 0 && state.setFoodTargets({ ...state.food.targets, kcal: Math.round(v) })} step={50} unit="kcal" accessibilityLabel="Daily calorie target" />
      </Field>
      {state.food.targets?.protein || state.food.targets?.kcal ? <Button label="Use automatic targets" variant="ghost" onPress={() => state.setFoodTargets({})} /> : null}
      <HealthConnectSetting />
      <SpeechModelSetting />
      <SectionHeader title="Gyms" />
      <Button label={`Manage gyms (${state.gyms.length})`} variant="secondary" onPress={() => router.push('/gyms')} />

      <SectionHeader title="App" />
      <Field label="Units">
        <ChipRow>
          <Chip label="kg / cm" selected={settings.units === 'metric'} onPress={() => setUnits('metric')} />
          <Chip label="lb / in" selected={settings.units === 'imperial'} onPress={() => setUnits('imperial')} />
        </ChipRow>
      </Field>
      <Field label="Theme">
        <ChipRow>
          {(['dark', 'light', 'system'] as const).map((m) => <Chip key={m} label={m[0].toUpperCase() + m.slice(1)} selected={settings.theme === m} onPress={() => setTheme(m)} />)}
        </ChipRow>
      </Field>

      <SectionHeader title="Backup" />
      <Card>
        <Text>Your data lives only on this phone. Save a backup file somewhere safe (Google Drive, WhatsApp to yourself…) so a new phone doesn’t mean starting over.</Text>
        <Button label="Export backup" onPress={doExport} loading={busy} />
        <Button label="Restore from backup" variant="secondary" onPress={doImport} />
      </Card>
      <SectionHeader title="About" />
      {SUPPORT_URL ? (
        <Button label="Support Gym Buddy" variant="secondary" onPress={() => void Linking.openURL(SUPPORT_URL)}
          accessibilityHint="Opens the developer's donation page. Gym Buddy stays free either way." />
      ) : null}
      {REPORT_EMAIL ? <Button label="Report a problem" variant="secondary" onPress={() => void reportProblem().catch(() => notify('No email app', `Email ${REPORT_EMAIL} and say what happened.`))} accessibilityHint="Opens your email app with the app and phone details filled in. Nothing is sent unless you tap send." /> : null}
      <Button label="Privacy policy" variant="ghost" onPress={() => router.push('/privacy')} />
      <Text variant="caption" muted style={{ textAlign: 'center', marginTop: t.space(2) }}>
        Version {Constants.expoConfig?.version ?? ''} · free forever · general fitness guidance, not medical advice.
      </Text>
      {Platform.OS === 'android' ? (checking
        ? <><UpdateBanner key={checking} force onNone={upToDate} />{noUpdate ? <Text muted style={{ textAlign: 'center' }}>You’re on the newest version.</Text> : null}</>
        : <Button label="Check for updates" variant="ghost" onPress={() => setChecking(Date.now())} />) : null}
      <Text variant="caption" muted style={{ textAlign: 'center' }}>
        Barcode food data from Open Food Facts (openfoodfacts.org), available under the Open Database License. Built-in food values are estimates. Text in screenshots and videos is read with Google ML Kit on your phone. Optional speech model: Whisper by OpenAI via whisper.cpp (MIT licence).
      </Text>
    </Screen>
  );
}
