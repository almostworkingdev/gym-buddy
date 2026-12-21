import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { nextRoutineDay } from '@/domain/schedule';
import type { Gym } from '@/domain/types';
import { suggestGym } from '@/services/location';
import { GuideCard } from './GuideCard';
import { IntensityPicker } from './IntensityPicker';

import { EQUIPMENT, getExercise } from '@/domain/catalog';
import { comebackWeek, warmupRoutine } from '@/domain/warmup';
import { View } from 'react-native';
import { startLifting } from './startLifting';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, Screen, SectionHeader, Text } from '@/ui';
import { ExercisePicker } from './ExercisePicker';
import { useAllGyms, useAvailableExercises } from './useGymContext';

export function WorkoutSetup() {
  const gyms = useAllGyms();
  const active = useAppStore((s) => s.active);
  const lastGymId = useAppStore((s) => s.sessions[0]?.gymId);
  const custom = useAppStore((s) => s.customExercises);
  const startSession = useAppStore((s) => s.startSession);
  const dispatch = useAppStore((s) => s.dispatchSession);
  const discard = useAppStore((s) => s.discardSession);
  const exercises = useAvailableExercises(active?.gymId);
  const routine = useAppStore((s) => s.routine);
  const startPlanned = useAppStore((s) => s.startPlannedSession);
  const [gymId, setGymId] = useState<string | null>(null);
  const [nearby, setNearby] = useState<Gym | null>(null);
  const [swaps, setSwaps] = useState<{ from: string; to: string }[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);
  const savedGyms = useAppStore((s) => s.gyms);
  const comeback = useAppStore((s) => s.training.comeback);
  const [now] = useState(() => Date.now());
  useEffect(() => {
    let live = true;
    if (savedGyms.some((g) => g.location)) void suggestGym(savedGyms).then((g) => { if (live) setNearby(g); });
    return () => { live = false; };
  }, [savedGyms]);

  if (!active && gymId) {
    const gymName = gyms.find((g) => g.id === gymId)?.name ?? 'Gym';
    return (
      <Screen title="How are you feeling?" subtitle={gymName} right={<Button label="Back" variant="ghost" onPress={() => setGymId(null)} />}>
        <IntensityPicker
          dayName={routine ? nextRoutineDay(routine).name : undefined}
          onPick={(i) => { const r = startPlanned(gymId, i, Date.now()); setSwaps(r.swaps); setSkipped(r.skipped); }}
          onFreestyle={() => startSession(gymId)}
        />
      </Screen>
    );
  }

  if (!active) {
    const preferred = nearby?.id ?? lastGymId;
    const ordered = [...gyms].sort((a, b) => (a.id === preferred ? -1 : b.id === preferred ? 1 : 0));
    return (
      <Screen title="Where are you training?" subtitle="New workout">
        {nearby ? (
          <Card highlight onPress={() => setGymId(nearby.id)} accessibilityLabel={`Looks like you're at ${nearby.name}`}>
            <Text variant="label" muted>Looks like you’re at</Text>
            <Text variant="h2">{nearby.name}</Text>
          </Card>
        ) : null}
        {ordered.map((g) => (
          <Card key={g.id} onPress={() => setGymId(g.id)} accessibilityLabel={g.name} highlight={!nearby && g.id === lastGymId}>
            <Text variant="h2">{g.name}</Text>
            <Text variant="caption" muted>
              {g.isHome ? 'Bodyweight & cardio only' : `${g.equipment.length} kinds of equipment`}{g.id === lastGymId ? ' · Last used' : ''}
            </Text>
          </Card>
        ))}
        <Button label="Add a gym" variant="ghost" onPress={() => router.push('/gyms/new')} />
      </Screen>
    );
  }

  const first = active.exercises[0];
  const ex = first ? getExercise(first.exerciseId, custom) : undefined;
  const gymName = gyms.find((g) => g.id === active.gymId)?.name ?? 'Gym';

  if (!ex) {
    return (
      <Screen title="First exercise" subtitle={gymName} right={<Button label="Cancel" variant="ghost" onPress={discard} />}>
        <Text muted>Pick what you’ll start with. The clock doesn’t start until you’re ready.</Text>
        <ExercisePicker exercises={exercises} onPick={(e) => dispatch({ type: 'addExercise', exerciseId: e.id, now: Date.now() })} />
      </Screen>
    );
  }

  const warmupMin = Math.round(warmupRoutine(active.exercises.map((l) => getExercise(l.exerciseId, custom)).filter((e) => !!e), comebackWeek(comeback, now) !== null)
    .reduce((a, s) => a + s.seconds, 0) / 60);
  return (
    <Screen
      title="Getting set up"
      subtitle={gymName}
      right={<Button label="Change" variant="ghost" onPress={() => dispatch({ type: 'removeExercise', logId: first.id })} />}
      footer={(
        <View style={{ gap: 8 }}>
          <Button label={`Warm up · about ${warmupMin} min`} size="lg" onPress={() => router.push('/workout/warmup')} accessibilityHint="Light moves for today’s exercises, then your first set" />
          <Button label="Skip warm-up, start lifting" variant="secondary" onPress={startLifting} accessibilityHint="Starts the workout clock" />
        </View>
      )}
    >
      <Text muted>Get your gear ready. The clock starts at your first working set.</Text>
      {active.plan?.comeback ? (
        <Card highlight>
          <Text variant="h2">Easing back in · week {active.plan.comeback} of 2</Text>
          <Text muted>{active.plan.comeback === 1 ? 'Lighter weights (about 60%) and one set fewer' : 'Weights at about 80%'} while your body gets used to training again. Normal from week 3.</Text>
        </Card>
      ) : null}
      {swaps.map((s) => (
        <Card key={s.from}>
          <Text variant="caption" muted>
            {getExercise(s.to, custom)?.name} instead of {getExercise(s.from, custom)?.name}: this gym doesn’t have the equipment.
          </Text>
        </Card>
      ))}
      {skipped.length ? (
        <Card><Text variant="caption" muted>Skipped, this gym can’t do: {skipped.map((id) => getExercise(id, custom)?.name ?? id).join(', ')}.</Text></Card>
      ) : null}
      {active.plan ? <Text variant="caption" muted>{active.exercises.length} exercises · {active.plan.plannedSets} sets planned</Text> : null}
      <Card raised>
        <Text variant="label" muted>First up</Text>
        <Text variant="h1">{ex.name}</Text>
        <GuideCard exercise={ex} />
      </Card>
      {ex.equipment.length > 0 ? (
        <>
          <SectionHeader title="You’ll need" />
          {ex.equipment.map((q) => (
            <Card key={q}>
              <Text variant="h2" style={{ fontSize: 16 }}>{EQUIPMENT[q].name}</Text>
              <Text variant="caption" muted>{EQUIPMENT[q].howTo.join(' ')}</Text>
            </Card>
          ))}
        </>
      ) : null}
    </Screen>
  );
}
