import { View } from 'react-native';

import { bodyCheck, type BodyCheck } from '@/domain/bodycheck';
import { BUILDS } from '@/domain/body';
import type { MeasureKey, Profile, Units } from '@/domain/types';
import { unitsFor } from '@/ui/format';
import { Card, NumberField, Text, useTheme } from '@/ui';

export type Tape = Partial<Record<'waist' | 'neck' | 'hips', number>>;

const FAT_WORD = { lean: 'Lean', average: 'Average', high: 'Above average' };
const MUSCLE_WORD = { low: 'Light build', trained: 'Trained', high: 'Very muscular' };

/** Body check for a profile plus the tape values being typed (not yet saved). */
export const checkWith = (p: Profile, tape: Tape): BodyCheck => bodyCheck(p, [{ id: 'draft', at: Number.MAX_SAFE_INTEGER, cm: tape as Partial<Record<MeasureKey, number>> }]);

const HOW: Record<keyof Tape, string> = {
  waist: 'Level with your belly button, relaxed — don’t suck in.',
  neck: 'Just below the Adam’s apple, tape sloping slightly down at the front.',
  hips: 'Around the widest point of your hips and bum.',
};

/** Tape-measure fields + the result. Body fat, FFMI and waist-to-height are estimates. */
export function BodyCheckForm({ profile, units, tape, onChange }: { profile: Profile; units: Units; tape: Tape; onChange: (t: Tape) => void }) {
  const t = useTheme();
  const u = unitsFor(units);
  const keys: (keyof Tape)[] = profile.sex === 'female' ? ['waist', 'neck', 'hips'] : ['waist', 'neck'];
  const c = checkWith(profile, tape);
  return (
    <View style={{ gap: t.space(3) }}>
      {keys.map((k) => (
        <View key={k} style={{ gap: t.space(1) }}>
          <Text variant="label" muted>{k[0].toUpperCase() + k.slice(1)}</Text>
          <NumberField value={u.toLength(tape[k] ?? null)} step={0.5} unit={u.length} accessibilityLabel={`${k} measurement`}
            onChange={(v) => onChange({ ...tape, [k]: v ? u.fromLength(v) ?? undefined : undefined })} />
          <Text variant="caption" muted>{HOW[k]}</Text>
        </View>
      ))}
      <Card raised>
        {c.rough ? (
          <Text muted>Add your {keys.join(' and ')} to see your body fat and muscle. Without them Gym Buddy can only guess from BMI, which can’t tell muscle from fat.</Text>
        ) : (
          <>
            <Text variant="label" muted>Your build (estimate)</Text>
            <Text variant="h2" accessibilityLabel={`Body fat about ${c.bodyFat} percent`}>Body fat ~{c.bodyFat}% · {FAT_WORD[c.fat!]}</Text>
            <Text accessibilityLabel={`Muscle index ${c.ffmi}`}>Muscle (FFMI) {c.ffmi} · {MUSCLE_WORD[c.muscle!]}</Text>
            {c.waistToHeight !== null ? <Text muted>Waist-to-height {c.waistToHeight} {c.waistToHeight < 0.5 ? '· healthy' : '· aim under 0.5'}</Text> : null}
            <Text variant="caption" muted>Suggested build: {BUILDS[c.suggested].name}. Tape estimates are usually within 3–4% of a lab test.</Text>
          </>
        )}
      </Card>
    </View>
  );
}
