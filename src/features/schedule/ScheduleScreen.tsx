import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform } from 'react-native';

import { daysPerWeek } from '@/domain/program';
import { defaultSchedule, suggestGymDays } from '@/domain/schedule';
import { useAppStore } from '@/state/useAppStore';
import { Button, Screen, Text } from '@/ui';
import { ScheduleEditor, scheduleValid } from './ScheduleEditor';
import { preferredGymId } from './preferredGym';

export function ScheduleScreen() {
  const saved = useAppStore((s) => s.schedule);
  const profile = useAppStore((s) => s.profile);
  const setSchedule = useAppStore((s) => s.setSchedule);
  const hasRoutine = useAppStore((s) => s.routine !== null);
  const generateRoutineFor = useAppStore((s) => s.generateRoutineFor);
  const [draft, setDraft] = useState(() => saved ?? defaultSchedule());
  const count = profile ? daysPerWeek(profile.build, profile.experience) : 3;
  const valid = scheduleValid(draft);

  const save = async () => {
    let toSave = draft.gymDays.length === 0 && !draft.gymDaysCustom ? { ...draft, gymDays: suggestGymDays(draft.days, count) } : draft;
    if (draft.reminder.enabled && Platform.OS !== 'web') {
      const perm = await Notifications.requestPermissionsAsync().catch(() => ({ granted: false }));
      if (!perm.granted) toSave = { ...toSave, reminder: { ...toSave.reminder, enabled: false } };
    }
    setSchedule(toSave);
    if (!hasRoutine) generateRoutineFor(preferredGymId(useAppStore.getState()));
    router.back();
  };

  return (
    <Screen title="Your week" subtitle="Schedule" right={<Button label="Close" variant="ghost" onPress={() => router.back()} />}
      footer={<Button label="Save my week" size="lg" onPress={() => void save()} disabled={!valid} />}>
      <Text muted>Tell us how your week looks and we’ll fit training around it.</Text>
      <ScheduleEditor value={draft} onChange={setDraft} suggestCount={count} />
      {!valid ? <Text variant="caption" muted>Times look like 08:00 or 17:30.</Text> : null}
    </Screen>
  );
}
