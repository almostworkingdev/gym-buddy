import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, View } from 'react-native';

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
import { needsWarmup } from '@/domain/warmup';
import { MachineTakenSheet } from './MachineTakenSheet';
import { clock, unitsFor } from '@/ui/format';
import { Button, EmptyState, ListGroup, ListRow, Screen, Text, useTheme } from '@/ui';
import { currentLogId } from './current';
import { ExerciseMenu } from './ExerciseMenu';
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
  const [chosen, setChosen] = useState<string | null>(null); // exercise the person opened from Up next
  const [menuFor, setMenuFor] = useState<string | null>(null); // log id with the ⋯ menu open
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
  const todays = active.exercises.map((l) => getExercise(l.exerciseId, custom) ?? { kind: 'cardio' as const, muscles: [] });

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

  const currentId = currentLogId(active.exercises, chosen);
  const dayName = routine?.days.find((d) => d.id === active.plan?.routineDayId)?.name ?? 'Workout';
  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space(2) }}>
      <Text muted style={{ flex: 1, fontVariant: ['tabular-nums'] }} numberOfLines={1}
        color={paused ? t.color.warning : undefined}>
        {dayName} · {paused ? 'Paused ' : ''}{clock(trainingMs(active, now))}
      </Text>
      <Button label={paused ? 'Resume' : 'Pause'} variant="secondary" onPress={() => dispatch({ type: paused ? 'resume' : 'pause', now: Date.now() })} />
      <Button label="Finish" variant="secondary" onPress={finish} />
    </View>
  );

  const lastTextFor = (exerciseId: string, ex: Exercise) => lastPerformance(history, exerciseId)?.map((s) =>
    ex.kind === 'cardio'
      ? `${Math.round((s.durationSec ?? 0) / 60)} min${s.distanceKm ? ` · ${u.toDistance(s.distanceKm)?.toFixed(1)} ${u.distance}` : ''}`
      : `${s.weightKg !== null && ex.kind === 'strength' ? `${u.weightText(s.weightKg)} × ` : ''}${s.reps ?? '–'}`,
  ).join(', ');

  const openExercise = (() => {
    const index = active.exercises.findIndex((l) => l.id === currentId);
    const log = active.exercises[index];
    const ex = log ? getExercise(log.exerciseId, custom) : undefined;
    if (!log || !ex) return null;
    const lastText = lastTextFor(log.exerciseId, ex);
    const nextSetId = log.sets.find((x) => !x.done)?.id;
    // "Do something else first" moves this exercise past the next one that still has sets to do.
    const laterIndex = active.exercises.findIndex((l, j) => j > index && l.sets.some((x) => !x.done));
    const close = (f: () => void) => () => { setMenuFor(null); f(); };
    const menu = [
      { label: howTo === log.id ? 'Hide how-to' : 'How to', accessibilityLabel: `How to do ${ex.name}`, onPress: close(() => setHowTo(howTo === log.id ? null : log.id)) },
      ...(ex.kind === 'strength' && ex.equipment.includes('barbell') ? [{ label: 'Plates', accessibilityLabel: `Plates for ${ex.name}`, onPress: close(() => setPlatesFor(platesFor === log.id ? null : log.id)) }] : []),
      ...(ex.kind !== 'cardio' ? [{ label: 'Machine taken', accessibilityLabel: `Machine taken for ${ex.name}`, onPress: close(() => setTaken(taken === log.id ? null : log.id)) }] : []),
      ...(targets[ex.id] && ex.kind !== 'cardio' ? [{ label: 'Too heavy', accessibilityLabel: `Too heavy: lower ${ex.name}`, onPress: close(() => lowerTarget(ex.id)) }] : []),
      { label: 'Remove', accessibilityLabel: `Remove ${ex.name}`, onPress: close(() => confirm(`Remove ${ex.name}?`, 'Its sets will be dropped from this workout.', 'Remove', () => dispatch({ type: 'removeExercise', logId: log.id }))) },
    ];
    return (
      <View style={{ gap: t.space(3) }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: t.space(2) }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="h1" accessibilityRole="header">{ex.name}</Text>
            <Text variant="caption" muted>Exercise {index + 1} of {active.exercises.length}{lastText ? ` · last time ${lastText}` : ''}</Text>
            {!lastText ? <Text variant="caption" muted>{ex.kind === 'cardio' ? 'First time: go at a pace you could still chat at' : ex.kind === 'bodyweight' ? 'First time: stop 2 reps before your form breaks' : 'First time: pick a weight you can do with good form'}</Text> : null}
            {log.sets[0]?.target && ex.kind !== 'cardio' ? (
              <Text variant="caption" muted>
                Target: {log.sets[0].target.weightKg !== null ? `${u.weightText(log.sets[0].target.weightKg)} × ` : ''}{log.sets[0].target.reps} reps
              </Text>
            ) : null}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`More for ${ex.name}`} onPress={() => setMenuFor(menuFor === log.id ? null : log.id)}
            style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: t.color.border, alignItems: 'center', justifyContent: 'center' }}>
            <Text variant="h2" muted>⋯</Text>
          </Pressable>
        </View>
        {menuFor === log.id ? <ExerciseMenu items={menu} /> : null}
        {needsWarmup(todays, index) && !log.sets.some((x) => x.done) ? <WarmupSets workingKg={log.sets[0]?.target?.weightKg ?? log.sets[0]?.weightKg ?? null} units={units} /> : null}
        {platesFor === log.id ? (() => {
          const kg = (log.sets.find((x) => !x.done) ?? log.sets[0])?.weightKg ?? null;
          return <Text accessibilityLiveRegion="polite">{kg === null ? 'Set a weight first.' : platesText(u.toWeight(kg)!, units)}</Text>;
        })() : null}
        {howTo === log.id ? <GuideCard exercise={ex} /> : null}
        {taken === log.id ? (
          <MachineTakenSheet
            exercise={ex}
            options={swapOptions(ex)}
            canMoveLater={laterIndex > 0}
            onSwap={(id) => {
              const working = getExercise(id, custom)?.kind === 'strength' ? targets[id]?.weightKg ?? null : null;
              const n = log.sets.length;
              const weights = log.sets.map((x, j) => ({ x, j })).filter(({ x }) => !x.done)
                .map(({ j }) => (working === null ? null : roundLoad(working * intensityFactor(intensity, j, n))));
              dispatch({ type: 'replaceExercise', logId: log.id, exerciseId: id, weightKg: working, weights });
              setTaken(null);
            }}
            onLater={() => { dispatch({ type: 'moveExercise', logId: log.id, toIndex: laterIndex }); setChosen(null); setTaken(null); }}
            onWait={() => { if (!paused) dispatch({ type: 'pause', now: Date.now() }); setTaken(null); }}
            onClose={() => setTaken(null)}
          />
        ) : null}
        <SetHeader kind={ex.kind} units={units} />
        {log.sets.map((s, i) => (
          <SetRow
            key={s.id} index={i} set={s} kind={ex.kind} units={units} isNext={s.id === nextSetId}
            onChange={(patch) => dispatch({ type: 'updateSet', logId: log.id, setId: s.id, patch })}
            onRemove={() => dispatch({ type: 'removeSet', logId: log.id, setId: s.id })}
            onToggle={async () => {
              const willBeDone = !s.done;
              dispatch({ type: 'toggleSetDone', logId: log.id, setId: s.id, now: Date.now() });
              if (willBeDone) {
                buzz('setDone');
                // Last set of an exercise picked from Up next: go back to following the plan's order.
                if (chosen === log.id && log.sets.every((x) => x.done || x.id === s.id)) setChosen(null);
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
        <Button label="+ Add a set" variant="ghost" onPress={() => dispatch({ type: 'addSet', logId: log.id })} />
      </View>
    );
  })();

  const others = active.exercises.filter((l) => l.id !== currentId);
  const row = (log: (typeof others)[number]) => {
    const ex = getExercise(log.exerciseId, custom);
    if (!ex) return null;
    return <ListRow key={log.id} title={ex.name} value={`${log.sets.filter((x) => x.done).length} / ${log.sets.length}`} accessibilityLabel={`Open ${ex.name}`} onPress={() => { setChosen(log.id); setMenuFor(null); }} />;
  };
  const upNext = others.filter((l) => l.sets.some((x) => !x.done));
  const finished = others.filter((l) => !l.sets.some((x) => !x.done));

  return (
    <Screen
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
      {openExercise}
      {upNext.length ? <><Text variant="caption" muted>Up next</Text><ListGroup>{upNext.map(row)}</ListGroup></> : null}
      {finished.length ? <><Text variant="caption" muted>Done</Text><ListGroup>{finished.map(row)}</ListGroup></> : null}
      <View style={{ flexDirection: 'row', gap: t.space(3) }}>
        <View style={{ flex: 1 }}><Button label="I’ve still got more" variant="secondary" onPress={stillGotMore} /></View>
        <View style={{ flex: 1 }}><Button label="I’m done" variant="secondary" onPress={imDone} /></View>
      </View>
      <Button label="+ Add exercise" variant="ghost" onPress={() => router.push('/workout/add-exercise')} />
      <Button label="Discard workout" variant="danger" onPress={() => confirm('Discard this workout?', 'Nothing from this session will be saved.', 'Discard', () => { void endRest(true); discard(); router.replace('/'); })} />
    </Screen>
  );
}
