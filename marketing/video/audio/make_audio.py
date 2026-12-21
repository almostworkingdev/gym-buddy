"""Synthesises original music and sound effects for the three Gym Buddy videos.

Writes out/<A|B|C>-music.wav (music + sound effects) and out/<A|B|C>-sfx.wav (sound effects only).
Everything is generated here, so there are no licensing questions. Run: python3 audio/make_audio.py
"""
import os
import wave

import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'out')
rng = np.random.default_rng(7)


def t(sec):
    return np.arange(int(sec * SR)) / SR


def place(buf, x, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf):
        return
    x = x[: len(buf) - i]
    buf[i : i + len(x)] += x * gain


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):  # one-pole; fine for these lengths
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def env(n, attack, release):
    e = np.ones(n)
    a, r = int(attack * SR), int(release * SR)
    if a:
        e[:a] = np.linspace(0, 1, a)
    if r:
        e[-r:] *= np.linspace(1, 0, r)
    return e


def note(n):
    return 440.0 * 2 ** ((n - 69) / 12)


# ---- instruments ----
def kick():
    x = t(0.4)
    f = 45 + 95 * np.exp(-x * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 9)


def hat():
    x = t(0.06)
    n = np.diff(rng.standard_normal(len(x) + 1))
    return n * np.exp(-x * 70) * 0.25


def clap():
    x = t(0.18)
    n = rng.standard_normal(len(x))
    burst = sum(np.exp(-np.clip(x - d, 0, None) * 60) * (x >= d) for d in (0, 0.012, 0.024))
    return lowpass(n, 2500) * burst * np.exp(-x * 18) * 0.9


def bass(n, dur):
    x = t(dur)
    f = note(n)
    w = sum(np.sin(2 * np.pi * f * k * x) / k for k in (1, 2, 3))
    return w * env(len(x), 0.005, 0.05) * np.exp(-x * 3) * 0.5


def pad(notes, dur, bright=1.0):
    x = t(dur)
    w = np.zeros(len(x))
    for n in notes:
        for det in (-0.12, 0.0, 0.11):
            w += np.sin(2 * np.pi * note(n + det) * x) + 0.25 * bright * np.sin(2 * np.pi * note(n + det) * 2 * x)
    return w / (len(notes) * 3) * env(len(x), min(0.6, dur / 3), min(0.8, dur / 3))


def pluck(n, dur=0.6):
    x = t(dur)
    return (np.sin(2 * np.pi * note(n) * x) + 0.3 * np.sin(2 * np.pi * note(n) * 3 * x)) * np.exp(-x * 7) * 0.5


# ---- sound effects ----
def whoosh(dur=0.45, up=True):
    x = t(dur)
    n = rng.standard_normal(len(x))
    shape = np.sin(np.pi * x / dur) ** 2
    hi = lowpass(n, 6000) - lowpass(n, 500 if up else 300)
    return hi * shape * 0.35


def tap():
    x = t(0.05)
    return np.sin(2 * np.pi * 1900 * x) * np.exp(-x * 140) * 0.5


def tick():
    x = t(0.03)
    return np.sin(2 * np.pi * 2600 * x) * np.exp(-x * 220) * 0.3


def pop():
    x = t(0.12)
    f = 520 + 600 * x / 0.12
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 30) * 0.6


def chime(base=880, dur=1.2):
    x = t(dur)
    return sum(np.sin(2 * np.pi * base * r * x) * g for r, g in ((1, 1), (1.5, 0.5), (2, 0.3))) * np.exp(-x * 4) * 0.25


def ring_fill(dur=1.4):
    x = t(dur)
    f = 300 + 600 * (x / dur) ** 1.5
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(x), 0.05, 0.2) * 0.22


def thud():
    x = t(0.5)
    return (np.sin(2 * np.pi * 55 * x) * np.exp(-x * 8) + lowpass(rng.standard_normal(len(x)), 300) * np.exp(-x * 12) * 0.6) * 0.9


def boom():
    x = t(2.0)
    f = 38 + 60 * np.exp(-x * 6)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 1.6) * 1.0


# ---- songs ----
BPM = 124
B = 60 / BPM
PROG = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [48, 52, 55, 59]), (55, [55, 59, 62])]  # Am F Cmaj7 G


def house(buf, start, end, drums=True, mute=()):
    """Four-on-the-floor house from start to end (seconds). `mute` is (from, to) ranges without drums."""
    beat = 0
    tt = start
    while tt < end - 0.01:
        bar = int(beat // 4)
        root, chord = PROG[(bar // 2) % 4]
        quiet = any(a <= tt < b for a, b in mute)
        if beat % 8 == 0:
            place(buf, pad([n + 12 for n in chord], min(8 * B, end - tt), 0.8), tt, 0.35)
        if drums and not quiet:
            place(buf, kick(), tt, 0.9)
            place(buf, hat(), tt + B / 2, 0.8)
            if beat % 2 == 1:
                place(buf, clap(), tt, 0.5)
            place(buf, bass(root - 12, B / 2 * 0.9), tt + B / 2, 0.55)
        tt += B
        beat += 1


def master(x, peak=0.89):
    return x / (np.abs(x).max() + 1e-9) * peak


def write(name, x):
    os.makedirs(OUT, exist_ok=True)
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2')
    stereo = np.repeat(pcm[:, None], 2, axis=1)
    with wave.open(os.path.join(OUT, name), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(stereo.tobytes())


def words(sfx, at, n, gap=0.16):
    for k in range(n):
        place(sfx, tick(), at + k * gap, 0.7)


def video_a():
    L = 30
    music, sfx = np.zeros(L * SR), np.zeros(L * SR)
    place(music, pad([57, 60, 64], 2.0, 0.5), 0, 0.3)
    house(music, 2.0, 27.0, mute=[(16.0, 19.0)])
    place(music, pad([57, 60, 64, 69], 3.0), 27.0, 0.5)
    place(music, kick(), 27.0, 1.0)
    # rest: muffle 14–16
    a, b = 14 * SR, 16 * SR
    music[a:b] = lowpass(music[a:b], 450) * 0.9
    words(sfx, 0.15, 5, 0.3)
    for at, f in ((2.0, thud), (1.75, whoosh), (4.0, whoosh), (9.0, whoosh), (11.0, whoosh), (24.0, whoosh)):
        place(sfx, f(), at)
    for k, at in enumerate((6.5, 6.95, 7.4, 7.85)):
        place(sfx, tick(), at, 0.9)
    place(sfx, pop(), 8.3)
    place(sfx, tap(), 9.7)
    for at in (11.7, 11.9):
        place(sfx, tick(), at, 0.8)
    place(sfx, tap(), 12.9)
    place(sfx, pop(), 13.0)
    place(sfx, chime(660, 1.0), 14.1, 0.6)
    place(sfx, thud(), 16.0)
    place(sfx, whoosh(0.3), 18.8)
    place(sfx, tap(), 19.5)
    place(sfx, pop(), 19.55)
    place(sfx, ring_fill(), 21.3)
    place(sfx, chime(), 22.75)
    place(sfx, chime(990, 2.0), 27.1, 0.8)
    return music, sfx


def video_b():
    L = 25
    music, sfx = np.zeros(L * SR), np.zeros(L * SR)
    for k, n in enumerate([69, 72, 76, 74, 72, 69, 67, 69, 72, 76]):
        place(music, pluck(n), 0.25 + k * 0.48, 0.5)
    place(music, pad([57, 64], 5.0, 0.3), 0, 0.25)
    # 5–9: silence, then the drop at 9
    place(music, boom(), 9.0, 1.0)
    house(music, 9.0, 23.0)
    place(music, pad([57, 60, 64, 69], 2.0), 23.0, 0.5)
    place(music, kick(), 23.0, 1.0)
    words(sfx, 0.1, 6, 0.22)
    words(sfx, 2.1, 3, 0.25)
    place(sfx, thud(), 4.0, 0.6)
    words(sfx, 5.1, 3, 0.25)
    words(sfx, 7.1, 5, 0.22)
    for at in (11.0, 17.0, 21.0):
        place(sfx, whoosh(), at)
    place(sfx, tap(), 14.0)
    place(sfx, pop(), 14.05)
    place(sfx, ring_fill(), 15.3)
    place(sfx, chime(), 16.7)
    place(sfx, chime(1175, 0.6), 19.3, 0.6)
    place(sfx, chime(990, 2.0), 23.1, 0.8)
    return music, sfx


def video_c():
    L = 35
    music, sfx = np.zeros(L * SR), np.zeros(L * SR)
    chords = [[50, 57, 61, 64], [47, 54, 57, 62], [43, 50, 54, 59], [45, 52, 57, 61]]  # Dmaj9-ish, Bm, G, A
    for k in range(8):
        place(music, pad([n + 12 for n in chords[k % 4]], 4.6, 0.4), k * 4.0, 0.5)
        place(music, bass(chords[k % 4][0] - 12, 3.8) * 0.6, k * 4.0, 0.5)
    place(music, pad([62, 66, 69, 74], 4.0, 0.6), 31.0, 0.6)
    place(music, bass(38, 4.0), 31.0, 0.5)
    for at in (4.0, 8.0, 12.0, 24.0, 28.0):
        place(sfx, whoosh(0.9), at - 0.3, 0.5)
    place(sfx, tick(), 13.5, 0.6)
    place(sfx, pop(), 14.0, 0.5)
    place(sfx, tap(), 17.5, 0.5)
    place(sfx, pop(), 17.55, 0.5)
    place(sfx, ring_fill(1.8), 20.6, 0.7)
    place(sfx, chime(), 22.4, 0.6)
    place(sfx, chime(1175, 2.5), 31.2, 0.7)
    fade = np.linspace(1, 0, 2 * SR)
    music[-2 * SR:] *= fade
    return music, sfx


for name, make in (('A', video_a), ('B', video_b), ('C', video_c)):
    music, sfx = make()
    fade = np.linspace(1, 0, int(0.6 * SR))
    mix = master(music * 0.7 + sfx * 0.9)
    mix[-len(fade):] *= fade
    write(f'{name}-music.wav', mix)
    write(f'{name}-sfx.wav', master(sfx, 0.7))
    print('wrote', name)
