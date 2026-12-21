import { router } from 'expo-router';
import { useState } from 'react';

import { BUILDS, EXPERIENCE, bmi } from '@/domain/body';
import { INJURIES } from '@/domain/catalog';
import { daysPerWeek } from '@/domain/program';
import type { BuildId, Experience, InjuryId, Profile } from '@/domain/types';
import { useAppStore } from '@/state/useAppStore';
import { confirmRebuild } from './confirmRebuild';
import { bodyCheck } from '@/domain/bodycheck';
import { comebackWeek } from '@/domain/warmup';
import { unitsFor } from '@/ui/format';
import { Chip, ChipRow, Field, ListGroup, ListRow, NumberField, Screen, SectionHeader, Text, TextField } from '@/ui';

export function ProfileScreen() {
  const state = useAppStore();
  const { profile, settings, updateProfile } = state;
  const [today] = useState(() => new Date());
  const u = unitsFor(settings.units);
  if (!profile) return null;

  const changePlan = (patch: Partial<Pick<Profile, 'build' | 'experience'>>) => { updateProfile(patch); confirmRebuild(); };
  const toggleInjury = (i: InjuryId) =>
    updateProfile({ injuries: profile.injuries.includes(i) ? profile.injuries.filter((x) => x !== i) : [...profile.injuries, i] });

  return (
    <Screen title="You" big>
      {(() => {
        // BMI can't tell muscle from fat; show body fat once there's a tape measurement.
        const bf = bodyCheck(profile, state.bodyLogs).bodyFat;
        const days = state.schedule?.gymDays.length ?? daysPerWeek(profile.build, profile.experience);
        return (
          <Text muted>
            {u.weightText(profile.weightKg)} · {bf === null ? `BMI ${bmi(profile.weightKg, profile.heightCm)}` : `~${bf}% body fat`} · {days} gym days a week
          </Text>
        );
      })()}
      <ListGroup>
        <ListRow title="Body check" onPress={() => router.push('/body-check')} />
        <ListRow title="Your goal" onPress={() => router.push('/goal')} />
        <ListRow title="Your week" onPress={() => router.push('/schedule')} />
        <ListRow title="Your routine" onPress={() => router.push('/routine')} />
        <ListRow title="Gyms" value={String(state.gyms.length)} onPress={() => router.push('/gyms')} />
        <ListRow title="Settings" onPress={() => router.push('/settings')} />
      </ListGroup>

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
      <Field label="Easing back in" hint={comebackWeek(state.training.comeback, today.getTime()) ? `On: week ${comebackWeek(state.training.comeback, today.getTime())} of 2: lighter weights, then back to normal.` : 'Coming back after a break? Two lighter weeks so the first sessions don’t flatten you. Starts by itself after 14 days off.'}>
        <ChipRow>
          <Chip label="Ease me back in" selected={!!comebackWeek(state.training.comeback, today.getTime())} onPress={() => state.setComeback(!comebackWeek(state.training.comeback, today.getTime()), Date.now())} />
        </ChipRow>
      </Field>
    </Screen>
  );
}
