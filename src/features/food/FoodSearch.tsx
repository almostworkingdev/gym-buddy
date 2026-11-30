import { searchFoods } from '@/domain/foods';
import type { Food } from '@/domain/types';
import { Card, Text, TextField } from '@/ui';

export const num = (n: number) => String(Math.round(n * 10) / 10);

/** Search box + matching foods (yours first). */
export function FoodSearch({ label, query, onQuery, own, onPick }: { label: string; query: string; onQuery: (q: string) => void; own: Food[]; onPick: (f: Food) => void }) {
  return (
    <>
      <TextField label={label} value={query} onChangeText={onQuery} placeholder="e.g. chicken, pap, biltong" autoCorrect={false} />
      {searchFoods(query, own, 12).map((f) => (
        <Card key={f.id} onPress={() => onPick(f)} accessibilityLabel={`${f.name}, ${num(f.per100.protein)} g protein per 100 g`}>
          <Text>{f.name}</Text>
          <Text variant="caption" muted>{num(f.per100.protein)} g protein · {f.per100.kcal} kcal per 100 g{f.source !== 'table' ? ' · yours' : ''}</Text>
        </Card>
      ))}
    </>
  );
}
