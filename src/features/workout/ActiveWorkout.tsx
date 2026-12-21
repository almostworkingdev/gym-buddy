import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { HOME_GYM, availableExercises, getExercise } from '@/domain/catalog';
import { intensityFactor, nextExtraExercise, roundLoad } from '@/domain/prescription';
import { BUILD_PARAMS, SLOTS, setsFor } from '@/domain/program';
import { isPaused, lastPerformance, trainingMs } from '@/domain/session';
import { useAppStore } from '@/state/useAppStore';
import { buzz } from '@/services/haptics';
import { restController, useRest } from '@/services/restController';
import { DEFAULT_REST_SEC, setRestAlert } from '@/services/restTimer';
import type { Exercise } from '@/domain/types';
import { GuideCard } from './GuideCard';
import { WarmupSets } from './WarmupSets';
import { platesText } from '@/domain/plates';
import { MachineTakenSheet } from './MachineTakenSheet';
import { clock, unitsFor } from '@/ui/format';
import { Button, Card, EmptyState, Screen, Text, useTheme } from '@/ui';
import { RestSheet } from './RestSheet';
import { SetHeader, SetRow } from './SetRow';

function confirm(title: string, body: string, action: string, onOk: () => void) {
  if (Platform.OS === 'web') { if (globalThis.confirm?.(`${title}\n\n${body}`) ?? true) onOk(); return; }
  Alert.alert(title, body, [{ text: 'Cancel', style: 'cancel' }, { text: action, style: 'destructive', onPress: onOk }]);
}

export function ActiveWorkout() {
  useKeepAwake();
  const t = useTheme();
  const active = useAppStore((s) => s.active);
  const history = useAppStore((s) => s.sessions);
  const custom = useAppStore((s) => s.customExercises);
  const units = useAppStore((s) => s.settings.units);
  const dispatch = useAppStore((s) => s.dispatchSession);
  const finishSession = useAppStore((s) => s.finishSession);
  const discard = useAppStore((s) => s.discardSession);
  const profile = useAppStore((s) => s.profile);
  const gyms = useAppStore((s) => s.gyms);
  const targets = useAppStore((s) => s.targets);
  const routine = useAppStore((s) => s.routine);
  const lowerTarget = useAppStore((s) => s.lowerExerciseTarget);
  const markWantedMore = useAppStore((s) => s.markWantedMore);
  const [taken, setTaken] = useState<string | null>(null);
  const [howTo, setHowTo] = useState<string | null>(null); // log id with the guide open
  const [platesFor, setPlatesFor] = useState<string | null>(null); // log id with the plate breakdown open
  const [restLen, setRestLen] = useState(0); // full length of the current rest, including +15s taps
  const savedRest = useAppStore((s) => s.settings.restSec) ?? {};
  const restAlert = useAppStore((s) => s.settings.restAlert ?? 'both');
  const setExerciseRest = useAppStore((s) => s.setExerciseRest);
  useEffect(() => { setRestAlert(restAlert); }, [restAlert]);
  const takeFact = useAppStore((s) => s.takeFact);
  const [restFacts, setRestFacts] = useState<Record<string, string>>({}); // one fact per exercise
  const [restFor, setRestFor] = useState<string | null>(null); // exercise whose rest fact is showing // log id with the machine-taken sheet open
  const [now, setNow] = useState(() => Date.now());
  const rest = useRest();
  const u = unitsFor(units);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const endRest = (cancel: boolean) => restController.stop({ cancel });

  if (!active) {
    return (
      <Screen title="Workout">
        <EmptyState icon="barbell-outline" title="No workout running" body="Start one from the home screen." action={<Button label="Go home" onPress={() => router.replace('/')} />} />
      </Screen>
    );
  }

  const paused = isPaused(active);
  const beginRest = (sec: number) => restController.start(sec);

  const intensity = active.plan?.intensity ?? 'medium';
  const restSec = profile ? BUILD_PARAMS[profile.build].restSec : DEFAULT_REST_SEC;
  const restLog = restFor ? active?.exercises.find((l) => l.id === restFor) : undefined;
  const restEx = restLog ? getExercise(restLog.exerciseId, custom) : undefined;
  const gym = gyms.find((g) => g.id === active.gymId) ?? HOME_GYM;
  const injuries = profile?.injuries ?? [];
  const inSession = new Set(active.exercises.map((l) => l.exerciseId));
  const firstLiftId = active.exercises.find((l) => getExercise(l.exerciseId, custom)?.kind === 'strength' && (l.sets[0]?.weightKg ?? 0) > 0)?.id;

  const swapOptions = (ex: Exercise): Exercise[] => {
    const here = new Set(availableExercises(gym, injuries, custom).map((e) => e.id));
    const slotPeers = Object.values(SLOTS).filter((s) => s.candidates.includes(ex.id)).flatMap((s) => s.candidates);
    const ids = [...new Set([...slotPeers, ...ex.alternatives])].filter((id) => id !== ex.id && here.has(id) && !inSession.has(id));
    return ids.map((id) => getExercise(id, custom)!).filter(Boolean).slice(0, 4);
  };

  const fillNewLog = (exerciseId: string) => {
    dispatch({ type: 'addExercise', exerciseId });
    const log = useAppStore.getState().active!.exercises.at(-1)!;
    const ex = getExercise(exerciseId, custom);
    const tg = targets[exerciseId];
    const reps = tg?.reps ?? (profile ? BUILD_PARAMS[profile.build].repTarget : 10);
    const working = ex?.kind === 'strength' ? tg?.weightKg ?? null : null;
    const n = profile ? setsFor(profile.build, profile.experience) : 3;
    for (let i = 1; i < n; i++) dispatch({ type: 'addSet', logId: log.id });
    const sets = useAppStore.getState().active!.exercises.at(-1)!.sets;
    sets.forEach((x, i) => {
      const weightKg = working === null ? null : roundLoad(working * intensityFactor(intensity, i, n));
      dispatch({ type: 'updateSet', logId: log.id, setId: x.id, patch: { weightKg, reps, target: { weightKg, reps } } });
    });
  };

  const stillGotMore = () => {
    const day = routine?.days.find((d) => d.id === active.plan?.routineDayId);
    const next = day ? nextExtraExercise(day, inSession, gym, injuries, custom) : null;
    markWantedMore();
    if (next) fillNewLog(next);
    else router.push('/workout/add-exercise');
  };

  const nothingTicked = !active.exercises.some((l) => l.sets.some((x) => x.done));
  const imDone = () => nothingTicked
    ? confirm('Nothing ticked yet', 'You haven’t ticked any sets, so there’s nothing to save. Discard this workout?', 'Discard', () => { void endRest(true); discard(); router.replace('/'); })
    : confirm('Done for today?', 'What you did is saved, and next time is planned around it.', 'I’m done', () => {
      void endRest(true);
      finishSession(Date.now(), { endedEarly: true });
      router.replace('/workout/summary');
    });

  const finish = () => nothingTicked
    ? confirm('Nothing ticked yet', 'You haven’t ticked any sets, so there’s nothing to save. Discard this workout?', 'Discard', () => { void endRest(true); discard(); router.replace('/'); })
    : confirm('Finish workout?', 'Everything you’ve ticked is saved.', 'Finish', () => {
      void endRest(true);
      finishSession(Date.now());
      router.replace('/workout/summary');
    });

  const header = (
    <Card raised>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View>
          <Text variant="label" muted>{paused ? 'Paused' : 'Training time'}</Text>
          <Text variant="display" color={paused ? t.color.warning : t.color.text} style={{ fontVariant: ['tabular-nums'] }}>
            {clock(trainingMs(active, now))}
          </Text>
        </View>
        <Button
          label={paused ? 'Resume' : 'Pause'} variant="secondary"
          onPress={() => dispatch({ type: paused ? 'resume' : 'pause', now: Date.now() })}
        />
      </View>
    </Card>
  );

  return (
    <Screen
      title="Workout"
      right={<Button label="Finish" onPress={finish} />}
      footer={rest ? (
        <RestSheet
          endsAt={rest.endsAt} totalMs={rest.totalMs}
          onAdd={(s) => { setRestLen((n) => n + s); void beginRest(Math.ceil((rest.endsAt - Date.now()) / 1000) + s); }}
          onSkip={() => void endRest(true)}
          onDone={() => void endRest(false)}
          fact={restFor ? restFacts[restFor] : undefined}
          vibrate={restAlert !== 'sound'}
          save={restEx ? { name: restEx.name, sec: restLen, savedSec: savedRest[restEx.id] ?? restSec, onSave: (sec) => setExerciseRest(restEx.id, sec) } : undefined}
        />
      ) : undefined}
    >
      {header}
      {active.exercises.map((log) => {
        const ex = getExercise(log.exerciseId, custom);
        if (!ex) return null;
        const last = lastPerformance(history, log.exerciseId);
        const lastText = last?.map((s) =>
          ex.kind === 'cardio'
            ? `${Math.round((s.durationSec ?? 0) / 60)} min${s.distanceKm ? ` · ${u.toDistance(s.distanceKm)?.toFixed(1)} ${u.distance}` : ''}`
            : `${s.weightKg !== null && ex.kind === 'strength' ? `${u.weightText(s.weightKg)} × ` : ''}${s.reps ?? '–'}`,
        ).join(', ');
        return (
          <Card key={log.id}>
            <View style={{ gap: 2 }}>
              <Text variant="h2">{ex.name}</Text>
              <Text variant="caption" muted>{lastText ? `Last time: ${lastText}` : ex.kind === 'cardio' ? 'First time: go at a pace you could still chat at' : ex.kind === 'bodyweight' ? 'First time: stop 2 reps before your form breaks' : 'First time: pick a weight you can do with good form'}</Text>
              {log.sets[0]?.target && ex.kind !== 'cardio' ? (
                <Text variant="caption" color={t.color.accent}>
                  Target: {log.sets[0].target.weightKg !== null ? `${u.weightText(log.sets[0].target.weightKg)} × ` : ''}{log.sets[0].target.reps} reps
                </Text>
              ) : null}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -8 }}>
              <Button label={howTo === log.id ? 'Hide how-to' : 'How to'} variant="ghost" accessibilityLabel={`How to do ${ex.name}`} onPress={() => setHowTo(howTo === log.id ? null : log.id)} />
              {ex.kind === 'strength' && ex.equipment.includes('barbell') ? <Button label="Plates" variant="ghost" accessibilityLabel={`Plates for ${ex.name}`} onPress={() => setPlatesFor(platesFor === log.id ? null : log.id)} /> : null}
              {ex.kind !== 'cardio' ? <Button label="Machine taken" variant="ghost" accessibilityLabel={`Machine taken for ${ex.name}`} onPress={() => setTaken(taken === log.id ? null : log.id)} /> : null}
              {targets[ex.id] && ex.kind !== 'cardio' ? <Button label="Too heavy" variant="ghost" accessibilityLabel={`Too heavy: lower ${ex.name}`} onPress={() => lowerTarget(ex.id)} /> : null}
              <Button label="Remove" variant="ghost" accessibilityLabel={`Remove ${ex.name}`} onPress={() => confirm(`Remove ${ex.name}?`, 'Its sets will be dropped from this workout.', 'Remove', () => dispatch({ type: 'removeExercise', logId: log.id }))} />
            </View>
            {log.id === firstLiftId && !log.sets.some((x) => x.done) ? <WarmupSets workingKg={log.sets[0]?.target?.weightKg ?? log.sets[0]?.weightKg ?? null} units={units} /> : null}
            {platesFor === log.id ? (() => {
              const kg = (log.sets.find((x) => !x.done) ?? log.sets[0])?.weightKg ?? null;
              return <Text accessibilityLiveRegion="polite">{kg === null ? 'Set a weight first.' : platesText(u.toWeight(kg)!, units)}</Text>;
            })() : null}
            {howTo === log.id ? <GuideCard exercise={ex} /> : null}
            {taken === log.id ? (
              <MachineTakenSheet
                exercise={ex}
                options={swapOptions(ex)}
                canMoveLater={active.exercises.findIndex((l) => l.id === log.id) < active.exercises.length - 1}
                onSwap={(id) => {
                  const working = getExercise(id, custom)?.kind === 'strength' ? targets[id]?.weightKg ?? null : null;
                  const n = log.sets.length;
                  const weights = log.sets.map((x, j) => ({ x, j })).filter(({ x }) => !x.done)
                    .map(({ j }) => (working === null ? null : roundLoad(working * intensityFactor(intensity, j, n))));
                  dispatch({ type: 'replaceExercise', logId: log.id, exerciseId: id, weightKg: working, weights });
                  setTaken(null);
                }}
                onLater={() => { dispatch({ type: 'moveExercise', logId: log.id, toIndex: active.exercises.findIndex((l) => l.id === log.id) + 1 }); setTaken(null); }}
                onWait={() => { if (!paused) dispatch({ type: 'pause', now: Date.now() }); setTaken(null); }}
                onClose={() => setTaken(null)}
              />
            ) : null}
            <SetHeader kind={ex.kind} units={units} />
            {log.sets.map((s, i) => (
              <SetRow
                key={s.id} index={i} set={s} kind={ex.kind} units={units}
                onChange={(patch) => dispatch({ type: 'updateSet', logId: log.id, setId: s.id, patch })}
                onRemove={() => dispatch({ type: 'removeSet', logId: log.id, setId: s.id })}
                onToggle={async () => {
                  const willBeDone = !s.done;
                  dispatch({ type: 'toggleSetDone', logId: log.id, setId: s.id, now: Date.now() });
                  if (willBeDone) {
                    buzz('setDone');
                    if (!restFacts[log.id]) {
                      const f = takeFact(ex.muscles.length ? ex.muscles : ['general']);
                      if (f) setRestFacts((m) => ({ ...m, [log.id]: f.text }));
                    }
                    setRestFor(log.id);
                    const sec = savedRest[ex.id] ?? restSec; // your saved rest for this exercise, else the plan's
                    setRestLen(sec);
                    await beginRest(sec);
                  }
                }}
              />
            ))}
            <Button label="+ Add set" variant="secondary" onPress={() => dispatch({ type: 'addSet', logId: log.id })} />
          </Card>
        );
      })}
      <View style={{ flexDirection: 'row', gap: t.space(3) }}>
        <View style={{ flex: 1 }}><Button label="I’ve still got more" variant="secondary" onPress={stillGotMore} /></View>
        <View style={{ flex: 1 }}><Button label="I’m done" variant="secondary" onPress={imDone} /></View>
      </View>
      <Button label="+ Add exercise" variant="ghost" onPress={() => router.push('/workout/add-exercise')} />
      <Button label="Discard workout" variant="danger" onPress={() => confirm('Discard this workout?', 'Nothing from this session will be saved.', 'Discard', () => { void endRest(true); discard(); router.replace('/'); })} />
    </Screen>
  );
}
