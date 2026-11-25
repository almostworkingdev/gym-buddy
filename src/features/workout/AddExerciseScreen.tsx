import { router } from 'expo-router';
import { useState } from 'react';

import type { Exercise } from '@/domain/types';
import { newId } from '@/domain/units';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, Chip, ChipRow, Screen, SectionHeader, Text, TextField } from '@/ui';
import { ExercisePicker } from './ExercisePicker';
import { useAvailableExercises } from './useGymContext';

export function AddExerciseScreen() {
  const active = useAppStore((s) => s.active);
  const dispatch = useAppStore((s) => s.dispatchSession);
  const addCustom = useAppStore((s) => s.addCustomExercise);
  const exercises = useAvailableExercises(active?.gymId);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<Exercise['kind']>('strength');

  const pick = (id: string) => { dispatch({ type: 'addExercise', exerciseId: id }); router.back(); };
  const create = () => {
    const e: Exercise = { id: `custom-${newId()}`, name: name.trim(), kind, muscles: kind === 'cardio' ? ['cardio'] : [], equipment: [], avoidWith: [], alternatives: [], howTo: [], custom: true };
    addCustom(e);
    pick(e.id);
  };

  return (
    <Screen title="Add exercise" right={<Button label="Close" variant="ghost" onPress={() => router.back()} />}>
      <ExercisePicker exercises={exercises} onPick={(e) => pick(e.id)} />
      <SectionHeader title="Not listed?" />
      <Card>
        <TextField label="Exercise name" value={name} onChangeText={setName} placeholder="e.g. Sled push" />
        <ChipRow>
          <Chip label="Weights" selected={kind === 'strength'} onPress={() => setKind('strength')} />
          <Chip label="Bodyweight" selected={kind === 'bodyweight'} onPress={() => setKind('bodyweight')} />
          <Chip label="Cardio" selected={kind === 'cardio'} onPress={() => setKind('cardio')} />
        </ChipRow>
        <Text variant="caption" muted>Custom exercises get a plain picture for now.</Text>
        <Button label="Create & add" onPress={create} disabled={!name.trim()} />
      </Card>
    </Screen>
  );
}
