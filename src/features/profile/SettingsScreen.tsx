import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import Constants from 'expo-constants';
import { Alert, Linking, Platform } from 'react-native';

import { REPORT_EMAIL, SUPPORT_URL } from '@/config';
import { reportProblem } from '@/services/errorLog';
import { backupFileName, BACKUP_MESSAGES, parseBackup, serializeBackup } from '@/domain/backup';
import { foodTargets } from '@/domain/nutrition';
import { exportBackupFile, pickBackupText } from '@/services/backupIO';
import { appData } from '@/state/store';
import { useAppStore } from '@/state/useAppStore';
import { SpeechModelSetting } from './SpeechModelSetting';
import { HealthConnectSetting } from './HealthConnectSetting';
import { UpdateBanner } from '@/features/home/UpdateBanner';
import { Button, Card, Chip, ChipRow, Field, NumberField, Screen, SectionHeader, Text, useTheme } from '@/ui';

function notify(title: string, body: string) {
  if (Platform.OS === 'web') globalThis.alert?.(`${title}\n\n${body}`);
  else Alert.alert(title, body);
}

/** App settings, moved out of You: rest alerts, food targets, units, theme, backup, about. */
export function SettingsScreen() {
  const t = useTheme();
  const state = useAppStore();
  const { profile, settings, setUnits, setTheme, replaceAll } = state;
  const [today] = useState(() => new Date());
  const [checking, setChecking] = useState(0);
  const [noUpdate, setNoUpdate] = useState(false);
  const upToDate = useCallback(() => setNoUpdate(true), []);
  const [busy, setBusy] = useState(false);
  if (!profile) return null;
  const targets = foodTargets(profile, 0, state.food.targets, today);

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
    <Screen title="Settings" right={<Button label="Close" variant="ghost" onPress={() => router.back()} />}>
      <SectionHeader title="Training" />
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
