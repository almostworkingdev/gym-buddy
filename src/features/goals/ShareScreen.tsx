import { useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Platform, View } from 'react-native';

import { bodyCheck } from '@/domain/bodycheck';
import { CHALLENGES } from '@/domain/challenges';
import { weekStreak } from '@/domain/progress';
import type { ChallengeId } from '@/domain/types';
import { shareImage } from '@/services/shareImage';
import { useAppStore } from '@/state/useAppStore';
import { unitsFor } from '@/ui/format';
import { Button, Chip, ChipRow, Screen, Text } from '@/ui';
import { milestoneHeadline } from './goalText';
import { ShareCard } from './ShareCard';

export function ShareScreen() {
  const { kind, value } = useLocalSearchParams<{ kind?: string; value?: string }>();
  const s = useAppStore();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [now] = useState(() => Date.now());
  const [showWeight, setShowWeight] = useState(false);
  const [showFat, setShowFat] = useState(false);
  const [note, setNote] = useState('');
  if (!s.profile || !s.goal) return null;

  const headline = kind === 'challenge' && value && value in CHALLENGES
    ? `Challenge done: ${CHALLENGES[value as ChallengeId].title}`
    : milestoneHeadline(s.goal, Number(value) || 0);
  const u = unitsFor(s.settings.units);
  const fat = bodyCheck(s.profile, s.bodyLogs).bodyFat;
  const stats = [
    { label: 'Week streak', value: String(weekStreak(s.sessions, s.schedule?.gymDays.length || 3, now)) },
    { label: 'Workouts', value: String(s.sessions.length) },
    { label: 'Challenges done', value: String(s.challenges.total) },
    ...(showWeight ? [{ label: 'Body weight', value: u.weightText(s.profile.weightKg) }] : []),
    ...(showFat && fat !== null ? [{ label: 'Body fat (est.)', value: `${fat}%` }] : []),
  ];
  const share = async () => {
    const ok = await shareImage(ref).catch(() => false);
    if (!ok) setNote(Platform.OS === 'web' ? 'Take a screenshot of the card to share it.' : 'Couldn’t open sharing. Try again.');
  };

  return (
    <Screen title="Share">
      <ShareCard cardRef={ref} headline={headline} stats={stats} />
      <Text variant="caption" muted>Only what’s on the card is shared — you pick the app.</Text>
      <ChipRow>
        <Chip label="Show body weight" selected={showWeight} onPress={() => setShowWeight(!showWeight)} />
        {fat !== null ? <Chip label="Show body fat" selected={showFat} onPress={() => setShowFat(!showFat)} /> : null}
      </ChipRow>
      {note ? <Text muted>{note}</Text> : null}
      <Button label="Share" size="lg" onPress={share} />
    </Screen>
  );
}
