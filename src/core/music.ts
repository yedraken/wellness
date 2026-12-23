import { bandpass, blank, both, finish, hp1, loop, lp1, pinkSource, put, RATE, rng, secs, strike, TAU, through, white, type Stereo, type TrackId } from './sounds';

/**
 * Focus music that keeps changing. Each piece is several parts whose lengths don't line up (16 bars against
 * 12 against 20...), all in one scale so any overlap sounds right, and each part drifts in and out at its own
 * pace. The same moment doesn't come round again for half an hour or more, so there's nothing to start
 * listening for. No words, no builds, no drops.
 *
 * The focus pulse is added live by the player, not baked in, so its strength can change while it plays.
 * Each track's pulse is the whole number per beat nearest 16 a second, so it always sits on the beat.
 */
const PULSE_HZ = 16;
export const pulseHz = (t: { bpm: number }) => (Math.round((PULSE_HZ * 60) / t.bpm) * t.bpm) / 60;
export interface Part { id: string; bars: number; level: number; /** Fades between full and (1 - depth) this often, in seconds. */ drift?: { every: number; depth: number } }
export interface Track { id: TrackId; bpm: number; pulse: boolean; parts: Part[] }

const TRACK: Record<TrackId, Track> = {
  piano: { id: 'piano', bpm: 60, pulse: true, parts: [{ id: 'left', bars: 16, level: 0.9 }, { id: 'right', bars: 20, level: 0.8, drift: { every: 157, depth: 0.6 } }, { id: 'high', bars: 28, level: 0.45, drift: { every: 109, depth: 1 } }, { id: 'pad', bars: 24, level: 0.45, drift: { every: 131, depth: 0.7 } }] },
  guitar: { id: 'guitar', bpm: 80, pulse: true, parts: [{ id: 'pick', bars: 16, level: 1 }, { id: 'tune', bars: 28, level: 0.6, drift: { every: 121, depth: 1 } }, { id: 'bass', bars: 16, level: 0.6 }, { id: 'pad', bars: 20, level: 0.5, drift: { every: 97, depth: 0.7 } }, { id: 'brush', bars: 6, level: 0.35, drift: { every: 173, depth: 1 } }] },
  sunny: { id: 'sunny', bpm: 120, pulse: true, parts: [{ id: 'beat', bars: 8, level: 0.75, drift: { every: 191, depth: 0.35 } }, { id: 'chords', bars: 16, level: 0.85 }, { id: 'bass', bars: 16, level: 0.7 }, { id: 'bells', bars: 28, level: 0.5, drift: { every: 113, depth: 0.9 } }, { id: 'pluck', bars: 20, level: 0.5, drift: { every: 83, depth: 1 } }, { id: 'shaker', bars: 9, level: 0.25, drift: { every: 139, depth: 0.8 } }] },
  arcade: { id: 'arcade', bpm: 120, pulse: true, parts: [{ id: 'arp', bars: 16, level: 0.7 }, { id: 'bass', bars: 16, level: 0.75 }, { id: 'lead', bars: 28, level: 0.55, drift: { every: 127, depth: 0.9 } }, { id: 'beat', bars: 8, level: 0.55, drift: { every: 179, depth: 0.6 } }, { id: 'pad', bars: 36, level: 0.5, drift: { every: 101, depth: 0.7 } }, { id: 'twinkle', bars: 20, level: 0.35, drift: { every: 71, depth: 1 } }] },
  techno: { id: 'techno', bpm: 128, pulse: true, parts: [{ id: 'kick', bars: 8, level: 1 }, { id: 'rumble', bars: 8, level: 0.75, drift: { every: 211, depth: 0.3 } }, { id: 'hats', bars: 12, level: 0.5, drift: { every: 149, depth: 0.7 } }, { id: 'line', bars: 20, level: 0.65, drift: { every: 103, depth: 0.8 } }, { id: 'stab', bars: 28, level: 0.55, drift: { every: 167, depth: 0.9 } }, { id: 'haze', bars: 36, level: 0.5, drift: { every: 89, depth: 0.6 } }] },
  rush: { id: 'rush', bpm: 160, pulse: true, parts: [{ id: 'break', bars: 8, level: 0.8, drift: { every: 197, depth: 0.4 } }, { id: 'bass', bars: 16, level: 0.8 }, { id: 'pad', bars: 32, level: 0.95 }, { id: 'keys', bars: 40, level: 0.5, drift: { every: 137, depth: 0.9 } }, { id: 'air', bars: 28, level: 0.4, drift: { every: 107, depth: 1 } }, { id: 'ride', bars: 12, level: 0.25, drift: { every: 163, depth: 1 } }] },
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

/** A plucked string: a burst of noise going round a loop the length of one cycle, losing its edge each time. */
function pluck(b: Stereo, at: number, f: number, amp: number, pan: number, seed: number, dur = 2.2, soft = 0.5) {
  const w = white(rng(seed)), size = RATE / f - 0.5, n = Math.floor(size), frac = size - n, buf = new Float32Array(n + 1), tone = lp1(900 + 2600 * (1 - soft) + f), loss = 0.5 ** (1 / (f * dur * 0.32)), len = secs(dur);
  let mean = 0; for (let i = 0; i <= n; i++) { buf[i] = tone(w()); mean += buf[i]; } for (let i = 0; i <= n; i++) buf[i] -= mean / (n + 1);
  let k = 0, last = 0;
  put(b, at, len, pan, (i) => { const a = buf[k], c = buf[(k + 1) % (n + 1)], x = a + (c - a) * frac; const y = (x + last) * 0.5 * loss; last = x; buf[k] = y; k = (k + 1) % (n + 1); return y * amp * 2.4 * Math.min(1, (len - i) / 3000); });
}
/** A felt piano: soft hammer, slightly stretched overtones, and low notes that ring longer than high ones. */
function hammer(b: Stereo, at: number, m: number, amp: number, pan: number) {
  const f = hz(m), ring = 2.6 * 2 ** ((60 - m) / 22), s = (n: number) => n * Math.sqrt(1 + 0.0004 * n * n);
  strike(b, at, f, amp, pan, [[1, 1, ring], [s(2), 0.38, ring * 0.6], [s(3), 0.16, ring * 0.38], [s(4), 0.07, ring * 0.25], [s(5), 0.035, ring * 0.16]], 0.007);
  strike(b, at, f * 1.0009, amp * 0.5, -pan, [[1, 1, ring * 1.1], [s(2), 0.2, ring * 0.5]], 0.009);
}
/** Synth tones with a filter that closes as the note fades. `odd` gives the hollow sound of old game consoles. */
function synth(b: Stereo, at: number, dur: number, f: number, amp: number, pan: number, o: { open: number; close: number; fade: number; odd?: boolean; reso?: number }) {
  const n = secs(dur), inc = f / RATE, filt = bandpass(o.open, o.reso ?? 0.9), top = lp1(7000); let ph = 0, base = 0; const lp = lp1(o.close);
  put(b, at, n, pan, (i) => {
    ph += inc; if (ph >= 1) ph -= 1;
    // Corners rounded off over a sample or so, which keeps out the harsh whine a raw saw makes.
    let x = o.odd ? (ph < 0.5 ? 1 : -1) : 2 * ph - 1; const e = inc; if (o.odd) { if (ph < e) x = ph / e * 2 - 1; else if (ph > 0.5 && ph < 0.5 + e) x = 1 - ((ph - 0.5) / e) * 2; } else if (ph > 1 - e) x = 1 - ((ph - 1 + e) / e) * 2;
    const env = Math.exp(-i / RATE / o.fade); if (!(i & 15)) filt.set(o.close + (o.open - o.close) * env);
    base = lp(x); return top(base * 0.7 + filt.run(x) * 0.8) * amp * env * Math.min(1, i / 70) * Math.min(1, (n - i) / 200);
  });
}
/** A deeper, harder kick for club tempos. */
function thump(b: Stereo, at: number, amp: number) { let ph = 0; put(b, at, secs(0.34), 0, (i) => { const t = i / RATE; ph += (TAU * (48 + 150 * Math.exp(-t * 55))) / RATE; return amp * Math.tanh(1.7 * Math.sin(ph)) * Math.exp(-t * 9) * Math.min(1, i / 30); }); }
/** Turns a part down on every beat so the kick has room, the way club music breathes. */
function duck(b: Stereo, beat: number, depth: number): Stereo { const n = secs(beat); for (const c of b) for (let i = 0; i < c.length; i++) { const u = (i % n) / n; c[i] *= 1 - depth * Math.exp(-u * 5) * Math.min(1, (i % n) / 160); } return b; }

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
  // C major leaning to A minor, all inside one five-note scale plus the odd passing seventh.
  piano: {
    left: (len, q) => { const b = blank(len), set = [[36, 52, 55, 59], [45, 52, 55, 60], [41, 53, 57, 64], [43, 50, 57, 59]]; for (let bar = 0; bar < 16; bar++) { const c = set[Math.floor(bar / 2) % 4], t = bar * 4; if (bar % 2 === 0) { hammer(b, secs(t * q), c[0], 0.9, -0.15); hammer(b, secs((t + 1) * q), c[1], 0.42, -0.1); hammer(b, secs((t + 2) * q), c[2], 0.45, 0); hammer(b, secs((t + 3) * q), c[3], 0.36, 0.1); } else { hammer(b, secs((t + 0.5) * q), c[2], 0.4, 0); hammer(b, secs((t + 2) * q), c[1], 0.34, -0.1); } } return finish(soften(b, 2600), 0.08); },
    right: (len, q) => { const b = blank(len), r = rng(810), notes = [64, 67, 69, 72, 74, 76, 79]; let n = 3; for (let bar = 0; bar < 20; bar++) for (const x of r() < 0.35 ? [0, 1.5, 3] : r() < 0.6 ? [1, 2.5] : [2]) { n = Math.max(0, Math.min(6, n + Math.round(r() * 4 - 2))); hammer(b, secs((bar * 4 + x) * q + r() * 0.02), notes[n], 0.45 + r() * 0.3, 0.25); } return finish(soften(b, 3400), 0.06); },
    high: (len) => finish(sparse(len, [76, 79, 81, 84, 86, 88], 820, GLASS, [5, 11], 0.5, 1), 0.04),
    pad: (len) => finish(soften(pads(len, [[48, 55, 64, 67], [45, 57, 60, 64], [41, 57, 60, 69], [43, 55, 62, 69]], 830, 0.7), 1600), 0.07),
  },
  // G, Em7, Cmaj9, D: a thumb keeping time on the low strings while the fingers roll.
  guitar: {
    pick: (len, q) => { const b = blank(len), r = rng(850), set = [[43, 55, 59, 62, 67], [40, 55, 59, 62, 66], [48, 55, 59, 64, 67], [50, 57, 62, 64, 69]], roll = [0, 2, 3, 1, 4, 2, 3, 2]; for (let bar = 0; bar < 16; bar++) { const c = set[Math.floor(bar / 2) % 4]; for (let e = 0; e < 8; e++) { if (e && r() < 0.12) continue; pluck(b, secs((bar * 4 + e / 2) * q + r() * 0.012), hz(c[roll[(e + (bar % 2) * 2) % 8]]), (e % 4 ? 0.55 : 0.85) * (0.85 + r() * 0.3), (roll[e] - 2) * 0.16, 860 + bar * 8 + e, 2.4, 0.6); } } return finish(soften(b, 3600), 0.085); },
    tune: (len, q) => { const b = blank(len), r = rng(870), notes = [67, 69, 71, 74, 76, 79]; let n = 2, t = 2; while (t < 28 * 4 - 4) { const run = 2 + Math.floor(r() * 3); for (let j = 0; j < run; j++) { n = Math.max(0, Math.min(5, n + (r() < 0.5 ? -1 : 1))); pluck(b, secs(t * q + r() * 0.015), hz(notes[n]), 0.7 + r() * 0.3, 0.3, 880 + Math.floor(t * 8), 2.8, 0.4); t += r() < 0.3 ? 1.5 : r() < 0.6 ? 1 : 0.5; } t += 3 + Math.floor(r() * 6); } return finish(soften(b, 3800), 0.055); },
    bass: (len, q) => { const b = blank(len), root = [31, 28, 36, 38]; for (let bar = 0; bar < 16; bar++) { const m = root[Math.floor(bar / 2) % 4] + 12; strike(b, secs(bar * 4 * q), hz(m), 1, 0, [[1, 1, 0.7], [2, 0.3, 0.35], [3, 0.08, 0.15]], 0.012); strike(b, secs((bar * 4 + 2.5) * q), hz(m), 0.55, 0, [[1, 1, 0.45], [2, 0.25, 0.25]], 0.012); } return finish(soften(b, 700), 0.08); },
    pad: (len) => finish(soften(pads(len, [[55, 62, 67, 71], [52, 59, 67, 71], [55, 60, 64, 71], [57, 62, 66, 69]], 890, 0.6), 1500), 0.065),
    brush: (len, q) => { const b = blank(len); for (let k = 0; k < 24; k++) { if (k % 2) brush(b, secs(k * q), 0.4, 2400, 0.07, 900 + k); for (const x of [0, 0.5]) tap(b, secs((k + x) * q), x ? 0.07 : 0.045, 4800, 0.05, -0.2, 930 + k * 2 + x * 2); } return finish(soften(b, 5000), 0.045); },
  },
  // F, G, Am, C with bright sevenths. Everything lands just off the beat, which is what makes it bounce.
  sunny: {
    beat: (len, q) => { const b = blank(len); for (let k = 0; k < 32; k++) { kick(b, secs(k * q), 0.8); if (k % 2) { brush(b, secs(k * q), 0.5, 1700, 0.05, 950 + k); brush(b, secs(k * q + 0.012), 0.3, 2300, 0.04, 990 + k); } tap(b, secs((k + 0.5) * q), 0.2, 6500, 0.035, 0.2, 1030 + k); if (k % 8 === 7) tap(b, secs((k + 0.75) * q), 0.14, 5000, 0.03, -0.3, 1070 + k); } return finish(soften(b, 7000), 0.085); },
    chords: (len, q) => { const b = blank(len), set = [[53, 57, 60, 64], [55, 59, 62, 64], [57, 60, 64, 67], [55, 60, 64, 67]]; for (let bar = 0; bar < 16; bar++) for (const x of [0.5, 1.5, 2.25, 3.5]) set[bar % 4].forEach((m, j) => synth(b, secs((bar * 4 + x) * q), 0.42, hz(m + 12), 0.42, (j - 1.5) * 0.35, { open: 3200, close: 500, fade: 0.13 })); return finish(soften(b, 4200), 0.075); },
    bass: (len, q) => { const b = blank(len), root = [41, 43, 45, 36]; for (let bar = 0; bar < 16; bar++) { const m = root[bar % 4]; for (const [x, up, a] of [[0, 0, 1], [0.75, 0, 0.7], [1.5, 12, 0.75], [2.5, 0, 0.85], [3.25, 7, 0.6]] as const) strike(b, secs((bar * 4 + x) * q), hz(m + up), a, 0, BASS, 0.006); } return finish(soften(b, 1200), 0.095); },
    bells: (len, q) => { const b = blank(len), p = [76, 0, 79, 81, 0, 79, 0, 84, 0, 81, 79, 0, 76, 0, 74, 72]; for (let bar = 0; bar < 28; bar++) if (bar % 4 < 3) for (let e = 0; e < 8; e++) { const m = p[(bar * 8 + e) % 16]; if (m) { strike(b, secs((bar * 4 + e / 2) * q), hz(m), 0.8, 0.35, KALIMBA, 0.004); strike(b, secs((bar * 4 + e / 2 + 0.75) * q), hz(m), 0.25, -0.4, KALIMBA, 0.004); } } return finish(soften(b, 5000), 0.055); },
    pluck: (len, q) => { const b = blank(len), r = rng(1100), notes = [60, 64, 67, 69, 72, 76]; for (let k = 0; k < 20 * 8; k++) if (r() < 0.55) pluck(b, secs((k * q) / 2), hz(notes[Math.floor(r() * 6)]), 0.6 + r() * 0.3, r() * 1.2 - 0.6, 1110 + k, 0.9, 0.3); return finish(soften(b, 4500), 0.05); },
    shaker: (len, q) => { const b = blank(len); for (let k = 0; k < 9 * 16; k++) tap(b, secs((k * q) / 4), k % 4 === 2 ? 0.3 : 0.13, 5600, 0.022, -0.3, 1300 + k); return finish(soften(b, 7500), 0.04); },
  },
  // Square waves in A minor, with the corners taken off so it never gets shrill.
  arcade: {
    arp: (len, q) => { const b = blank(len), set = [[57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67], [52, 55, 59, 64]]; for (let bar = 0; bar < 16; bar++) for (let k = 0; k < 16; k++) { const c = set[bar % 4]; synth(b, secs((bar * 4 + k / 4) * q), 0.13, hz(c[[0, 1, 2, 3, 2, 1, 3, 2][k % 8]] + 12), k % 4 ? 0.4 : 0.55, k % 2 ? 0.35 : -0.35, { open: 2600, close: 700, fade: 0.07, odd: true }); } return finish(soften(b, 3400), 0.065); },
    bass: (len, q) => { const b = blank(len), root = [45, 41, 43, 40]; for (let bar = 0; bar < 16; bar++) for (let e = 0; e < 8; e++) synth(b, secs((bar * 4 + e / 2) * q), 0.23, hz(root[bar % 4] + (e % 4 === 3 ? 12 : 0) - 12), e % 2 ? 0.7 : 1, 0, { open: 900, close: 250, fade: 0.14, odd: true }); return finish(soften(b, 1100), 0.09); },
    lead: (len, q) => { const b = blank(len), r = rng(1500), notes = [69, 72, 74, 76, 79, 81]; let n = 2; for (let bar = 0; bar < 28; bar++) { if (bar % 7 > 4) continue; let x = 0; while (x < 4) { const d = [0.5, 0.5, 1, 1.5][Math.floor(r() * 4)]; if (r() < 0.75) { n = Math.max(0, Math.min(5, n + Math.round(r() * 4 - 2))); synth(b, secs((bar * 4 + x) * q), d * q * 0.95, hz(notes[n]), 0.7, 0.15, { open: 2200, close: 900, fade: 0.35, odd: true }); synth(b, secs((bar * 4 + x + 0.75) * q), d * q * 0.7, hz(notes[n]), 0.2, -0.5, { open: 1500, close: 700, fade: 0.25, odd: true }); } x += d; } } return finish(soften(b, 3000), 0.055); },
    beat: (len, q) => { const b = blank(len); for (let k = 0; k < 32; k++) { if (k % 4 === 0 || k % 8 === 5) kick(b, secs(k * q), 0.8); if (k % 4 === 2) brush(b, secs(k * q), 0.6, 1800, 0.045, 1600 + k); tap(b, secs(k * q), 0.13, 6000, 0.014, 0.2, 1640 + k); tap(b, secs((k + 0.5) * q), 0.09, 6000, 0.014, 0.2, 1680 + k); } return finish(soften(b, 5000), 0.065); },
    pad: (len) => finish(soften(pads(len, [[57, 60, 64, 67], [53, 60, 64, 69], [55, 59, 62, 69], [52, 59, 62, 67], [57, 64, 67, 72], [53, 57, 64, 72]], 1700, 1), 1800), 0.065),
    twinkle: (len, q) => finish(sparse(len, [81, 84, 86, 88, 91, 93], 1720, PLUCK, [1, 4], q / 4, q * 0.75), 0.04),
  },
  // One note, A, and what can be done to it.
  techno: {
    kick: (len, q) => { const b = blank(len); for (let k = 0; k < 32; k++) thump(b, secs(k * q), 0.9); return finish(soften(b, 5000), 0.1); },
    rumble: (len, q) => { const b = blank(len); for (let k = 0; k < 128; k++) if (k % 4) strike(b, secs((k * q) / 4), hz(k % 32 > 27 ? 36 : 33), [0, 0.7, 1, 0.8][k % 4], 0, [[1, 1, 0.09], [2, 0.55, 0.07], [3, 0.3, 0.04]], 0.01); return finish(duck(soften(b, 420), q, 0.75), 0.09); },
    hats: (len, q) => { const b = blank(len), r = rng(1800); for (let k = 0; k < 48; k++) { tap(b, secs((k + 0.5) * q), 0.42, 6200, 0.055, 0.12, 1810 + k); for (const x of [0, 0.25, 0.75]) if (r() < 0.8) tap(b, secs((k + x) * q), 0.09 + r() * 0.07, 8000, 0.014, -0.25, 1860 + k * 3 + x * 4); if (k % 4 === 1 || k % 4 === 3) brush(b, secs(k * q), 0.3, 1500, 0.06, 2010 + k); } return finish(soften(b, 8000), 0.06); },
    line: (len, q) => { const b = blank(len), p = [45, 45, 57, 45, 48, 45, 45, 60, 45, 57, 45, 52, 45, 48, 57, 45]; for (let k = 0; k < 320; k++) { const sweep = 0.5 - 0.5 * Math.cos((TAU * k) / 320); if ((k * 7) % 16 === 5) continue; synth(b, secs((k * q) / 4), 0.16, hz(p[k % 16]), k % 4 ? 0.75 : 1, Math.sin((TAU * k) / 40) * 0.4, { open: 500 + 2300 * sweep, close: 220, fade: 0.075, reso: 3.2 }); } return finish(duck(soften(b, 3600), q, 0.45), 0.075); },
    stab: (len, q) => { const b = blank(len); for (let bar = 0; bar < 28; bar++) if (bar % 4 !== 3) for (const [x, a] of [[1.5, 1], [2.25, 0.45], [3, 0.2]] as const) [57, 60, 64, 67].forEach((m, j) => synth(b, secs((bar * 4 + x) * q), 0.5, hz(m), a * 0.5, (j - 1.5) * 0.4, { open: 1500, close: 300, fade: 0.11 })); return finish(soften(b, 2400), 0.06); },
    haze: (len, q) => finish(duck(soften(pads(len, [[45, 57, 64, 69], [45, 55, 64, 67], [45, 60, 64, 71], [43, 57, 62, 69]], 2100, 1.1), 1900), q, 0.4), 0.07),
  },
  // Half the listener hears the fast drums, the other half hears slow chords. That split is the whole appeal.
  rush: {
    break: (len, q) => { const b = blank(len), r = rng(2200); for (let bar = 0; bar < 8; bar++) { const t = (x: number) => secs((bar * 4 + x) * q); kick(b, t(0), 0.95); kick(b, t(bar % 4 === 3 ? 1.75 : 2.5), 0.8); for (const x of [1, 3]) { brush(b, t(x), 0.85, 1900, 0.045, 2210 + bar * 4 + x); brush(b, t(x), 0.4, 900, 0.03, 2250 + bar * 4 + x); } for (const x of [1.75, 2.25, 3.75]) if (r() < 0.6) brush(b, t(x), 0.2, 2100, 0.025, 2290 + bar * 9 + x * 4); for (let e = 0; e < 8; e++) tap(b, t(e / 2), e % 2 ? 0.11 : 0.18, 7000, 0.02, 0.2, 2370 + bar * 8 + e); } return finish(soften(b, 7500), 0.085); },
    bass: (len, q) => { const b = blank(len), root = [38, 34, 41, 36]; for (let bar = 0; bar < 16; bar += 2) { const m = root[(bar / 2) % 4]; for (const [x, d, a] of [[0, 3.2, 1], [3.5, 1.4, 0.8], [5.5, 2.2, 0.9]] as const) held(b, secs((bar * 4 + x) * q - 0.02), d * q, hz(m), a, 0, 2440 + bar * 3 + x, 0.9); } return finish(soften(b, 600), 0.1); },
    pad: (len) => finish(soften(pads(len, [[50, 57, 64, 65], [46, 57, 62, 65], [53, 60, 64, 69], [48, 55, 62, 64]], 2500, 1.1), 2400), 0.085),
    keys: (len, q) => finish(sparse(len, [65, 67, 69, 72, 74, 77, 79], 2520, RHODES, [1.5, 4.5], q, q * 1.5), 0.055),
    air: (len, q) => finish(sparse(len, [77, 79, 81, 84, 86], 2540, GLASS, [3, 8], q, q * 3), 0.04),
    ride: (len, q) => { const b = blank(len); for (let k = 0; k < 48; k++) { tap(b, secs(k * q), 0.2, 5200, 0.12, -0.3, 2560 + k); if (k % 4 === 3) tap(b, secs((k + 0.5) * q), 0.12, 5200, 0.1, -0.3, 2610 + k); } return finish(soften(b, 8000), 0.035); },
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
