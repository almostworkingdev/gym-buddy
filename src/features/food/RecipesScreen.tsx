import { router } from 'expo-router';
import { recipeTotals } from '@/domain/food';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, Screen, Text } from '@/ui';
import { num } from './FoodSearch';

export function RecipesScreen() {
  const recipes = useAppStore((s) => s.food.recipes);
  const foods = useAppStore((s) => s.food.foods);
  return (
    <Screen title="Recipes" subtitle={`${recipes.length} saved`}>
      <Button label="Import from TikTok" onPress={() => router.push('/recipes/import')} />
      <Button label="New recipe" variant="secondary" onPress={() => router.push('/recipes/edit')} />
      {recipes.length === 0 ? <Text muted>Save the meals you cook often, then log a portion with one tap.</Text> : null}
      {recipes.map((r) => {
        const p = recipeTotals(r, foods).perPortion;
        return (
          <Card key={r.id} onPress={() => router.push(`/recipes/${r.id}`)} accessibilityLabel={`${r.name}, ${num(p.protein)} g protein per portion`}>
            <Text>{r.name}</Text>
            <Text variant="caption" muted>{num(p.protein)} g protein · {p.kcal} kcal per portion{r.link ? ' · has video' : ''}</Text>
          </Card>
        );
      })}
    </Screen>
  );
}
