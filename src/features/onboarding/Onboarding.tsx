import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { BUILDS, EXPERIENCE, isAdult } from '@/domain/body';
import { BodyCheckForm, checkWith, type Tape } from '@/features/profile/BodyCheckForm';
import { daysPerWeek } from '@/domain/program';
import { defaultSchedule, suggestGymDays } from '@/domain/schedule';
import { ScheduleEditor, scheduleValid } from '../schedule/ScheduleEditor';
import { INJURIES } from '@/domain/catalog';
import type { BuildId, Experience, InjuryId, Profile, Sex } from '@/domain/types';
import { useAppStore } from '@/state/useAppStore';
import { unitsFor } from '@/ui/format';
import { Button, Card, Chip, ChipRow, Field, NumberField, Screen, Text, TextField, useTheme } from '@/ui';

export type Step = 'welcome' | 'you' | 'body' | 'health' | 'week' | 'check' | 'build';
const ORDER: Step[] = ['welcome', 'you', 'body', 'health', 'week', 'check', 'build'];

type Draft = Omit<Profile, 'heightCm' | 'weightKg' | 'build'> & { heightCm: number | null; weightKg: number | null; build: BuildId | null };
const blank: Draft = { name: '', dob: '', sex: 'male', heightCm: null, weightKg: null, experience: 'beginner', injuries: [], build: null, measuringEnabled: false };


/** Turns "19990615" or "1999-6-15" into "1999-06-15" as the user types. */
function formatDob(s: string): string {
  const d = s.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 4), d.slice(4, 6), d.slice(6, 8)].filter(Boolean).join('-');
}

export function Onboarding({ initialStep = 'welcome', initialDraft }: { initialStep?: Step; initialDraft?: Partial<Draft> }) {
  const t = useTheme();
  const units = useAppStore((s) => s.settings.units);
  const setUnits = useAppStore((s) => s.setUnits);
  const complete = useAppStore((s) => s.completeOnboarding);
  const loadFailed = useAppStore((s) => s.loadFailed);
  const u = unitsFor(units);
  const [step, setStep] = useState<Step>(initialStep);
  const [d, setD] = useState<Draft>({ ...blank, ...initialDraft });
  const [week, setWeek] = useState(defaultSchedule);
  const [tape, setTape] = useState<Tape>({});
  const [easeIn, setEaseIn] = useState(false);
  const addBodyLog = useAppStore((s) => s.addBodyLog);
  const setSchedule = useAppStore((s) => s.setSchedule);
  const generateRoutineFor = useAppStore((s) => s.generateRoutineFor);
  const patch = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const idx = ORDER.indexOf(step);
  const next = () => setStep(ORDER[idx + 1]);
  const back = idx > 0 ? () => setStep(ORDER[idx - 1]) : undefined;

  const dobComplete = /^\d{4}-\d{2}-\d{2}$/.test(d.dob);
  const tooYoung = dobComplete && !isAdult(d.dob, new Date());
  const bodyOk = d.heightCm !== null && d.weightKg !== null && d.heightCm > 100 && d.heightCm < 250 && d.weightKg > 30 && d.weightKg < 300;
  const asProfile = (): Profile => ({ ...d, heightCm: d.heightCm!, weightKg: d.weightKg!, build: d.build ?? 'general', name: d.name.trim() });
  const check = bodyOk ? checkWith(asProfile(), tape) : null;
  const suggested = check?.suggested ?? 'general';
  const measured = Object.values(tape).some(Boolean);

  const finish = () => {
    const build = d.build ?? suggested;
    complete({ ...asProfile(), build, measuringEnabled: d.measuringEnabled || measured });
    if (measured) addBodyLog({ cm: tape });
    if (easeIn) useAppStore.getState().setComeback(true);
    const count = daysPerWeek(build, d.experience);
    setSchedule(week.gymDays.length ? week : { ...week, gymDays: suggestGymDays(week.days, count) });
    generateRoutineFor('home');
    router.replace('/');
  };

  const footer = (label: string, onPress: () => void, disabled = false) => (
    <View style={{ flexDirection: 'row', gap: t.space(3) }}>
      {back ? <View style={{ flex: 1 }}><Button label="Back" variant="secondary" onPress={back} /></View> : null}
      <View style={{ flex: 2 }}><Button label={label} onPress={onPress} disabled={disabled} /></View>
    </View>
  );
  const progress = (
    <View style={{ flexDirection: 'row', gap: 6 }} accessibilityLabel={`Step ${idx + 1} of ${ORDER.length}`}>
      {ORDER.map((s, i) => (
        <View key={s} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= idx ? t.color.primary : t.color.surfaceRaised }} />
      ))}
    </View>
  );

  if (step === 'welcome') {
    return (
      <Screen footer={footer("Let's go", next)}>
        <View style={{ gap: t.space(4), paddingTop: t.space(12) }}>
          <Text variant="label" color={t.color.primary}>Gym Buddy</Text>
          <Text variant="display">Your training partner that actually knows you.</Text>
          <Text muted>A few quick questions so your workouts fit your body, your goal and your gym. Takes about a minute.</Text>
          {loadFailed ? (
            <Card highlight>
              <Text>We couldn’t read the training data saved on this phone, so we kept a copy aside instead of deleting it. If you have a backup file, restore it after setup in Profile → Backup.</Text>
            </Card>
          ) : null}
          <Card raised>
            <Text variant="caption" muted>
              Gym Buddy gives general fitness guidance, not medical advice. If you have a health condition, injury or haven’t exercised in a long time, check with a doctor first.
            </Text>
          </Card>
        </View>
      </Screen>
    );
  }

  if (step === 'you') {
    return (
      <Screen title="About you" subtitle={`Step ${idx + 1}`} footer={footer('Next', next, !d.name.trim() || !dobComplete || tooYoung)}>
        {progress}
        <TextField label="Your name" value={d.name} onChangeText={(name) => patch({ name })} placeholder="What should we call you?" autoCapitalize="words" />
        <TextField label="Date of birth" value={d.dob} onChangeText={(s) => patch({ dob: formatDob(s) })} placeholder="YYYY-MM-DD" keyboardType="number-pad" maxLength={10} />
        {tooYoung ? (
          <Card highlight><Text>Gym Buddy is for people aged 18 or older — training advice for teens needs a coach who can see you in person. Come back when you’re 18! 💪</Text></Card>
        ) : null}
      </Screen>
    );
  }

  if (step === 'body') {
    return (
      <Screen title="Your body" subtitle={`Step ${idx + 1}`} footer={footer('Next', next, !bodyOk)}>
        {progress}
        <Field label="Units">
          <ChipRow>
            <Chip label="kg / cm" selected={units === 'metric'} onPress={() => setUnits('metric')} />
            <Chip label="lb / in" selected={units === 'imperial'} onPress={() => setUnits('imperial')} />
          </ChipRow>
        </Field>
        <Field label="Sex" hint="Used for body-fat and calorie maths.">
          <ChipRow>
            {(['male', 'female'] as Sex[]).map((s) => <Chip key={s} label={s === 'male' ? 'Male' : 'Female'} selected={d.sex === s} onPress={() => patch({ sex: s })} />)}
          </ChipRow>
        </Field>
        <Field label={`Height (${u.length})`}>
          <NumberField value={u.toLength(d.heightCm)} onChange={(v) => patch({ heightCm: u.fromLength(v) })} step={1} unit={u.length} accessibilityLabel="Height" />
        </Field>
        <Field label={`Weight (${u.weight})`}>
          <NumberField value={u.toWeight(d.weightKg)} onChange={(v) => patch({ weightKg: u.fromWeight(v) })} step={0.5} unit={u.weight} accessibilityLabel="Body weight" />
        </Field>
        <Field label="Experience">
          <View style={{ gap: t.space(2) }}>
            {(Object.keys(EXPERIENCE) as Experience[]).map((e) => (
              <Chip key={e} label={EXPERIENCE[e]} selected={d.experience === e} onPress={() => patch({ experience: e })} />
            ))}
          </View>
        </Field>
      </Screen>
    );
  }

  if (step === 'health') {
    const toggle = (i: InjuryId) => patch({ injuries: d.injuries.includes(i) ? d.injuries.filter((x) => x !== i) : [...d.injuries, i] });
    return (
      <Screen title="Anything sore?" subtitle={`Step ${idx + 1}`} footer={footer('Next', next)}>
        {progress}
        <Text muted>Tick anything that’s injured or that you need to go easy on. We’ll skip exercises that load it.</Text>
        <ChipRow>
          <Chip label="Nothing — all good" selected={d.injuries.length === 0} onPress={() => patch({ injuries: [] })} />
          {(Object.keys(INJURIES) as InjuryId[]).map((i) => <Chip key={i} label={INJURIES[i]} selected={d.injuries.includes(i)} onPress={() => toggle(i)} />)}
        </ChipRow>
        <Field label="How active have you been lately?" hint="If it’s been a while, your first two weeks start lighter and build up.">
          <ChipRow>
            <Chip label="Training regularly" selected={!easeIn} onPress={() => setEaseIn(false)} />
            <Chip label="Haven’t trained in a while" selected={easeIn} onPress={() => setEaseIn(true)} />
          </ChipRow>
        </Field>
        <Field label="Track body measurements?" hint="Optional. Tape measurements show muscle growth better than the scale. You can change this later.">
          <ChipRow>
            <Chip label="Yes, I’ll measure" selected={d.measuringEnabled} onPress={() => patch({ measuringEnabled: true })} />
            <Chip label="Not now" selected={!d.measuringEnabled} onPress={() => patch({ measuringEnabled: false })} />
          </ChipRow>
        </Field>
      </Screen>
    );
  }

  if (step === 'week') {
    const count = daysPerWeek(d.build ?? suggested, d.experience);
    return (
      <Screen title="Your week" subtitle={`Step ${idx + 1}`} footer={footer('Next', next, !scheduleValid(week))}>
        {progress}
        <Text muted>How does a normal week look? We’ll pick gym days around it — tap “Suggest for me” or choose your own.</Text>
        <ScheduleEditor value={week} onChange={setWeek} suggestCount={count} />
      </Screen>
    );
  }

  if (step === 'check') {
    return (
      <Screen title="Body check" subtitle={`Step ${idx + 1} · optional`} footer={footer(measured ? 'Choose my build' : 'Skip for now', next)}>
        {progress}
        <Text muted>Grab a tape measure. Two quick measurements tell muscle from fat far better than BMI — a lean lifter and an out-of-shape person can have the same BMI.</Text>
        <BodyCheckForm profile={asProfile()} units={units} tape={tape} onChange={setTape} />
      </Screen>
    );
  }

  const chosen = d.build ?? suggested;
  return (
    <Screen title="Pick your build" subtitle={`Step ${idx + 1}`} footer={footer(`Start training${d.name ? `, ${d.name.trim()}` : ''}`, finish)}>
      {progress}
      <Text muted>What do you want training to do for you? You can change this any time.</Text>
      {(Object.keys(BUILDS) as BuildId[]).map((b) => (
        <Card key={b} onPress={() => patch({ build: b })} highlight={chosen === b} accessibilityLabel={BUILDS[b].name}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <Text variant="h2" style={{ flexShrink: 1 }}>{BUILDS[b].name}</Text>
            {b === suggested ? (
              <View style={{ backgroundColor: t.color.primary, borderRadius: t.radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}>
                <Text variant="caption" color={t.color.onPrimary} style={{ fontFamily: t.font.bodyBold }}>Suggested for you</Text>
              </View>
            ) : null}
          </View>
          <Text muted>{BUILDS[b].blurb}</Text>
        </Card>
      ))}
    </Screen>
  );
}
