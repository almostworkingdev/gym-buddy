import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { getExercise } from '@/domain/catalog';
import { isPaused, lastPerformance, trainingMs } from '@/domain/session';
import { useAppStore } from '@/state/useAppStore';
import { buzz } from '@/services/haptics';
import { DEFAULT_REST_SEC, cancelRest, startRest } from '@/services/restTimer';
import { clock, unitsFor } from '@/ui/format';
import { Button, Card, EmptyState, Screen, Text, useTheme } from '@/ui';
import { RestSheet } from './RestSheet';
import { SetHeader, SetRow } from './SetRow';

type Rest = { endsAt: number; totalMs: number; notificationId: string | null };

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
  const [now, setNow] = useState(() => Date.now());
  const [rest, setRest] = useState<Rest | null>(null);
  const u = unitsFor(units);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const endRest = useCallback(async (cancel: boolean) => {
    setRest((r) => {
      if (r && cancel) void cancelRest(r.notificationId);
      return null;
    });
  }, []);

  if (!active) {
    return (
      <Screen title="Workout">
        <EmptyState emoji="🏋️" title="No workout running" body="Start one from the home screen." action={<Button label="Go home" onPress={() => router.replace('/')} />} />
      </Screen>
    );
  }

  const paused = isPaused(active);
  const beginRest = async (sec: number) => {
    if (rest) await cancelRest(rest.notificationId);
    const r = await startRest(sec, Date.now());
    setRest({ ...r, totalMs: sec * 1000 });
  };

  const finish = () =>
    confirm('Finish workout?', 'Nice work! We’ll save everything you’ve ticked.', 'Finish', () => {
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
          onAdd={(s) => void beginRest(Math.ceil((rest.endsAt - Date.now()) / 1000) + s)}
          onSkip={() => void endRest(true)}
          onDone={() => void endRest(false)}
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
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text variant="h2">{ex.name}</Text>
                <Text variant="caption" muted>{lastText ? `Last time: ${lastText}` : ex.kind === 'cardio' ? 'First time — go at a pace you could still chat at' : ex.kind === 'bodyweight' ? 'First time — stop 2 reps before your form breaks' : 'First time — pick a weight you can do with good form'}</Text>
              </View>
              <Button label="Remove" variant="ghost" onPress={() => confirm(`Remove ${ex.name}?`, 'Its sets will be dropped from this workout.', 'Remove', () => dispatch({ type: 'removeExercise', logId: log.id }))} />
            </View>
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
                    await beginRest(DEFAULT_REST_SEC);
                  }
                }}
              />
            ))}
            <Button label="+ Add set" variant="secondary" onPress={() => dispatch({ type: 'addSet', logId: log.id })} />
          </Card>
        );
      })}
      <Button label="+ Add exercise" variant="secondary" size="lg" onPress={() => router.push('/workout/add-exercise')} />
      <Button label="Discard workout" variant="danger" onPress={() => confirm('Discard this workout?', 'Nothing from this session will be saved.', 'Discard', () => { void endRest(true); discard(); router.replace('/'); })} />
    </Screen>
  );
}
