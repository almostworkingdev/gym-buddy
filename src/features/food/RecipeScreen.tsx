import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Platform } from 'react-native';

import { findFood, recipeTotals } from '@/domain/food';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, Screen, SectionHeader, Text } from '@/ui';
import { num } from './FoodSearch';

export function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = useAppStore((s) => s.food.recipes.find((x) => x.id === id));
  const foods = useAppStore((s) => s.food.foods);
  const [logged, setLogged] = useState(0);
  if (!r) return <Screen title="Recipe"><Text muted>This recipe was deleted.</Text></Screen>;

  const t = recipeTotals(r, foods);
  const remove = () => {
    const go = () => { useAppStore.getState().deleteRecipe(r.id); router.back(); };
    if (Platform.OS === 'web') { if (globalThis.confirm?.('Delete this recipe?') ?? true) go(); return; }
    Alert.alert('Delete this recipe?', 'Food you already logged stays.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: go }]);
  };

  return (
    <Screen title={r.name} subtitle={`${r.portions} portion${r.portions === 1 ? '' : 's'}`}>
      <Card raised>
        <Text variant="h2">{num(t.perPortion.protein)} g protein · {t.perPortion.kcal} kcal</Text>
        <Text variant="caption" muted>per portion (estimate) · whole recipe {num(t.total.protein)} g · {t.total.kcal} kcal</Text>
        {t.missing.length ? <Text variant="caption" muted>{t.missing.length} ingredient(s) no longer found, so not counted.</Text> : null}
      </Card>
      <Button label="Ate a portion" size="lg" onPress={() => { useAppStore.getState().logRecipePortion(r.id, 1); setLogged(logged + 1); }} />
      {logged ? <Text muted>Logged {logged} portion{logged === 1 ? '' : 's'} to today.</Text> : null}
      {r.link ? <Button label="Open video" variant="secondary" onPress={() => Linking.openURL(r.link!)} /> : null}

      <SectionHeader title="Ingredients" />
      <Card>
        {r.ingredients.map((i, n) => <Text key={n}>• {num(i.grams)} g {findFood(i.foodId, foods)?.name ?? 'unknown food'}</Text>)}
        {r.ingredients.length === 0 ? <Text muted>No ingredients yet.</Text> : null}
      </Card>
      {r.steps.length ? (
        <>
          <SectionHeader title="Steps" />
          <Card>{r.steps.map((s, n) => <Text key={n}>{n + 1}. {s}</Text>)}</Card>
        </>
      ) : null}
      <Button label="Edit" variant="secondary" onPress={() => router.push({ pathname: '/recipes/edit', params: { id: r.id } })} />
      <Button label="Delete recipe" variant="danger" onPress={remove} />
    </Screen>
  );
}
