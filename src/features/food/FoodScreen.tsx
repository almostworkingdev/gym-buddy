import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { dayTotals, entryFor, findFood } from '@/domain/food';
import { foodTargets } from '@/domain/nutrition';
import type { Food, FoodEntry } from '@/domain/types';
import { parseDecimal } from '@/domain/units';
import { useAppStore } from '@/state/useAppStore';
import { useToday } from '@/ui/useToday';
import { FoodSearch, num } from './FoodSearch';
import { useBurnedToday } from './useBurnedToday';
import { Button, Card, Chip, ChipRow, NumberField, ProgressRing, Screen, SectionHeader, Text, TextField, useTheme } from '@/ui';


export function FoodScreen() {
  const t = useTheme();
  const profile = useAppStore((s) => s.profile);
  const food = useAppStore((s) => s.food);
  const { logFood, saveFood, deleteEntry, editEntry } = useAppStore.getState();
  const now = useToday();
  const burned = useBurnedToday(now);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Food | null>(null);
  const [grams, setGrams] = useState<number | null>(null);
  const [quick, setQuick] = useState({ protein: '', kcal: '' });
  const [custom, setCustom] = useState<{ name: string; protein: string; kcal: string; serving: string } | null>(null);
  const [editing, setEditing] = useState<{ id: string; grams: number | null } | null>(null);
  const { pick: pickId, at: pickAt } = useLocalSearchParams<{ pick?: string; at?: string }>();
  const pickKey = pickId ? `${pickId}@${pickAt ?? ''}` : undefined;
  const [seenPick, setSeenPick] = useState<string | undefined>(undefined);
  if (pickKey !== seenPick) {
    // Arrived from the barcode scanner (each scan has a fresh `at`, so re-scanning reopens it).
    setSeenPick(pickKey);
    const f = pickId ? findFood(pickId, food.foods) : undefined;
    if (f) { setPicked(f); setGrams(f.servingG ?? 100); setCustom(null); }
  }
  if (!profile) return null;

  const target = foodTargets(profile, burned.kcal, food.targets, now);
  const today = dayTotals(food.entries, now);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const todays = food.entries.filter((e) => e.at >= start && e.at < start + 864e5);

  const pick = (f: Food) => { setPicked(f); setGrams(f.servingG ?? 100); };
  const add = () => {
    if (!picked || !grams) return;
    logFood(picked, grams);
    setPicked(null); setQuery('');
  };
  const quickAdd = () => {
    const protein = parseDecimal(quick.protein) ?? 0;
    const kcal = parseDecimal(quick.kcal) ?? 0;
    if (!protein && !kcal) return;
    logFood({ name: 'Quick add', protein, kcal: Math.round(kcal) });
    setQuick({ protein: '', kcal: '' });
  };
  const saveCustom = () => {
    if (!custom) return;
    const protein = parseDecimal(custom.protein);
    const kcal = parseDecimal(custom.kcal);
    if (!custom.name.trim() || protein === null || kcal === null) return;
    const servingG = parseDecimal(custom.serving) ?? undefined;
    saveFood({ name: custom.name.trim(), per100: { protein, kcal }, ...(servingG ? { servingG, servingName: `${servingG} g serving` } : {}), source: 'custom' });
    setCustom(null);
    setQuery(custom.name.trim());
  };
  const preview = picked && grams ? entryFor(picked, grams, 0) : null;

  return (
    <Screen title="Food" subtitle="Today">
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space(4) }}>
          <ProgressRing progress={today.protein / target.protein} size={112} label={num(today.protein)} sub={`/ ${target.protein} g`}
            accessibilityLabel={`${num(today.protein)} of ${target.protein} g protein today`} />
          <View style={{ flex: 1, gap: t.space(1) }}>
            <Text variant="h2">Protein</Text>
            <Text muted>{today.protein >= target.protein ? 'Target hit 💪' : `${num(target.protein - today.protein)} g to go`}</Text>
            <Text variant="caption" muted accessibilityLabel={`${today.kcal} of about ${target.kcal} calories`}>
              {today.kcal} / ~{target.kcal} kcal (estimate)
            </Text>
            <Text variant="caption" muted>
              {today.kcal} eaten · {burned.kcal} burned ({burned.source === 'health' ? 'Health Connect' : 'workouts'}) · {Math.max(0, target.kcal - today.kcal)} left
            </Text>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: t.color.surfaceRaised }}>
              <View style={{ height: 6, borderRadius: 3, width: `${Math.min(100, (today.kcal / target.kcal) * 100)}%`, backgroundColor: t.color.textMuted }} />
            </View>
          </View>
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: t.space(2) }}>
        {Platform.OS !== 'web' ? <View style={{ flex: 1 }}><Button label="Scan barcode" variant="secondary" onPress={() => router.push('/scan')} /></View> : null}
        <View style={{ flex: 1 }}><Button label="Recipes" variant="secondary" onPress={() => router.push('/recipes')} /></View>
      </View>

      <SectionHeader title="Add food" />
      {picked ? (
        <Card highlight>
          <Text variant="h2">{picked.name}</Text>
          <Text variant="caption" muted>Per 100 g: {num(picked.per100.protein)} g protein · {picked.per100.kcal} kcal</Text>
          {picked.servingG ? (
            <ChipRow>
              {[1, 2, 3].map((n) => (
                <Chip key={n} label={`${n} × ${picked.servingName}`} selected={grams === n * picked.servingG!} onPress={() => setGrams(n * picked.servingG!)} />
              ))}
            </ChipRow>
          ) : null}
          <NumberField value={grams} onChange={setGrams} step={10} unit="g" accessibilityLabel="Amount in grams" />
          {preview ? <Text>{num(preview.protein)} g protein · {preview.kcal} kcal</Text> : null}
          <View style={{ flexDirection: 'row', gap: t.space(2) }}>
            <View style={{ flex: 1 }}><Button label="Cancel" variant="ghost" onPress={() => setPicked(null)} /></View>
            <View style={{ flex: 2 }}><Button label="Add to today" onPress={add} disabled={!grams} /></View>
          </View>
        </Card>
      ) : custom ? (
        <Card highlight>
          <TextField label="Food name" value={custom.name} onChangeText={(name) => setCustom({ ...custom, name })} />
          <TextField label="Protein per 100 g" value={custom.protein} onChangeText={(protein) => setCustom({ ...custom, protein })} keyboardType="decimal-pad" hint="From the label’s nutrition table" />
          <TextField label="Calories per 100 g" value={custom.kcal} onChangeText={(kcal) => setCustom({ ...custom, kcal })} keyboardType="decimal-pad" hint="kcal, not kJ (kJ ÷ 4.2)" />
          <TextField label="Serving size in grams (optional)" value={custom.serving} onChangeText={(serving) => setCustom({ ...custom, serving })} keyboardType="decimal-pad" />
          <View style={{ flexDirection: 'row', gap: t.space(2) }}>
            <View style={{ flex: 1 }}><Button label="Cancel" variant="ghost" onPress={() => setCustom(null)} /></View>
            <View style={{ flex: 2 }}><Button label="Save food" onPress={saveCustom} /></View>
          </View>
        </Card>
      ) : (
        <>
          <FoodSearch label="Search foods" query={query} onQuery={setQuery} own={food.foods} onPick={pick} />
          {query.trim() ? (
            <Button variant="ghost" label={`Save “${query.trim()}” as your own food`} onPress={() => setCustom({ name: query.trim(), protein: '', kcal: '', serving: '' })} />
          ) : null}
          <Card>
            <Text variant="label" muted>Quick add</Text>
            <View style={{ flexDirection: 'row', gap: t.space(2), alignItems: 'flex-end' }}>
              <View style={{ flex: 1 }}><TextField label="Quick add protein (g)" value={quick.protein} onChangeText={(protein) => setQuick({ ...quick, protein })} keyboardType="decimal-pad" placeholder="g" /></View>
              <View style={{ flex: 1 }}><TextField label="Quick add calories" value={quick.kcal} onChangeText={(kcal) => setQuick({ ...quick, kcal })} keyboardType="decimal-pad" placeholder="kcal" /></View>
            </View>
            <Button label="Quick add" variant="secondary" onPress={quickAdd} disabled={!parseDecimal(quick.protein) && !parseDecimal(quick.kcal)} />
          </Card>
        </>
      )}

      <SectionHeader title="Today" />
      {todays.length === 0 ? <Text muted>Nothing logged yet.</Text> : todays.map((e: FoodEntry) => (
        <Card key={e.id}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${e.name}`} disabled={!e.grams}
            onPress={() => setEditing(editing?.id === e.id ? null : { id: e.id, grams: e.grams ?? null })}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ flex: 1 }}>{e.name}{e.grams ? ` · ${num(e.grams)} g` : ''}</Text>
              <Text variant="caption" muted>{new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
            </View>
            <Text variant="caption" muted>{num(e.protein)} g protein · {e.kcal} kcal</Text>
          </Pressable>
          {editing?.id === e.id ? (
            <>
              <NumberField value={editing.grams} onChange={(g) => setEditing({ id: e.id, grams: g })} step={10} unit="g" accessibilityLabel={`Grams of ${e.name}`} />
              <Button label="Save" onPress={() => { if (editing.grams) editEntry(e.id, editing.grams); setEditing(null); }} disabled={!editing.grams} />
            </>
          ) : null}
          <Button label="Delete" variant="danger" accessibilityLabel={`Delete ${e.name}`} onPress={() => deleteEntry(e.id)} />
        </Card>
      ))}
    </Screen>
  );
}
