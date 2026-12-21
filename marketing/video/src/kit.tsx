import { loadFont } from '@remotion/fonts';
import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

loadFont({ family: 'Space Grotesk', url: staticFile('fonts/SpaceGrotesk_700Bold.ttf'), weight: '700' });
loadFont({ family: 'Inter', url: staticFile('fonts/Inter_400Regular.ttf'), weight: '400' });
loadFont({ family: 'Inter', url: staticFile('fonts/Inter_600SemiBold.ttf'), weight: '600' });

export const C = { bg: '#0C0C0D', surface: '#17171A', raised: '#222226', border: '#26262B', text: '#F4F4F5', muted: '#8D8D96', orange: '#FF6B35' };
export const FPS = 30;

// ---- phone geometry (screenshots are 1170 x 2532, plus a 120px status bar) ----
const SW = 1170;
const BAR = 120;
const SH = 2532 + BAR;
const K = 0.6; // screenshot px -> canvas px at camera scale 1
const PX = 540;
const PY = 1230;

export type Cam = { x: number; y: number; s: number; rx?: number; ry?: number; o?: number };
export type Key = Cam & { t: number; cut?: boolean; ease?: 'snap' | 'smooth' | 'slow' };

/** Camera that puts screenshot point (sx, sy) at canvas point (tx, ty) at scale s. */
export const focus = (sx: number, sy: number, s: number, tx = 540, ty = 1150, extra: Partial<Cam> = {}): Cam => ({
  x: tx - PX - (sx - SW / 2) * K * s,
  y: ty - PY - (sy + BAR - SH / 2) * K * s,
  s,
  ...extra,
});

const EASE = {
  snap: Easing.bezier(0.16, 1, 0.3, 1),
  smooth: Easing.bezier(0.65, 0, 0.35, 1),
  slow: Easing.bezier(0.45, 0, 0.2, 1),
};

export function camAt(keys: Key[], sec: number): Cam {
  if (sec <= keys[0].t) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (sec >= b.t) continue;
    if (b.cut) return a;
    // Moves take at most 1.6 s, then hold: feels like a camera, not a slide show.
    const span = Math.min(b.t - a.t, b.ease === 'slow' ? b.t - a.t : 1.6);
    const p = EASE[b.ease ?? 'snap'](Math.min(1, (sec - a.t) / span));
    const mix = (u = 0, v = 0) => u + (v - u) * p;
    return { x: mix(a.x, b.x), y: mix(a.y, b.y), s: mix(a.s, b.s), rx: mix(a.rx, b.rx), ry: mix(a.ry, b.ry), o: mix(a.o ?? 1, b.o ?? 1) };
  }
  return keys[keys.length - 1];
}

export type Overlay =
  | { kind: 'tap'; t: number; x: number; y: number }
  | { kind: 'ring'; t: number; until: number; dur: number; cx: number; cy: number; r: number; value: number }
  | { kind: 'select'; t: number; until: number; step: number; boxes: [number, number, number, number][] }
  | { kind: 'type'; t: number; until: number; x: number; y: number; w: number; h: number; text: string };

function Overlays({ list, sec }: { list: Overlay[]; sec: number }) {
  return (
    <>
      {list.map((o, i) => {
        const d = sec - o.t;
        if (d < 0) return null;
        if (o.kind === 'tap') {
          if (d > 0.6) return null;
          const p = d / 0.6;
          return <div key={i} style={{ position: 'absolute', left: o.x - 90, top: o.y + BAR - 90, width: 180, height: 180, borderRadius: 90, border: '6px solid rgba(255,255,255,0.8)', transform: `scale(${0.3 + p})`, opacity: 1 - p }} />;
        }
        if (o.kind === 'ring') {
          if (sec >= o.until) return null;
          const p = EASE.smooth(Math.min(1, d / o.dur)) * o.value;
          const c = 2 * Math.PI * o.r;
          return (
            <svg key={i} style={{ position: 'absolute', left: 0, top: BAR }} width={SW} height={2532}>
              <circle cx={o.cx} cy={o.cy} r={o.r} stroke={C.bg} strokeWidth={30} fill="none" />
              <circle cx={o.cx} cy={o.cy} r={o.r} stroke={C.raised} strokeWidth={18} fill="none" />
              <circle cx={o.cx} cy={o.cy} r={o.r} stroke={C.orange} strokeWidth={18} fill="none" strokeLinecap="round"
                strokeDasharray={`${c * p} ${c}`} transform={`rotate(-90 ${o.cx} ${o.cy})`} />
            </svg>
          );
        }
        if (o.kind === 'select') {
          if (sec >= o.until) return null;
          const idx = Math.min(o.boxes.length - 1, Math.floor(d / o.step));
          const [x, y, w, h] = o.boxes[idx];
          return <div key={i} style={{ position: 'absolute', left: x, top: y + BAR, width: w, height: h, borderRadius: 36, border: `5px solid ${C.text}`, background: 'rgba(255,255,255,0.06)' }} />;
        }
        if (sec >= o.until) return null;
        const n = Math.min(o.text.length, Math.floor(d / 0.2) + 1);
        return (
          <div key={i} style={{ position: 'absolute', left: o.x, top: o.y + BAR, width: o.w, height: o.h, background: C.bg, display: 'flex', alignItems: 'center', fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: 90, color: C.text }}>
            {o.text.slice(0, n)}<span style={{ width: 5, height: 80, background: C.orange, marginLeft: 6, opacity: Math.floor(d * 3) % 2 ? 0 : 1 }} />
          </div>
        );
      })}
    </>
  );
}

function StatusBar({ airplane }: { airplane: boolean }) {
  return (
    <div style={{ height: BAR, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 90px 0', color: C.text, fontFamily: 'Inter', fontWeight: 600, fontSize: 44 }}>
      <span>9:41</span>
      <span style={{ display: 'flex', gap: 22, alignItems: 'center' }}>
        {airplane
          ? <svg width="54" height="54" viewBox="0 0 24 24"><path fill={C.text} d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" /></svg>
          : <span style={{ display: 'flex', gap: 5, alignItems: 'flex-end' }}>{[14, 22, 30, 38].map((h) => <span key={h} style={{ width: 9, height: h, background: C.text, borderRadius: 2 }} />)}</span>}
        <span style={{ width: 80, height: 38, border: `3px solid ${C.muted}`, borderRadius: 11, padding: 4 }}><span style={{ display: 'block', width: '78%', height: '100%', background: C.text, borderRadius: 5 }} /></span>
      </span>
    </div>
  );
}

export type ScreenCue = { t: number; src: string; cut?: boolean };

/** The phone: frame, status bar, screenshots that crossfade, overlays that follow the camera. */
export function Phone({ keys, screens, overlays = [], shakes = [], airplane = [] }: { keys: Key[]; screens: ScreenCue[]; overlays?: Overlay[]; shakes?: [number, number][]; airplane?: [number, number][] }) {
  const frame = useCurrentFrame();
  const sec = frame / FPS;
  const cam = camAt(keys, sec);
  const shake = shakes.some(([a, b]) => sec >= a && sec < b) ? Math.sin(frame * 2.3) * 10 : 0;
  const cur = [...screens].reverse().findIndex((s) => s.t <= sec);
  const idx = cur < 0 ? 0 : screens.length - 1 - cur;
  const fadeIn = (i: number) => (screens[i].cut ? 1 : Math.min(1, (sec - screens[i].t) / 0.22));
  const air = airplane.some(([a, b]) => sec >= a && sec < b);
  const ry = cam.ry ?? 0;
  return (
    <AbsoluteFill style={{ perspective: 2600, opacity: cam.o ?? 1 }}>
      <div style={{
        position: 'absolute', left: PX - (SW * K) / 2 - 22, top: PY - (SH * K) / 2 - 22, width: SW * K + 44, height: SH * K + 44,
        transform: `translate(${cam.x + shake}px, ${cam.y + shake * 0.4}px) scale(${cam.s}) rotateX(${cam.rx ?? 0}deg) rotateY(${ry}deg)`,
        borderRadius: 112, background: 'linear-gradient(145deg,#3a3a40,#151517 40%,#2a2a2e)', padding: 22,
        boxShadow: '0 80px 160px rgba(0,0,0,0.7), inset 0 0 0 2px rgba(255,255,255,0.12)',
      }}>
        <div style={{ position: 'relative', width: SW * K, height: SH * K, borderRadius: 92, overflow: 'hidden', background: C.bg }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: SW, height: SH, transform: `scale(${K})`, transformOrigin: '0 0' }}>
            <StatusBar airplane={air} />
            {screens.map((s, i) => (i === idx || i === idx - 1) && (
              <Img key={i} src={staticFile(`s/${s.src}.png`)} style={{ position: 'absolute', left: 0, top: BAR, width: SW, height: 2532, opacity: i === idx ? fadeIn(i) : 1 }} />
            ))}
            <Overlays list={overlays} sec={sec} />
          </div>
          <div style={{ position: 'absolute', left: '50%', top: 18, width: 190, height: 54, marginLeft: -95, borderRadius: 27, background: '#000' }} />
          {/* glass reflection that slides with the tilt */}
          <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(${115 + ry}deg, rgba(255,255,255,0) 35%, rgba(255,255,255,0.07) 50%, rgba(255,255,255,0) 62%)`, transform: `translateX(${ry * 6}px)` }} />
        </div>
      </div>
    </AbsoluteFill>
  );
}

export type TextCue = { t: number; dur: number; text: string; sub?: string; y?: number; size?: number; hard?: boolean; wordByWord?: boolean };

/** Big type that rises out of a blur, word by word, and blurs away at the end. */
export function Kinetic({ cues }: { cues: TextCue[] }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  return (
    <AbsoluteFill>
      {cues.map((c, i) => {
        if (sec < c.t || sec >= c.t + c.dur) return null;
        const local = (sec - c.t) * fps;
        const outP = c.hard ? 0 : interpolate(sec, [c.t + c.dur - 0.25, c.t + c.dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const words = c.text.split(' ');
        return (
          <div key={i} style={{ position: 'absolute', left: 80, right: 80, top: c.y ?? 220, textAlign: 'center', opacity: 1 - outP, filter: `blur(${outP * 14}px)` }}>
            <div style={{ fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: c.size ?? 96, lineHeight: 1.04, color: C.text, letterSpacing: -2 }}>
              {words.map((w, j) => {
                const p = c.hard ? 1 : spring({ frame: local - (c.wordByWord ? j * 4 : j * 1.5), fps, config: { damping: 18, mass: 0.6 } });
                return <span key={j} style={{ display: 'inline-block', marginRight: '0.24em', opacity: p, transform: `translateY(${(1 - p) * 50}px)`, filter: `blur(${(1 - p) * 12}px)` }}>{w}</span>;
              })}
            </div>
            {c.sub ? (
              <div style={{ marginTop: 26, fontFamily: 'Inter', fontWeight: 600, fontSize: 46, color: C.muted, opacity: spring({ frame: local - 8, fps, config: { damping: 20 } }) }}>{c.sub}</div>
            ) : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
}

/** Graphite room with a slow light sweep; black where the script says black. */
export function Backdrop({ black = [] }: { black?: [number, number][] }) {
  const frame = useCurrentFrame();
  const sec = frame / FPS;
  const isBlack = black.some(([a, b]) => sec >= a && sec < b);
  const lx = 50 + Math.sin(frame / 90) * 18;
  return (
    <AbsoluteFill style={{ background: isBlack ? '#000' : `radial-gradient(120% 80% at ${lx}% 38%, #1e1e22 0%, #121214 45%, ${C.bg} 100%)` }} />
  );
}

/** End card: icon springs in, then the name and the promise. */
export function EndCard({ t, title, lines }: { t: number; title: string; lines: string[] }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - t * fps;
  if (local < 0) return null;
  const p = spring({ frame: local, fps, config: { damping: 14, mass: 0.8 } });
  const q = (k: number) => spring({ frame: local - k, fps, config: { damping: 20 } });
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', background: C.bg, opacity: Math.min(1, local / 6) }}>
      <Img src={staticFile('icon.png')} style={{ width: 300, height: 300, borderRadius: 68, transform: `scale(${0.6 + 0.4 * p})`, opacity: p, boxShadow: '0 40px 120px rgba(255,107,53,0.18)' }} />
      <div style={{ marginTop: 70, fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: 120, color: C.text, letterSpacing: -3, opacity: q(6), transform: `translateY(${(1 - q(6)) * 30}px)` }}>{title}</div>
      {lines.map((l, i) => (
        <div key={l} style={{ marginTop: i ? 10 : 30, fontFamily: 'Inter', fontWeight: 600, fontSize: 54, color: C.muted, opacity: q(14 + i * 6), transform: `translateY(${(1 - q(14 + i * 6)) * 24}px)` }}>{l}</div>
      ))}
    </AbsoluteFill>
  );
}
