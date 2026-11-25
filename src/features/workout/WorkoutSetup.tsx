import { router } from 'expo-router';
import { View } from 'react-native';

import { EQUIPMENT, getExercise } from '@/domain/catalog';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, Screen, SectionHeader, Text, useTheme } from '@/ui';
import { ExercisePicker } from './ExercisePicker';
import { useAllGyms, useAvailableExercises } from './useGymContext';

export function WorkoutSetup() {
  const t = useTheme();
  const gyms = useAllGyms();
  const active = useAppStore((s) => s.active);
  const lastGymId = useAppStore((s) => s.sessions[0]?.gymId);
  const custom = useAppStore((s) => s.customExercises);
  const startSession = useAppStore((s) => s.startSession);
  const dispatch = useAppStore((s) => s.dispatchSession);
  const discard = useAppStore((s) => s.discardSession);
  const exercises = useAvailableExercises(active?.gymId);

  if (!active) {
    const ordered = [...gyms].sort((a, b) => (a.id === lastGymId ? -1 : b.id === lastGymId ? 1 : 0));
    return (
      <Screen title="Where are you training?" subtitle="New workout">
        {ordered.map((g) => (
          <Card key={g.id} onPress={() => startSession(g.id)} accessibilityLabel={g.name} highlight={g.id === lastGymId}>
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
        <ExercisePicker exercises={exercises} onPick={(e) => dispatch({ type: 'addExercise', exerciseId: e.id })} />
      </Screen>
    );
  }

  const start = () => {
    dispatch({ type: 'startFirstSet', now: Date.now() });
    router.replace('/workout/active');
  };
  return (
    <Screen
      title="Getting set up"
      subtitle={gymName}
      right={<Button label="Change" variant="ghost" onPress={() => dispatch({ type: 'removeExercise', logId: first.id })} />}
      footer={<Button label="Start first set" size="lg" onPress={start} accessibilityHint="Starts the workout clock" />}
    >
      <Text muted>Take your time — grab your gear, the clock starts when you tap the button.</Text>
      <Card raised>
        <Text variant="label" color={t.color.primary}>First up</Text>
        <Text variant="h1">{ex.name}</Text>
        {ex.howTo.map((line, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: t.space(2) }}>
            <Text color={t.color.primary} style={{ fontFamily: t.font.bodyBold }}>{i + 1}</Text>
            <Text style={{ flex: 1 }}>{line}</Text>
          </View>
        ))}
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
