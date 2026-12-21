import { router } from 'expo-router';
import { View } from 'react-native';

import { dayTotals } from '@/domain/food';
import { foodTargets } from '@/domain/nutrition';
import { useBurnedToday } from '@/features/food/useBurnedToday';
import { useAppStore } from '@/state/useAppStore';
import { Card, ProgressRing, Text, useTheme } from '@/ui';

/** Home: protein and calorie rings for today. Calories: eaten · burned · left (estimates). */
export function FoodRings({ today, link = true }: { today: Date; link?: boolean }) {
  const t = useTheme();
  const profile = useAppStore((s) => s.profile);
  const food = useAppStore((s) => s.food);
  const burned = useBurnedToday(today);
  if (!profile) return null;
  const target = foodTargets(profile, burned.kcal, food.targets, today);
  const got = dayTotals(food.entries, today);
  const left = Math.max(0, target.kcal - got.kcal);
  return (
    <Card onPress={link ? () => router.push('/food') : undefined} accessibilityLabel={`Protein today: ${got.protein} of ${target.protein} grams. Open food`}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        <View style={{ alignItems: 'center', gap: t.space(1) }}>
          <ProgressRing color={t.color.primary} progress={got.protein / target.protein} size={96} label={String(got.protein)} sub={`/ ${target.protein} g`} accessibilityLabel={`${got.protein} of ${target.protein} g protein today`} />
          <Text variant="label" muted>Protein</Text>
        </View>
        <View style={{ alignItems: 'center', gap: t.space(1) }}>
          <ProgressRing progress={got.kcal / target.kcal} size={96} label={String(got.kcal)} sub={`/ ${target.kcal}`} accessibilityLabel={`Calories ${got.kcal} of ${target.kcal}`} />
          <Text variant="label" muted>Calories</Text>
        </View>
      </View>
      <Text variant="caption" muted style={{ textAlign: 'center' }}>
        {got.kcal} eaten · {burned.kcal} burned · {left} left{burned.steps !== null ? ` · ${burned.steps.toLocaleString()} steps` : ''} (estimate)
      </Text>
    </Card>
  );
}
