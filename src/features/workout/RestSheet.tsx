import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { restRemainingMs } from '@/services/restTimer';
import { buzz } from '@/services/haptics';
import { clock } from '@/ui/format';
import { Button, Text, useTheme } from '@/ui';

type Props = {
  endsAt: number; totalMs: number; onAdd: (sec: number) => void; onSkip: () => void; onDone: () => void; fact?: string;
  /** Vibrate when rest is over (off for the "sound only" alert). */
  vibrate?: boolean;
  /** Offer to remember this rest length for the exercise. */
  save?: { name: string; sec: number; savedSec?: number; onSave: (sec: number) => void };
};

export function RestSheet({ endsAt, totalMs, onAdd, onSkip, onDone, fact, vibrate = true, save }: Props) {
  const t = useTheme();
  const [now, setNow] = useState(() => Date.now());
  const fired = useRef(false);
  const restSeconds = Math.round(totalMs / 1000);
  useEffect(() => {
    // Announce once per rest (not on every tick); "+15s" changes totalMs and re-announces the new length.
    AccessibilityInfo.announceForAccessibility(`Rest started, ${restSeconds} seconds`);
  }, [restSeconds]);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  const left = restRemainingMs(endsAt, now);
  useEffect(() => {
    if (left === 0 && !fired.current) {
      fired.current = true;
      if (vibrate) buzz('restOver');
      AccessibilityInfo.announceForAccessibility('Rest over. Next set.');
      onDone();
    }
  }, [left, onDone, vibrate]);
  const pct = totalMs > 0 ? 1 - left / totalMs : 1;
  return (
    <View
      style={{ backgroundColor: t.color.surfaceRaised, borderRadius: t.radius.lg, padding: t.space(4), gap: t.space(3), borderWidth: 1, borderColor: t.color.border }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View>
          <Text variant="label" color={t.color.accent}>Rest</Text>
          <Text variant="display" style={{ fontVariant: ['tabular-nums'] }} accessibilityLabel={`${Math.ceil(left / 1000)} seconds of rest left`}>{clock(left)}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: t.space(2) }}>
          <Button label="+15s" variant="secondary" onPress={() => onAdd(15)} />
          <Button label="Skip" variant="ghost" onPress={onSkip} />
        </View>
      </View>
      {fact ? <Text variant="caption" muted>{fact}</Text> : null}
      {save && save.savedSec !== save.sec ? (
        <Button label={`Always rest ${clock(save.sec * 1000)} for ${save.name}`} variant="ghost" onPress={() => save.onSave(save.sec)} />
      ) : null}
      <View style={{ height: 6, borderRadius: 3, backgroundColor: t.color.surface, overflow: 'hidden' }}>
        <View style={{ width: `${Math.round(pct * 100)}%`, height: 6, backgroundColor: t.color.accent }} />
      </View>
    </View>
  );
}
