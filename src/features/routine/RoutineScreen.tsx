import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, View } from 'react-native';

import { EXERCISES, getExercise } from '@/domain/catalog';
import { SLOTS } from '@/domain/program';
import type { RoutineDay } from '@/domain/types';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, EmptyState, Screen, Text, useTheme } from '@/ui';
import { ExercisePicker } from '../workout/ExercisePicker';
import { preferredGymId } from '../schedule/preferredGym';

function confirm(title: string, body: string, onOk: () => void) {
  if (Platform.OS === 'web') { if (globalThis.confirm?.(`${title}\n\n${body}`) ?? true) onOk(); return; }
  Alert.alert(title, body, [{ text: 'Cancel', style: 'cancel' }, { text: 'Rebuild', style: 'destructive', onPress: onOk }]);
}

export function RoutineScreen() {
  const t = useTheme();
  const routine = useAppStore((s) => s.routine);
  const custom = useAppStore((s) => s.customExercises);
  const injuries = useAppStore((s) => s.profile?.injuries);
  const update = useAppStore((s) => s.updateRoutineDay);
  const generate = useAppStore((s) => s.generateRoutineFor);
  const [editing, setEditing] = useState<string | null>(null); // `${dayId}:${index}`
  const [adding, setAdding] = useState<string | null>(null);
  const [anyFor, setAnyFor] = useState<string | null>(null);

  if (!routine) {
    return (
      <Screen title="Your routine" right={<Button label="Close" variant="ghost" onPress={() => router.back()} />}>
        <EmptyState icon="calendar-outline" title="No routine yet" body="Build one from your profile and gym."
          action={<Button label="Build my routine" onPress={() => generate(preferredGymId(useAppStore.getState()))} />} />
      </Screen>
    );
  }

  const ok = (id: string) => !getExercise(id, custom)?.avoidWith.some((i) => injuries?.includes(i));
  const options = (slot: string, current: string) =>
    (SLOTS[slot]?.candidates ?? []).filter((id) => id !== current && ok(id)).map((id) => getExercise(id, custom)!);
  const setSlots = (day: RoutineDay, slots: RoutineDay['slots']) => update({ ...day, slots });

  return (
    <Screen title="Your routine" subtitle={`${routine.days.length} days a week`} right={<Button label="Close" variant="ghost" onPress={() => router.back()} />}>
      <Text muted>This repeats every week so you can see your lifts go up. Each workout runs the next day in order.</Text>
      {routine.days.map((day, di) => (
        <Card key={day.id} highlight={di === routine.nextIndex % routine.days.length}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text variant="h2">{day.name}</Text>
            {di === routine.nextIndex % routine.days.length ? <Text variant="label" color={t.color.primary}>Up next</Text> : null}
          </View>
          {day.slots.map((s, i) => {
            const ex = getExercise(s.exerciseId, custom);
            const key = `${day.id}:${i}`;
            const open = editing === key;
            return (
              <View key={key} style={{ gap: t.space(2), borderTopWidth: 1, borderColor: t.color.border, paddingTop: t.space(2) }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space(2) }}>
                  <View style={{ flex: 1 }}>
                    <Text>{ex?.name ?? 'Exercise'}</Text>
                    <Text variant="caption" muted>{SLOTS[s.slot]?.name ?? 'Extra'}</Text>
                  </View>
                  <IconButton label={`Move ${ex?.name} up`} glyph="↑" disabled={i === 0}
                    onPress={() => { const next = day.slots.slice(); [next[i - 1], next[i]] = [next[i], next[i - 1]]; setSlots(day, next); }} />
                  <IconButton label={`Move ${ex?.name} down`} glyph="↓" disabled={i === day.slots.length - 1}
                    onPress={() => { const next = day.slots.slice(); [next[i + 1], next[i]] = [next[i], next[i + 1]]; setSlots(day, next); }} />
                  <Button label={open ? 'Done' : 'Change'} variant="ghost" accessibilityLabel={open ? 'Done' : `Change ${ex?.name}`} onPress={() => setEditing(open ? null : key)} />
                </View>
                {open ? (
                  <View style={{ gap: t.space(2) }}>
                    {options(s.slot, s.exerciseId).map((o) => (
                      <Pressable key={o.id} accessibilityRole="button" accessibilityLabel={o.name}
                        onPress={() => { setSlots(day, day.slots.map((x, j) => (j === i ? { ...x, exerciseId: o.id } : x))); setEditing(null); }}
                        style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: t.space(3), borderRadius: t.radius.sm, backgroundColor: t.color.surfaceRaised }}>
                        <Text>{o.name}</Text>
                      </Pressable>
                    ))}
                    {anyFor === key ? (
                      <ExercisePicker exercises={EXERCISES.filter((e) => e.kind !== 'cardio' && ok(e.id)).concat(custom)}
                        onPick={(e) => { setSlots(day, day.slots.map((x, j) => (j === i ? { ...x, exerciseId: e.id } : x))); setEditing(null); setAnyFor(null); }} />
                    ) : (
                      <Button label="Pick any exercise" variant="secondary" onPress={() => setAnyFor(key)} />
                    )}
                    <Button label="Remove from this day" variant="danger" onPress={() => { setSlots(day, day.slots.filter((_, j) => j !== i)); setEditing(null); }} />
                  </View>
                ) : null}
              </View>
            );
          })}
          {adding === day.id ? (
            <ExercisePicker exercises={EXERCISES.filter((e) => e.kind !== 'cardio' && ok(e.id)).concat(custom)}
              onPick={(e) => { setSlots(day, [...day.slots, { slot: 'extra', exerciseId: e.id }]); setAdding(null); }} />
          ) : (
            <Button label="+ Add exercise" variant="secondary" onPress={() => setAdding(day.id)} />
          )}
          {day.finisherMin > 0 ? <Text variant="caption" muted>Ends with {day.finisherMin} min of cardio.</Text> : null}
        </Card>
      ))}
      <Button label="Rebuild routine" variant="danger"
        onPress={() => confirm('Rebuild your routine?', 'This replaces your current routine with a fresh one for your gym and goal. Your history and targets stay.', () => generate(preferredGymId(useAppStore.getState())))} />
    </Screen>
  );
}

function IconButton({ label, glyph, onPress, disabled }: { label: string; glyph: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.3 : 1 }}>
      <Text variant="h2" muted>{glyph}</Text>
    </Pressable>
  );
}
