import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '../ThemeProvider';
import { Text } from './Text';

/** Grey by default; pass `color={t.color.primary}` only for protein (orange is for progress that matters most). */
export function ProgressRing({ progress, size = 96, label, sub, accessibilityLabel, color, stroke = 6 }: { progress: number; size?: number; label: string; sub?: string; accessibilityLabel?: string; color?: string; stroke?: number }) {
  const t = useTheme();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View accessible accessibilityLabel={accessibilityLabel ?? `${label}${sub ? ` ${sub}` : ''}`} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={t.color.surfaceRaised} strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color ?? t.color.textMuted} strokeWidth={stroke} fill="none"
          strokeDasharray={`${c} ${c}`} strokeDashoffset={c * (1 - p)} strokeLinecap="round" />
      </Svg>
      <Text variant="h2">{label}</Text>
      {sub ? <Text variant="caption" muted>{sub}</Text> : null}
    </View>
  );
}
