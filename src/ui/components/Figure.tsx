import { useEffect, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import { joints, type Pose, type Prop } from '@/domain/figure';
import { useTheme } from '../ThemeProvider';

/** Moving exercise figure: flips start ↔ end every 1.2 s; holds the start pose for reduced motion. */
export function Figure({ poses, props, label, size = 180 }: { poses: [Pose, Pose]; props: Prop[]; label: string; size?: number }) {
  const t = useTheme();
  const [i, setI] = useState(0);
  useEffect(() => {
    let id: ReturnType<typeof setInterval> | undefined;
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (live && !reduce) id = setInterval(() => setI((n) => 1 - n), 1200);
    });
    return () => { live = false; if (id) clearInterval(id); };
  }, []);
  const j = joints(poses[i]);
  const ink = t.color.text;
  const kit = t.color.accent;
  const bone = (a: [number, number], b: [number, number]) => <Line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={ink} strokeWidth={3.5} strokeLinecap="round" />;
  const [hx, hy] = j.hand;
  return (
    <View testID={`pose-${i}`} accessible accessibilityRole="image" accessibilityLabel={label}
      style={{ width: size, height: size, alignSelf: 'center', backgroundColor: t.color.surfaceRaised, borderRadius: t.radius.md }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Line x1={4} y1={96} x2={96} y2={96} stroke={t.color.border} strokeWidth={2} />
        {props.includes('bench') ? <><Rect x={14} y={63} width={66} height={4} rx={2} fill={t.color.border} /><Line x1={22} y1={67} x2={22} y2={96} stroke={t.color.border} strokeWidth={2} /><Line x1={72} y1={67} x2={72} y2={96} stroke={t.color.border} strokeWidth={2} /></> : null}
        {props.includes('seat') ? <><Rect x={j.hip[0] - 12} y={j.hip[1] + 2} width={22} height={4} rx={2} fill={t.color.border} /><Line x1={j.hip[0] - 1} y1={j.hip[1] + 6} x2={j.hip[0] - 1} y2={96} stroke={t.color.border} strokeWidth={2} /></> : null}
        {props.includes('pullbar') ? <Line x1={20} y1={5} x2={80} y2={5} stroke={kit} strokeWidth={3} /> : null}
        {props.includes('cable-high') ? <Line x1={96} y1={4} x2={hx} y2={hy} stroke={kit} strokeWidth={1.5} /> : null}
        {props.includes('cable-low') ? <Line x1={96} y1={94} x2={hx} y2={hy} stroke={kit} strokeWidth={1.5} /> : null}
        {bone(j.hip, j.knee)}{bone(j.knee, j.foot)}{bone(j.hip, j.shoulder)}{bone(j.shoulder, j.head)}{bone(j.shoulder, j.elbow)}{bone(j.elbow, j.hand)}
        <Circle cx={j.head[0]} cy={j.head[1]} r={5} fill={ink} />
        {props.includes('barbell') ? <><Line x1={hx - 3} y1={hy} x2={hx + 3} y2={hy} stroke={kit} strokeWidth={2} /><Circle cx={hx} cy={hy} r={7} fill="none" stroke={kit} strokeWidth={3} /></> : null}
        {props.includes('dumbbell') ? <Rect x={hx - 5} y={hy - 2.5} width={10} height={5} rx={2} fill={kit} /> : null}
        {props.includes('kettlebell') ? <Circle cx={hx} cy={hy + 4} r={4.5} fill={kit} /> : null}
      </Svg>
    </View>
  );
}
