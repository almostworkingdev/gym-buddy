import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { getExercise } from '@/domain/catalog';
import type { Muscle } from '@/domain/types';
import { comebackWeek, warmupRoutine } from '@/domain/warmup';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, ProgressRing, Screen, Text, useTheme } from '@/ui';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Guided 5–8 minute warm-up for today's muscles, one move at a time with a timer. */
export function WarmupScreen() {
  const t = useTheme();
  const active = useAppStore((s) => s.active);
  const custom = useAppStore((s) => s.customExercises);
  const comeback = useAppStore((s) => s.training.comeback);
  const [now] = useState(() => Date.now());
  const muscles = [...new Set((active?.exercises ?? []).flatMap((l) => getExercise(l.exerciseId, custom)?.muscles ?? []))] as Muscle[];
  const [steps] = useState(() => warmupRoutine(muscles, comebackWeek(comeback, now) !== null));
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(steps[0].seconds);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setLeft((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);

  const step = steps[i];
  const last = i === steps.length - 1;
  const next = () => {
    if (last) { router.back(); return; }
    setI(i + 1); setLeft(steps[i + 1].seconds);
  };
  const total = Math.round(steps.reduce((a, s) => a + s.seconds, 0) / 60);

  return (
    <Screen title="Warm-up" subtitle={`About ${total} min · ${i + 1} of ${steps.length}`}>
      <Card raised>
        <View style={{ alignItems: 'center', gap: t.space(2) }}>
          <ProgressRing color={t.color.primary} progress={1 - left / step.seconds} size={140} label={mmss(left)} accessibilityLabel={`${left} seconds left`} />
          <Text variant="h1" style={{ textAlign: 'center' }}>{step.name}</Text>
          <Text muted style={{ textAlign: 'center' }}>{step.howTo}</Text>
        </View>
      </Card>
      {left === 0 ? <Text style={{ textAlign: 'center' }}>Done. Tap Next.</Text> : null}
      <Button label={running ? 'Pause' : left === step.seconds ? 'Start' : 'Resume'} variant="secondary" onPress={() => setRunning(!running)} />
      <Button label={last ? 'Finish warm-up' : 'Next'} size="lg" onPress={next} />
      <Card>
        {steps.map((s, k) => (
          <Text key={s.name} muted={k !== i}>{k < i ? '✓ ' : k === i ? '▶ ' : '· '}{s.name} · {mmss(s.seconds)}</Text>
        ))}
      </Card>
      <Button label="Skip warm-up" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
