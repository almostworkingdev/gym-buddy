import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { findFood, recipeTotals } from '@/domain/food';
import type { Recipe } from '@/domain/types';
import { parseDecimal } from '@/domain/units';
import { useAppStore } from '@/state/useAppStore';
import { Button, Card, Screen, SectionHeader, Text, TextField, useTheme } from '@/ui';
import { FoodSearch, num } from './FoodSearch';

type Draft = { name: string; link: string; portions: string; steps: string; ingredients: { foodId: string; grams: string }[]; caption?: string };

/** Params: id (edit), or a prefilled draft from import (name, link, caption, ingredients/steps as JSON). */
export function RecipeEditScreen() {
  const t = useTheme();
  const p = useLocalSearchParams<{ id?: string; name?: string; link?: string; caption?: string; ingredients?: string; steps?: string; portions?: string }>();
  const foods = useAppStore((s) => s.food.foods);
  const existing = useAppStore((s) => s.food.recipes.find((r) => r.id === p.id));
  const [draft, setDraft] = useState<Draft>(() => existing ? {
    name: existing.name, link: existing.link ?? '', portions: String(existing.portions), steps: existing.steps.join('\n'),
    ingredients: existing.ingredients.map((i) => ({ foodId: i.foodId, grams: String(i.grams) })), caption: existing.caption,
  } : {
    name: p.name ?? '', link: p.link ?? '', portions: p.portions ?? '1', caption: p.caption,
    steps: p.steps ? (JSON.parse(p.steps) as string[]).join('\n') : '',
    ingredients: p.ingredients ? (JSON.parse(p.ingredients) as { foodId: string; grams: number }[]).map((i) => ({ foodId: i.foodId, grams: String(i.grams) })) : [],
  });
  const [query, setQuery] = useState('');
  const set = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });

  const recipe: Omit<Recipe, 'id' | 'createdAt'> = {
    name: draft.name.trim(),
    ingredients: draft.ingredients.map((i) => ({ foodId: i.foodId, grams: parseDecimal(i.grams) ?? 0 })).filter((i) => i.grams > 0),
    steps: draft.steps.split('\n').map((s) => s.trim()).filter(Boolean),
    portions: Math.max(1, Math.round(parseDecimal(draft.portions) ?? 1)),
    ...(draft.link.trim() ? { link: draft.link.trim() } : {}),
    ...(draft.caption ? { caption: draft.caption } : {}),
  };
  const totals = recipeTotals(recipe, foods);
  const save = () => {
    const r = useAppStore.getState().saveRecipe({ ...recipe, ...(existing ? { id: existing.id } : {}) });
    router.replace(`/recipes/${r.id}`);
  };

  return (
    <Screen title={existing ? 'Edit recipe' : 'New recipe'}>
      <TextField label="Recipe name" value={draft.name} onChangeText={(name) => set({ name })} />
      <TextField label="Video link (optional)" value={draft.link} onChangeText={(link) => set({ link })} autoCapitalize="none" keyboardType="url" />

      <SectionHeader title="Ingredients" />
      {draft.ingredients.map((i, n) => {
        const f = findFood(i.foodId, foods);
        const name = f?.name ?? 'Unknown food';
        return (
          <Card key={`${i.foodId}-${n}`}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space(2) }}>
              <Text style={{ flex: 1 }}>{name}</Text>
              <View style={{ width: 110 }}>
                <TextField label={`Grams of ${name}`} value={i.grams} keyboardType="decimal-pad"
                  onChangeText={(grams) => set({ ingredients: draft.ingredients.map((x, k) => (k === n ? { ...x, grams } : x)) })} />
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${name}`} hitSlop={8}
                onPress={() => set({ ingredients: draft.ingredients.filter((_, k) => k !== n) })}>
                <Text color={t.color.danger}>✕</Text>
              </Pressable>
            </View>
          </Card>
        );
      })}
      <FoodSearch label="Find an ingredient" query={query} onQuery={setQuery} own={foods}
        onPick={(f) => { set({ ingredients: [...draft.ingredients, { foodId: f.id, grams: String(f.servingG ?? 100) }] }); setQuery(''); }} />

      <TextField label="Portions" value={draft.portions} onChangeText={(portions) => set({ portions })} keyboardType="number-pad" />
      <TextField label="Steps (one per line)" value={draft.steps} onChangeText={(steps) => set({ steps })} multiline />

      <Card raised>
        <Text variant="h2">{num(totals.perPortion.protein)} g protein · {totals.perPortion.kcal} kcal per portion</Text>
        <Text variant="caption" muted>Whole recipe: {num(totals.total.protein)} g protein · {totals.total.kcal} kcal. Estimates.</Text>
      </Card>
      <Button label="Save recipe" size="lg" onPress={save} disabled={!recipe.name} />
    </Screen>
  );
}
