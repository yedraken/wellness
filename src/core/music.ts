import { bandpass, blank, both, finish, hp1, loop, lp1, pinkSource, put, RATE, rng, secs, strike, TAU, through, white, type Stereo, type TrackId } from './sounds';

/**
 * Focus music that keeps changing. Each piece is several parts whose lengths don't line up (16 bars against
 * 12 against 20...), all in one scale so any overlap sounds right, and each part drifts in and out at its own
 * pace. The same moment doesn't come round again for half an hour or more, so there's nothing to start
 * listening for. No words, no builds, no drops.
 *
 * The focus pulse is added live by the player, not baked in, so its strength can change while it plays.
 * Every tempo here divides evenly into it, so the pulse sits on the beat.
 */
export const PULSE_HZ = 16;
export interface Part { id: string; bars: number; level: number; /** Fades between full and (1 - depth) this often, in seconds. */ drift?: { every: number; depth: number } }
export interface Track { id: TrackId; bpm: number; pulse: boolean; parts: Part[] }

const TRACK: Record<TrackId, Track> = {
  tide: { id: 'tide', bpm: 60, pulse: true, parts: [{ id: 'pad', bars: 16, level: 1 }, { id: 'low', bars: 12, level: 0.8, drift: { every: 113, depth: 0.35 } }, { id: 'glass', bars: 20, level: 0.5, drift: { every: 149, depth: 1 } }, { id: 'air', bars: 9.25, level: 0.35, drift: { every: 71, depth: 0.6 } }] },
  drive: { id: 'drive', bpm: 120, pulse: true, parts: [{ id: 'beat', bars: 8, level: 0.8, drift: { every: 193, depth: 0.45 } }, { id: 'bass', bars: 12, level: 0.8 }, { id: 'arp', bars: 20, level: 0.55, drift: { every: 97, depth: 0.85 } }, { id: 'pad', bars: 28, level: 0.8, drift: { every: 131, depth: 0.4 } }, { id: 'far', bars: 36, level: 0.4, drift: { every: 167, depth: 1 } }] },
  keys: { id: 'keys', bpm: 80, pulse: true, parts: [{ id: 'chords', bars: 16, level: 1 }, { id: 'beat', bars: 8, level: 0.65, drift: { every: 211, depth: 0.5 } }, { id: 'tune', bars: 28, level: 0.5, drift: { every: 127, depth: 1 } }, { id: 'soft', bars: 20, level: 0.45, drift: { every: 89, depth: 1 } }, { id: 'dust', bars: 10.5, level: 0.3 }] },
  wood: { id: 'wood', bpm: 96, pulse: true, parts: [{ id: 'one', bars: 6, level: 0.8, drift: { every: 101, depth: 0.5 } }, { id: 'two', bars: 10, level: 0.65, drift: { every: 137, depth: 0.8 } }, { id: 'three', bars: 14, level: 0.5, drift: { every: 79, depth: 1 } }, { id: 'pad', bars: 24, level: 0.75, drift: { every: 163, depth: 0.4 } }, { id: 'shaker', bars: 4, level: 0.22, drift: { every: 181, depth: 0.9 } }] },
  float: { id: 'float', bpm: 60, pulse: false, parts: [{ id: 'pad', bars: 20, level: 1, drift: { every: 10, depth: 0.45 } }, { id: 'low', bars: 14, level: 0.6, drift: { every: 107, depth: 0.5 } }, { id: 'glass', bars: 22, level: 0.4, drift: { every: 139, depth: 1 } }, { id: 'air', bars: 10.25, level: 0.35, drift: { every: 10, depth: 0.7 } }] },
};
export const track = (id: TrackId): Track => TRACK[id];
export const barSecs = (t: Track) => 240 / t.bpm;
export const partSecs = (t: Track, p: Part) => p.bars * barSecs(t);
export type PartKey = `${TrackId}/${string}`;

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
type Tone = [ratio: number, level: number, fade: number][];
const GLASS: Tone = [[1, 1, 1.9], [2.005, 0.28, 1], [4.1, 0.07, 0.35]];
const RHODES: Tone = [[1, 1, 0.8], [2, 0.22, 0.45], [4.02, 0.06, 0.12]];
const MARIMBA: Tone = [[1, 1, 0.24], [3.93, 0.2, 0.06], [9.3, 0.05, 0.02]];
const KALIMBA: Tone = [[1, 1, 0.55], [2.0, 0.12, 0.3], [5.6, 0.12, 0.05]];
const PLUCK: Tone = [[1, 1, 0.13], [2, 0.42, 0.09], [3, 0.2, 0.05], [4, 0.08, 0.03]];
const BASS: Tone = [[1, 1, 0.17], [2, 0.5, 0.12], [3, 0.16, 0.07]];

/** One long note that swells in and out: slightly detuned pairs, rich enough in the middle for the pulse to work on. */
function held(b: Stereo, at: number, dur: number, f: number, amp: number, pan: number, seed: number, bright = 1) {
  const r = rng(seed), n = secs(dur);
  const v = ([[1, 1], [2, 0.42 * bright], [3, 0.2 * bright], [4, 0.09 * bright]] as const).flatMap(([h, l]) => [-1, 1].map((d) => { const w = (TAU * f * h * (1 + d * (0.0009 + r() * 0.0012))) / RATE, p = r() * TAU; return { c: Math.cos(w), s: Math.sin(w), x: Math.sin(p), y: Math.cos(p), l: l * 0.5 }; }));
  put(b, at, n, pan, (i) => {
    let o = 0; // each partial is a point going round a circle, far cheaper than calling sin() every time
    for (const p of v) { o += p.x * p.l; const x = p.x * p.c + p.y * p.s; p.y = p.y * p.c - p.x * p.s; p.x = x; }
    return o * amp * Math.sin((Math.PI * i) / n) ** 1.2;
  });
}
/** Overlapping chords all the way round the loop, so there's never a gap. */
function pads(len: number, chords: number[][], seed: number, bright: number): Stereo {
  const b = blank(len), each = len / RATE / chords.length;
  chords.forEach((c, k) => c.forEach((m, j) => held(b, secs((k - 0.45) * each), each * 1.9, hz(m), 1 / Math.sqrt(c.length) / (1 + j * 0.12), ((j % 2 ? 1 : -1) * (0.2 + j * 0.12)), seed + k * 17 + j, bright)));
  return b;
}
/** A few notes with room between them, each with fading echoes. `sway` keeps the line moving by small steps. */
function sparse(len: number, notes: number[], seed: number, tone: Tone, gap: [number, number], grid: number, echo: number): Stereo {
  const b = blank(len), r = rng(seed), total = len / RATE; let t = gap[0] * r(), n = Math.floor(notes.length / 2);
  while (t < total - 0.5) {
    n = Math.max(0, Math.min(notes.length - 1, n + Math.round(r() * 4 - 2)));
    const at = Math.round(t / grid) * grid, a = 0.5 + r() * 0.5, pan = r() * 1.3 - 0.65;
    [1, 0.36, 0.17, 0.08].forEach((k, j) => strike(b, secs(at + j * echo), hz(notes[n]), a * k, j % 2 ? -pan : pan, tone, 0.012));
    t += gap[0] + r() * (gap[1] - gap[0]);
  }
  return b;
}
const air = (len: number, seed: number, lo: number, hi: number) => both((s) => { const p = pinkSource(rng(s)), h = hp1(lo), l = lp1(hi); return loop(len, () => l(h(p()))); }, seed);
const soften = (b: Stereo, f: number) => through(b, () => { const a = lp1(f), c = lp1(f * 1.6); return (x) => c(a(x)); });
function kick(b: Stereo, at: number, amp: number) { let ph = 0; put(b, at, secs(0.3), 0, (i) => { const t = i / RATE; ph += (TAU * (47 + 70 * Math.exp(-t * 30))) / RATE; return amp * Math.sin(ph) * Math.exp(-t * 13) * Math.min(1, i / 60); }); }
function tap(b: Stereo, at: number, amp: number, f: number, fade: number, pan: number, seed: number) { const w = white(rng(seed)), h = hp1(f), n = secs(fade * 6); put(b, at, n, pan, (i) => amp * h(w()) * Math.exp(-i / RATE / fade) * Math.min(1, i / 24)); }
function brush(b: Stereo, at: number, amp: number, f: number, fade: number, seed: number) { const w = white(rng(seed)), p = bandpass(f, 1); put(b, at, secs(fade * 6), 0.06, (i) => amp * p.run(w()) * Math.exp(-i / RATE / fade) * Math.min(1, i / 60)); }

const MAKE: Record<TrackId, Record<string, (len: number, beat: number) => Stereo>> = {
  // D minor with an open ninth and eleventh, over a D that never moves.
  tide: {
    pad: (len) => finish(soften(pads(len, [[50, 57, 60, 64, 69], [53, 57, 60, 67], [48, 55, 62, 64, 69], [50, 57, 62, 65, 72]], 201, 1), 2600), 0.095),
    low: (len) => { const b = blank(len); ([[0, 38], [16, 38], [32, 45]] as const).forEach(([t, m], k) => { held(b, secs(t - 5), 26, hz(m), 1, 0, 220 + k, 0.7); held(b, secs(t - 5), 26, hz(m - 12), 0.6, 0, 230 + k, 0.3); }); return finish(b, 0.1); },
    glass: (len) => finish(sparse(len, [62, 64, 69, 72, 74, 76, 81], 240, GLASS, [3, 8], 0.5, 0.75), 0.05),
    air: (len) => finish(air(len, 250, 500, 1800), 0.05),
  },
  drive: {
    beat: (len, q) => {
      const b = blank(len), beats = Math.round(len / RATE / q);
      for (let k = 0; k < beats; k++) { kick(b, secs(k * q), 0.8); tap(b, secs((k + 0.5) * q), 0.13, 6500, 0.03, 0.2, 300 + k); if (k % 2) brush(b, secs(k * q), 0.26, 1900, 0.045, 340 + k); for (const s of [0.25, 0.75]) tap(b, secs((k + s) * q), 0.035 + (k % 3) * 0.012, 8000, 0.014, -0.3, 380 + k * 3 + s * 4); }
      return finish(soften(b, 6500), 0.085);
    },
    bass: (len, q) => { const b = blank(len), line = [38, 38, 50, 38, 38, 45, 38, 48, 38, 38, 50, 38, 41, 41, 45, 43]; const n = Math.round(len / RATE / (q / 2)); for (let k = 0; k < n; k++) strike(b, secs((k * q) / 2), hz(line[k % 16]), k % 2 ? 0.75 : 1, 0, BASS, 0.008); return finish(soften(b, 900), 0.1); },
    arp: (len, q) => { const b = blank(len), r = rng(420), notes = [62, 65, 67, 69, 72, 74, 77], shape = [0, 2, 4, 3, 1, 4, 2, 5, 0, 3, 4, 6, 1, 3, 2, 4]; const n = Math.round(len / RATE / (q / 4)); for (let k = 0; k < n; k++) { const m = notes[(shape[k % 16] + Math.floor(k / 32) * 2) % 7], a = 0.5 + 0.35 * Math.sin((TAU * k) / 64) + r() * 0.15; strike(b, secs((k * q) / 4), hz(m), a, Math.sin((TAU * k) / 24) * 0.5, PLUCK, 0.004); strike(b, secs((k * q) / 4 + q * 0.75), hz(m), a * 0.28, -Math.sin((TAU * k) / 24) * 0.6, PLUCK, 0.004); } return finish(soften(b, 3400), 0.06); },
    pad: (len) => finish(soften(pads(len, [[50, 57, 65, 69], [48, 57, 64, 67], [53, 60, 67, 69], [50, 57, 62, 67], [45, 57, 60, 67], [48, 55, 62, 69], [50, 57, 60, 65]], 440, 1.1), 2200), 0.08),
    far: (len) => finish(sparse(len, [69, 72, 74, 77, 79, 81], 460, GLASS, [4, 9], 0.5, 0.375), 0.045),
  },
  // Fmaj9, Em7, Dm9, Cmaj7, and the tune stays on the five notes that fit all of them.
  keys: {
    chords: (len, q) => {
      const b = blank(len), r = rng(500), set = [[41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [38, 57, 60, 64, 65], [36, 55, 59, 64, 67], [41, 57, 60, 64, 69], [40, 55, 62, 64, 67], [45, 55, 60, 64, 67], [36, 55, 59, 62, 64]];
      for (let bar = 0; bar < 16; bar++) { const [root, ...c] = set[bar % 8], t = (x: number) => secs((bar * 4 + x) * q + r() * 0.012); for (const [x, a] of [[0, 0.8], [bar % 2 ? 2.5 : 1.75, 0.4]] as const) c.forEach((m, j) => strike(b, t(x) + secs(j * 0.02), hz(m), a, (j - 1.5) * 0.28, RHODES, 0.012, 4)); strike(b, t(0), hz(root), 1.5, 0, [[1, 1, 0.55], [2, 0.14, 0.2]], 0.014); strike(b, t(2.75), hz(root), 0.9, 0, [[1, 1, 0.35], [2, 0.1, 0.15]], 0.014); }
      return finish(soften(b, 3000), 0.095);
    },
    beat: (len, q) => { const b = blank(len), r = rng(520); for (let bar = 0; bar < 8; bar++) { const t = (x: number) => secs((bar * 4 + x) * q + r() * 0.01); kick(b, t(0), 0.8); kick(b, t(2.75), 0.5); for (const x of [1, 3]) brush(b, t(x), 0.42, 1500, 0.05, 530 + bar * 4 + x); for (let e = 0; e < 8; e++) tap(b, t(Math.floor(e / 2) + (e % 2 ? 0.6 : 0)), (e % 2 ? 0.1 : 0.06) * (0.7 + r() * 0.6), 5500, 0.022, -0.25, 560 + bar * 9 + e); } return finish(soften(b, 5000), 0.07); },
    tune: (len, q) => finish(sparse(len, [67, 69, 72, 74, 76, 79, 81], 580, RHODES, [1.5, 5], q / 2, q * 1.5), 0.05),
    soft: (len) => finish(sparse(len, [60, 62, 64, 67, 69, 72], 590, GLASS, [3, 7], 0.375, 1.125), 0.045),
    dust: (len) => { const b = air(len, 600, 900, 5000), r = rng(601); for (const c of b) for (let i = 0; i < c.length; i++) c[i] *= 0.35; for (let k = 0; k < 90; k++) { const a = 0.05 + 0.3 * r() ** 3; put(b, r() * len, 30, r() * 1.6 - 0.8, (i) => a * Math.exp(-i / 6) * (i % 2 ? -1 : 1)); } return finish(soften(b, 5200), 0.035); },
  },
  // G major pentatonic. Three short patterns of different lengths, sliding past one another.
  wood: {
    one: (len, q) => { const b = blank(len), p = [55, 62, 67, 62, 59, 64, 67, 64, 55, 62, 69, 62, 57, 64, 67, 62]; const n = Math.round(len / RATE / (q / 2)); for (let k = 0; k < n; k++) strike(b, secs((k * q) / 2), hz(p[k % 16]), k % 4 ? 0.7 : 1, -0.35, MARIMBA, 0.003); return finish(soften(b, 4200), 0.075); },
    two: (len, q) => { const b = blank(len), p = [74, 0, 71, 74, 0, 76, 0, 71, 69, 0, 74, 0, 71, 0, 0, 67, 69, 0, 71, 0]; const n = Math.round(len / RATE / (q / 2)); for (let k = 0; k < n; k++) if (p[k % 20]) strike(b, secs((k * q) / 2), hz(p[k % 20]), k % 5 ? 0.7 : 0.95, 0.4, MARIMBA, 0.003); return finish(soften(b, 4200), 0.06); },
    three: (len, q) => finish(sparse(len, [67, 69, 71, 74, 76, 79, 83], 640, KALIMBA, [0.9, 3], q / 2, q * 0.75), 0.05),
    pad: (len) => finish(soften(pads(len, [[43, 55, 62, 69], [52, 59, 62, 67], [48, 55, 62, 64], [50, 57, 62, 67], [43, 59, 62, 69], [48, 55, 64, 71]], 650, 0.9), 2000), 0.08),
    shaker: (len, q) => { const b = blank(len); const n = Math.round(len / RATE / (q / 4)); for (let k = 0; k < n; k++) tap(b, secs((k * q) / 4), k % 4 === 2 ? 0.3 : 0.14, 5200, 0.02, 0.3, 670 + k); return finish(soften(b, 7000), 0.04); },
  },
  float: {
    pad: (len) => finish(soften(pads(len, [[51, 58, 62, 65, 70], [48, 55, 62, 63, 70], [46, 58, 62, 65, 69], [51, 58, 65, 67, 74], [44, 56, 63, 67, 70]], 701, 0.7), 1700), 0.09),
    low: (len) => { const b = blank(len); ([[0, 39], [14, 34], [28, 39], [42, 36]] as const).forEach(([t, m], k) => held(b, secs(t - 5), 24, hz(m), 1, 0, 720 + k, 0.5)); return finish(b, 0.085); },
    glass: (len) => finish(sparse(len, [70, 74, 75, 77, 79, 82], 740, GLASS, [4, 10], 0.5, 1), 0.045),
    air: (len) => finish(air(len, 750, 300, 1200), 0.05),
  },
};
export function renderPart(key: PartKey): Stereo {
  const [id, name] = key.split('/') as [TrackId, string], t = TRACK[id], p = t.parts.find((x) => x.id === name)!;
  return MAKE[id][name](secs(partSecs(t, p)), 60 / t.bpm);
}
