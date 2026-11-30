import { router } from 'expo-router';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, EmptyState, Screen, Text } from '@/ui';

export function GymsScreen() {
  const gyms = useAppStore((s) => s.gyms);
  return (
    <Screen title="Your gyms" right={<Button label="Close" variant="ghost" onPress={() => router.back()} />}
      footer={<Button label="Add a gym" size="lg" onPress={() => router.push('/gyms/new')} />}>
      {gyms.length === 0 ? (
        <EmptyState icon="location-outline" title="No gyms yet" body="Add the gyms you go to and tick what equipment each one has. Workouts will only use what’s there." />
      ) : gyms.map((g) => (
        <Card key={g.id} onPress={() => router.push(`/gyms/${g.id}`)} accessibilityLabel={`Edit ${g.name}`}>
          <Text variant="h2">{g.name}</Text>
          <Text variant="caption" muted>{g.equipment.length} kinds of equipment</Text>
        </Card>
      ))}
      <Card><Text variant="h2">Home / no equipment</Text><Text variant="caption" muted>Always available: bodyweight and cardio.</Text></Card>
    </Screen>
  );
}
