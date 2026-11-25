/** Side-view stick figure in a 100×100 box, facing right. Angles in degrees. */
export interface Pose {
  hip: [number, number];
  torso: number; // 0 = upright, 90 = lying with head to the right, negative leans back
  thigh: number; // 0 = straight down, +90 = forward horizontal
  shin: number; // absolute, same convention as thigh
  upperArm: number; // 0 = hanging down, 90 = forward, 180 = overhead
  forearm: number; // absolute, same convention as upperArm
}
export type Prop = 'barbell' | 'dumbbell' | 'kettlebell' | 'bench' | 'cable-high' | 'cable-low' | 'pullbar' | 'seat';

const L = { torso: 26, neck: 8, thigh: 20, shin: 20, upper: 14, fore: 13 };
const rad = (d: number) => (d * Math.PI) / 180;
const step = ([x, y]: [number, number], len: number, deg: number): [number, number] =>
  [Math.round((x + len * Math.sin(rad(deg))) * 10) / 10, Math.round((y + len * Math.cos(rad(deg))) * 10) / 10];

export function joints(p: Pose) {
  const shoulder = step(p.hip, -L.torso, -p.torso);
  const head = step(shoulder, -L.neck, -p.torso);
  const knee = step(p.hip, L.thigh, p.thigh);
  const foot = step(knee, L.shin, p.shin);
  const elbow = step(shoulder, L.upper, p.upperArm);
  const hand = step(elbow, L.fore, p.forearm);
  return { hip: p.hip, shoulder, head, knee, foot, elbow, hand };
}

export const STANDING: Pose = { hip: [50, 55], torso: 0, thigh: 0, shin: 0, upperArm: 0, forearm: 0 };
