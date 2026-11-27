import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { useTheme } from '../ThemeProvider';
import { Text } from './Text';

export function LineChart({ points, label, color }: { points: number[]; label: string; color?: string }) {
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const t = useTheme();
  const [w, setW] = useState(0);
  const h = 120;
  if (points.length < 2) return <Text variant="caption" muted>Log one more to see a trend</Text>;
  const min = Math.min(...points);
  const span = Math.max(...points) - min || 1;
  const xy = points.map((v, i) => [(i / (points.length - 1)) * (w - 12) + 6, h - 6 - ((v - min) / span) * (h - 12)]);
  const stroke = color ?? t.color.accent;
  return (
    <View accessible accessibilityLabel={`${label}: from ${r1(points[0])} to ${r1(points.at(-1)!)}`} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: h }}>
      {w > 0 ? (
        <Svg width={w} height={h}>
          <Polyline points={xy.map((p) => p.join(',')).join(' ')} fill="none" stroke={stroke} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
          <Circle cx={xy.at(-1)![0]} cy={xy.at(-1)![1]} r={5} fill={stroke} />
        </Svg>
      ) : null}
    </View>
  );
}
