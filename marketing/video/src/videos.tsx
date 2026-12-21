import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Backdrop, C, EndCard, focus, Kinetic, Key, Overlay, Phone, ScreenCue, TextCue } from './kit';

// Screenshot coordinates (1170 x 2532, from the 1.9.0 web build at 3x).
const RING = { cx: 324, cy: 486, r: 135 }; // protein ring on Food
const DONE1 = [1026, 1158] as const; // set 1 done button on the workout screen
const NEXT_AFTER_REST = [1026, 977] as const; // set 2 (next, orange) once the rest starts
const INTENSITY: [number, number, number, number][] = [[24, 425, 1122, 230], [24, 725, 1122, 230], [24, 970, 1122, 230], [24, 1210, 1122, 230]];
const HERO = { x: 0, y: 70, s: 0.92, rx: 6, ry: -12 };
const FULL = { x: 0, y: 70, s: 0.9 };

type Spec = {
  black?: [number, number][];
  text: TextCue[];
  keys: Key[];
  screens: ScreenCue[];
  overlays?: Overlay[];
  shakes?: [number, number][];
  airplane?: [number, number][];
  end: { t: number; title: string; lines: string[] };
};

function Video({ spec }: { spec: Spec }) {
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Backdrop black={spec.black} />
      <Phone keys={spec.keys} screens={spec.screens} overlays={spec.overlays} shakes={spec.shakes} airplane={spec.airplane} />
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(12,12,13,1) 0%, rgba(12,12,13,1) 17%, rgba(12,12,13,0.75) 25%, rgba(12,12,13,0) 36%)' }} />
      <Kinetic cues={spec.text} />
      <EndCard {...spec.end} />
    </AbsoluteFill>
  );
}

const hidden = { x: 0, y: 700, s: 0.55, rx: 25, o: 0 };

// ---- A: Your entire workout in one app (30 s) ----
const A: Spec = {
  black: [[0, 2]],
  text: [
    { t: 0.1, dur: 1.9, text: 'What am I training today?', y: 820, wordByWord: true },
    { t: 2.0, dur: 2, text: 'Gym Buddy.' },
    { t: 4.0, dur: 2, text: 'A plan built around you.' },
    { t: 6.0, dur: 3, text: 'Pick your intensity.' },
    { t: 9.0, dur: 2, text: 'Let’s warm up.' },
    { t: 11.0, dur: 3, text: 'Log your sets.' },
    { t: 14.0, dur: 2, text: 'Take a breather.' },
    { t: 16.0, dur: 3, text: 'Machine taken?', hard: true },
    { t: 19.0, dur: 2, text: 'Swap it.' },
    { t: 21.0, dur: 3, text: 'Hit your protein goal.' },
    { t: 24.0, dur: 3, text: 'Watch yourself get stronger.' },
  ],
  keys: [
    { t: 0, ...hidden },
    { t: 1.95, ...hidden },
    { t: 2.0, ...hidden, y: 500, cut: true },
    { t: 2.7, ...HERO },
    { t: 4.0, ...focus(585, 900, 1.05), cut: true },
    { t: 6.0, ...focus(585, 1500, 1.05), ease: 'slow' },
    { t: 6.0, ...focus(585, 830, 1.0), cut: true },
    { t: 9.0, ...focus(585, 830, 1.05), ease: 'slow' },
    { t: 9.0, ...focus(585, 2150, 1.3, 540, 1250), cut: true },
    { t: 9.85, ...focus(585, 2150, 1.3, 540, 1250) },
    { t: 9.9, ...focus(585, 700, 1.25), cut: true },
    { t: 11.0, ...focus(585, 760, 1.3), ease: 'slow' },
    { t: 11.0, ...focus(585, 1157, 1.5), cut: true },
    { t: 13.04, ...focus(585, 1157, 1.55) },
    { t: 13.05, ...focus(585, 767, 1.55), cut: true },
    { t: 14.0, ...focus(585, 767, 1.55) },
    { t: 15.0, ...focus(585, 2250, 1.15, 540, 1450) },
    { t: 16.0, ...focus(585, 870, 1.45), cut: true },
    { t: 19.0, ...focus(585, 1000, 1.4), ease: 'slow' },
    { t: 21.0, ...focus(RING.cx, RING.cy, 2.1, 540, 1150), cut: true },
    { t: 24.0, ...focus(RING.cx + 150, RING.cy + 60, 1.7, 540, 1150), ease: 'slow' },
    { t: 24.0, ...focus(585, 1890, 1.45, 540, 1250), cut: true },
    { t: 25.5, ...focus(585, 1890, 1.5, 540, 1250), ease: 'slow' },
    { t: 25.5, ...focus(585, 1270, 1.3, 540, 1250), cut: true },
    { t: 27.0, ...focus(585, 1270, 1.35, 540, 1250), ease: 'slow' },
  ],
  screens: [
    { t: 0, src: 'home' }, { t: 4.0, src: 'routine', cut: true }, { t: 6.0, src: 'intensity', cut: true },
    { t: 9.0, src: 'setup', cut: true }, { t: 9.9, src: 'warmup' }, { t: 11.0, src: 'workout', cut: true },
    { t: 12.6, src: 'typed' }, { t: 13.05, src: 'rest', cut: true }, { t: 16.0, src: 'menu', cut: true },
    { t: 17.7, src: 'taken' }, { t: 21.0, src: 'food', cut: true }, { t: 24.0, src: 'strength', cut: true },
    { t: 25.5, src: 'progress', cut: true },
  ],
  overlays: [
    { kind: 'select', t: 6.5, until: 9.0, step: 0.45, boxes: [...INTENSITY, INTENSITY[1]] },
    { kind: 'tap', t: 8.3, x: 585, y: 840 },
    { kind: 'tap', t: 9.65, x: 585, y: 2226 },
    { kind: 'type', t: 11.6, until: 12.6, x: 150, y: 1090, w: 330, h: 130, text: '80' },
    { kind: 'tap', t: 12.9, x: DONE1[0], y: DONE1[1] },
    { kind: 'tap', t: 17.5, x: 400, y: 864 },
    { kind: 'tap', t: 19.5, x: 500, y: 966 },
    { kind: 'ring', t: 21.3, until: 24.0, dur: 1.4, ...RING, value: 103 / 135 },
  ],
  shakes: [[16.0, 16.45]],
  end: { t: 27.0, title: 'Gym Buddy.', lines: ['Free. No ads. No account.'] },
};

// ---- B: I just wanted to work out (25 s) ----
const B: Spec = {
  black: [[0, 9]],
  text: [
    { t: 0.1, dur: 1.9, text: 'I just wanted to track my workouts.', y: 780, wordByWord: true },
    { t: 2.0, dur: 2, text: 'Without another account.', y: 820 },
    { t: 4.0, dur: 1, text: 'Without ads.', y: 820, hard: true },
    { t: 5.0, dur: 2, text: 'Without a subscription.', y: 820 },
    { t: 7.0, dur: 2, text: 'So I built my own.', y: 820, wordByWord: true },
    { t: 9.0, dur: 2, text: 'Meet Gym Buddy.' },
    { t: 11.0, dur: 2, text: 'Personalised routines.' },
    { t: 13.0, dur: 2, text: 'Workout tracking.' },
    { t: 15.0, dur: 2, text: 'Protein tracking.', hard: true },
    { t: 17.0, dur: 2, text: 'Progress tracking.' },
    { t: 19.0, dur: 2, text: 'Works offline.', sub: 'Logging and tracking need no signal.' },
    { t: 21.0, dur: 2, text: 'Your data stays on your phone.' },
  ],
  keys: [
    { t: 0, ...hidden },
    { t: 8.95, ...hidden },
    { t: 9.0, ...hidden, y: 450, s: 0.7, cut: true },
    { t: 9.6, ...HERO },
    { t: 11.0, ...focus(585, 900, 1.05), cut: true },
    { t: 13.0, ...focus(585, 1500, 1.05), ease: 'slow' },
    { t: 13.0, ...focus(585, 1157, 1.5), cut: true },
    { t: 14.04, ...focus(585, 1157, 1.5) },
    { t: 14.05, ...focus(585, 767, 1.5), cut: true },
    { t: 14.3, ...focus(585, 767, 1.5) },
    { t: 15.0, ...focus(NEXT_AFTER_REST[0], NEXT_AFTER_REST[1], 4.2, 540, 1150), ease: 'smooth' },
    // match cut: the orange done button becomes the protein ring (same size on screen)
    { t: 15.0, ...focus(RING.cx, RING.cy, (168 * 4.2) / 288, 540, 1150), cut: true },
    { t: 17.0, ...focus(RING.cx + 120, RING.cy + 80, 1.6, 540, 1150) },
    { t: 17.0, ...focus(585, 1270, 1.3, 540, 1250), cut: true },
    { t: 18.0, ...focus(585, 1270, 1.32, 540, 1250), ease: 'slow' },
    { t: 18.0, ...focus(585, 1890, 1.45, 540, 1250), cut: true },
    { t: 19.0, ...focus(585, 1890, 1.5, 540, 1250), ease: 'slow' },
    { t: 19.0, ...focus(900, -60, 1.7, 540, 640), cut: true },
    { t: 20.2, ...focus(585, 1157, 1.4) },
    { t: 21.0, ...focus(585, 900, 2.2), cut: true },
    { t: 23.0, x: 0, y: 140, s: 0.62, ease: 'smooth' },
  ],
  screens: [
    { t: 0, src: 'home' }, { t: 11.0, src: 'routine', cut: true }, { t: 13.0, src: 'typed', cut: true },
    { t: 14.05, src: 'rest', cut: true }, { t: 15.0, src: 'food', cut: true }, { t: 17.0, src: 'progress', cut: true },
    { t: 18.0, src: 'strength', cut: true }, { t: 19.0, src: 'typed', cut: true }, { t: 21.0, src: 'home', cut: true },
  ],
  overlays: [
    { kind: 'tap', t: 13.9, x: DONE1[0], y: DONE1[1] },
    { kind: 'ring', t: 15.3, until: 17.0, dur: 1.4, ...RING, value: 103 / 135 },
  ],
  airplane: [[19.0, 21.0]],
  end: { t: 23.0, title: 'Gym Buddy.', lines: ['100% free.'] },
};

// ---- C: Built around you (35 s) ----
const C35: Spec = {
  text: [
    { t: 0.4, dur: 3.6, text: 'Every workout starts somewhere.', wordByWord: true },
    { t: 4.0, dur: 4, text: 'Your goals.' },
    { t: 8.0, dur: 4, text: 'Your schedule.' },
    { t: 12.0, dur: 4, text: 'Your pace.' },
    { t: 16.0, dur: 4, text: 'Every rep.' },
    { t: 20.0, dur: 4, text: 'Every gram.', hard: true },
    { t: 24.0, dur: 4, text: 'Every little victory.' },
    { t: 28.0, dur: 3, text: 'All yours.' },
  ],
  keys: [
    { t: 0, x: 760, y: 120, s: 0.95, ry: -62, o: 0 },
    { t: 4.0, x: 330, y: 90, s: 0.95, ry: -38, ease: 'slow' },
    { t: 4.0, ...focus(585, 1000, 1.7, 540, 1150, { ry: -6 }), cut: true },
    { t: 8.0, ...focus(585, 1450, 1.7, 540, 1150, { ry: 6 }), ease: 'slow' },
    { t: 8.0, ...focus(585, 650, 1.4, 540, 1150, { rx: 6 }), cut: true },
    { t: 12.0, ...focus(585, 1650, 1.4, 540, 1150, { rx: -4 }), ease: 'slow' },
    { t: 12.0, ...focus(585, 830, 1.15), cut: true },
    { t: 16.0, ...focus(585, 900, 1.2), ease: 'slow' },
    { t: 16.0, ...focus(780, 1157, 2.2), cut: true },
    { t: 17.54, ...focus(800, 1157, 2.3), ease: 'slow' },
    { t: 17.55, ...focus(800, 767, 2.3), cut: true },
    { t: 18.6, ...focus(800, 767, 2.3) },
    { t: 20.0, ...focus(NEXT_AFTER_REST[0], NEXT_AFTER_REST[1], 4.4, 540, 1150), ease: 'smooth' },
    { t: 20.0, ...focus(RING.cx, RING.cy, (168 * 4.4) / 288, 540, 1150), cut: true },
    { t: 24.0, ...focus(RING.cx + 160, RING.cy + 90, 1.5, 540, 1150), ease: 'slow' },
    { t: 24.0, ...focus(300, 1890, 1.6, 540, 1250), cut: true },
    { t: 28.0, ...focus(900, 1890, 1.6, 540, 1250), ease: 'slow' },
    { t: 28.0, x: 0, y: 120, s: 0.8, ry: 38, rx: 4, cut: true },
    { t: 31.0, x: 0, y: 100, s: 0.88, ry: 0, rx: 0, ease: 'slow' },
  ],
  screens: [
    { t: 0, src: 'home' }, { t: 4.0, src: 'build', cut: true }, { t: 8.0, src: 'week', cut: true },
    { t: 12.0, src: 'intensity', cut: true }, { t: 16.0, src: 'typed', cut: true }, { t: 17.55, src: 'rest', cut: true },
    { t: 20.0, src: 'food', cut: true }, { t: 24.0, src: 'strength', cut: true }, { t: 28.0, src: 'home', cut: true },
  ],
  overlays: [
    { kind: 'select', t: 13.5, until: 16.0, step: 0.5, boxes: [INTENSITY[0], INTENSITY[1]] },
    { kind: 'tap', t: 17.45, x: DONE1[0], y: DONE1[1] },
    { kind: 'ring', t: 20.6, until: 24.0, dur: 1.8, ...RING, value: 103 / 135 },
  ],
  end: { t: 31.0, title: 'Gym Buddy.', lines: ['Train on your terms.'] },
};

export const VideoA = () => <Video spec={A} />;
export const VideoB = () => <Video spec={B} />;
export const VideoC = () => <Video spec={C35} />;
