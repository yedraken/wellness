/**
 * Every sound in the app is worked out here from numbers: no recordings, no downloads, nothing to license,
 * and it all works offline. Each one is a loop whose end runs into its start without a join.
 */
export const RATE = 32000;
export type LoopId = 'brown' | 'pink' | 'white' | 'fan' | 'rain' | 'ocean' | 'stream' | 'wind' | 'fire' | 'bowls' | 'drone' | 'chimes';
export type TrackId = 'tide' | 'piano' | 'guitar' | 'keys' | 'wood' | 'sunny' | 'arcade' | 'drive' | 'techno' | 'rush' | 'float' | 'strings';
export type SoundId = LoopId | TrackId;
export type Mix = Partial<Record<SoundId, number>>;
export interface SoundInfo { id: SoundId; name: string; about: string; group: 'Music' | 'Steady noise' | 'Outdoors' | 'Tones' }
export const SOUNDS: SoundInfo[] = [
  { id: 'keys', name: 'Lo-fi', about: 'Rhodes, upright bass and dusty drums', group: 'Music' },
  { id: 'piano', name: 'Piano', about: 'Felt piano over a heartbeat, with cello', group: 'Music' },
  { id: 'guitar', name: 'Acoustic guitar', about: 'Fingerpicked, with brushes and hand percussion', group: 'Music' },
  { id: 'tide', name: 'Ambient', about: 'Slow synths, strings and a soft pulse', group: 'Music' },
  { id: 'sunny', name: 'Disco funk', about: 'Guitar chops, round bass and a live kit', group: 'Music' },
  { id: 'wood', name: 'Marimba', about: 'Interlocking marimbas and congas', group: 'Music' },
  { id: 'arcade', name: 'Synthwave', about: 'Pulsing bass and wide eighties pads', group: 'Music' },
  { id: 'strings', name: 'Film strings', about: 'A driving string section, like a film score', group: 'Music' },
  { id: 'drive', name: 'House', about: 'Plucks and piano over a steady four', group: 'Music' },
  { id: 'techno', name: 'Techno', about: 'Deep and hypnotic, chords lost in echo', group: 'Music' },
  { id: 'rush', name: 'Drum and bass', about: 'Fast live drums under warm chords', group: 'Music' },
  { id: 'float', name: 'Floating', about: 'Slow strings and piano, no beat. For winding down, not working', group: 'Music' },
  { id: 'brown', name: 'Brown noise', about: 'Deep and soft, like a far-off waterfall', group: 'Steady noise' },
  { id: 'pink', name: 'Pink noise', about: 'Balanced, like steady rain', group: 'Steady noise' },
  { id: 'white', name: 'White noise', about: 'Bright hiss that hides voices', group: 'Steady noise' },
  { id: 'fan', name: 'Fan', about: 'A box fan across the room', group: 'Steady noise' },
  { id: 'rain', name: 'Rain', about: 'On a window, with the odd fat drop', group: 'Outdoors' },
  { id: 'ocean', name: 'Waves', about: 'Slow, about six a minute', group: 'Outdoors' },
  { id: 'stream', name: 'Stream', about: 'Water over stones', group: 'Outdoors' },
  { id: 'wind', name: 'Wind', about: 'Rising and falling', group: 'Outdoors' },
  { id: 'fire', name: 'Campfire', about: 'Low rumble and crackle', group: 'Outdoors' },
  { id: 'bowls', name: 'Singing bowls', about: 'Long, slow rings', group: 'Tones' },
  { id: 'drone', name: 'Warm drone', about: 'One held chord to rest on', group: 'Tones' },
  { id: 'chimes', name: 'Soft chimes', about: 'A few notes, lots of space', group: 'Tones' },
];
export const soundName = (id: SoundId) => SOUNDS.find((s) => s.id === id)!.name;
export const TRACKS: TrackId[] = ['keys', 'piano', 'guitar', 'tide', 'sunny', 'wood', 'arcade', 'strings', 'drive', 'techno', 'rush', 'float'];
export const isTrack = (id: string): id is TrackId => (TRACKS as string[]).includes(id);
/** One piece of music at a time; anything else can sit on top of it. */
export function withSound(mix: Mix, id: SoundId, level: number): Mix {
  const next = Object.fromEntries(Object.entries(mix).filter(([k]) => !(isTrack(id) && isTrack(k)))) as Mix;
  return { ...next, [id]: level };
}
type Preset = { name: string; mix: Mix };
/** Focus music by vibe, calmest first. */
export const VIBES: { name: string; list: Preset[] }[] = [
  { name: 'Mellow', list: [{ name: 'Lo-fi', mix: { keys: 0.75 } }, { name: 'Lo-fi and rain', mix: { keys: 0.65, rain: 0.35 } }, { name: 'Piano', mix: { piano: 0.75 } }, { name: 'Acoustic guitar', mix: { guitar: 0.75 } }, { name: 'Ambient', mix: { tide: 0.75 } }] },
  { name: 'Upbeat', list: [{ name: 'Disco funk', mix: { sunny: 0.7 } }, { name: 'Marimba', mix: { wood: 0.7 } }, { name: 'Synthwave', mix: { arcade: 0.7 } }] },
  { name: 'High energy', list: [{ name: 'Film strings', mix: { strings: 0.7 } }, { name: 'House', mix: { drive: 0.7 } }, { name: 'Techno', mix: { techno: 0.7 } }, { name: 'Drum and bass', mix: { rush: 0.7 } }] },
];
export const FOCUS_MUSIC: Preset[] = VIBES.flatMap((v) => v.list);
export const FOCUS_NOISE: { name: string; mix: Mix }[] = [{ name: 'Brown noise', mix: { brown: 0.8 } }, { name: 'Pink noise', mix: { pink: 0.7 } }, { name: 'White noise', mix: { white: 0.6 } }, { name: 'Rainy desk', mix: { rain: 0.6, brown: 0.4 } }, { name: 'Fan', mix: { fan: 0.7 } }];
export const FOCUS_MIXES = [...FOCUS_MUSIC, ...FOCUS_NOISE];
export const CALM_MIXES: { name: string; mix: Mix }[] = [
  { name: 'Floating', mix: { float: 0.7 } }, { name: 'Bowls', mix: { bowls: 0.7, drone: 0.25 } }, { name: 'Waves', mix: { ocean: 0.7 } }, { name: 'Drone', mix: { drone: 0.6 } },
  { name: 'Rain', mix: { rain: 0.6 } }, { name: 'Stream and chimes', mix: { stream: 0.45, chimes: 0.5 } }, { name: 'Campfire', mix: { fire: 0.6, wind: 0.25 } },
];
export const sameMix = (a: Mix, b: Mix) => { const k = new Set([...Object.keys(a), ...Object.keys(b)] as SoundId[]); return [...k].every((x) => (a[x] ?? 0) === (b[x] ?? 0)); };
export function mixName(m: Mix): string {
  const preset = [...FOCUS_MIXES, ...CALM_MIXES].find((p) => sameMix(p.mix, m));
  if (preset) return preset.name;
  const n = (Object.keys(m) as SoundId[]).filter((k) => m[k]).map((k, i) => (i ? soundName(k).toLowerCase() : soundName(k)));
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0] ?? 'No sound';
}

type Ch = Float32Array<ArrayBuffer>;
export type Stereo = [Ch, Ch];
export const TAU = Math.PI * 2;
export const secs = (s: number) => Math.round(s * RATE);
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
type Filter = (x: number) => number;
export const lp1 = (f: number): Filter => { const k = 1 - Math.exp((-TAU * f) / RATE); let y = 0; return (x) => (y += k * (x - y)); };
export const hp1 = (f: number): Filter => { const l = lp1(f); return (x) => x - l(x); };
export function bandpass(f: number, q: number) { // state-variable, so the centre can move smoothly
  let lo = 0, bd = 0, g = 2 * Math.sin((Math.PI * Math.min(f, RATE / 7)) / RATE);
  return { set: (n: number) => { g = 2 * Math.sin((Math.PI * Math.min(n, RATE / 7)) / RATE); }, run: (x: number) => { lo += g * bd; const hi = x - lo - bd / q; bd += g * hi; return bd / q; } };
}
export function pinkSource(r: () => number): () => number {
  let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0;
  return () => { const w = r() * 2 - 1; a = 0.99886 * a + w * 0.0555179; b = 0.99332 * b + w * 0.0750759; c = 0.969 * c + w * 0.153852; d = 0.8665 * d + w * 0.3104856; e = 0.55 * e + w * 0.5329522; f = -0.7616 * f - w * 0.016898; const o = a + b + c + d + e + f + g + w * 0.5362; g = w * 0.115926; return o * 0.11; };
}
/** Renders a bit extra and folds the overhang back over the start, so the last sample leads into the first. */
export function loop(len: number, sample: (i: number) => number, xf = secs(1.5)): Ch {
  const out = new Float32Array(len);
  for (let i = -4000; i < 0; i++) sample(i + len); // let the filters settle
  for (let i = 0; i < len; i++) out[i] = sample(i);
  for (let i = 0; i < xf; i++) { const t = (i / xf) * (Math.PI / 2); out[i] = out[i] * Math.sin(t) + sample(len + i) * Math.cos(t); }
  return out;
}
export const both = (f: (seed: number, side: 0 | 1) => Ch, seed: number): Stereo => [f(seed, 0), f(seed + 101, 1)];
/** Adds one event (a drop, a crackle, a note), wrapping past the end back to the start. */
export function put(b: Stereo, at: number, n: number, pan: number, f: (i: number) => number) {
  const len = b[0].length, l = Math.cos(((pan + 1) * Math.PI) / 4), r = Math.sin(((pan + 1) * Math.PI) / 4);
  const s = ((Math.round(at) % len) + len) % len;
  for (let i = 0; i < n; i++) { const v = f(i), k = (s + i) % len; b[0][k] += v * l; b[1][k] += v * r; }
}
export const blank = (len: number): Stereo => [new Float32Array(len), new Float32Array(len)];
/** Filters a finished loop. Runs it round once first so the start already "remembers" the end. */
export function through(b: Stereo, make: () => Filter): Stereo { for (const c of b) { const f = make(); for (let i = Math.max(0, c.length - RATE); i < c.length; i++) f(c[i]); for (let i = 0; i < c.length; i++) c[i] = f(c[i]); } return b; }
/** Slow movement that comes back to where it began by the end of the loop. */
const drift = (len: number, cycles: number[], phase: number[]) => (i: number) => cycles.reduce((a, c, k) => a + Math.sin((TAU * c * i) / len + phase[k]), 0) / cycles.length;
/** The nearest pitch that fits a whole number of cycles into the loop. */
const fit = (hz: number, len: number) => Math.round((hz * len) / RATE) * (RATE / len);
export function finish(b: Stereo, rms: number): Stereo {
  let sum = 0, mean = [0, 0];
  for (const c of [0, 1] as const) { let m = 0; for (const v of b[c]) m += v; mean[c] = m / b[c].length; for (let i = 0; i < b[c].length; i++) { b[c][i] -= mean[c]; sum += b[c][i] ** 2; } }
  const k = rms / Math.sqrt(sum / (2 * b[0].length) || 1);
  for (const c of b) for (let i = 0; i < c.length; i++) { const v = c[i] * k, a = Math.abs(v); c[i] = a < 0.6 ? v : Math.sign(v) * (0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)); }
  return b;
}
export const white = (r: () => number) => () => r() * 2 - 1;
const brownSource = (r: () => number) => { let b = 0; const h = hp1(22); return () => { b = (b + 0.02 * (r() * 2 - 1)) / 1.02; return h(b * 3.5); }; };

/** A struck note: partials that fade at their own speeds. */
export function strike(b: Stereo, at: number, hz: number, amp: number, pan: number, parts: [ratio: number, level: number, fade: number][], attack = 0.004, beat = 0) {
  const longest = Math.max(...parts.map((p) => p[2]));
  const n = Math.min(b[0].length, secs(longest * 5));
  // Each partial rings like a real one: the next sample comes from the last two, which is far cheaper than sin().
  const st = parts.map(([ratio, level, fade]) => { const w = (TAU * hz * ratio) / RATE, k = Math.exp(-1 / (fade * RATE)); return { a: 2 * k * Math.cos(w), b: -k * k, now: 0, next: k * Math.sin(w), level, left: Math.ceil(fade * RATE * 7.6) }; });
  put(b, at, n, pan, (i) => {
    let v = 0;
    for (const p of st) { if (i > p.left) continue; v += p.now * p.level; const t = p.a * p.next + p.b * p.now; p.now = p.next; p.next = t; }
    const tail = i > n - 800 ? (n - i) / 800 : 1;
    return v * amp * Math.min(1, i / (attack * RATE)) * tail * (beat ? 1 + 0.35 * Math.sin((TAU * beat * i) / RATE) : 1);
  });
}
const BOWL: [number, number, number][] = [[1, 1, 5], [2.76, 0.42, 2.6], [5.18, 0.14, 1.1], [8.2, 0.05, 0.5]];
const CHIME: [number, number, number][] = [[1, 1, 1.5], [2.01, 0.3, 0.8], [3.9, 0.1, 0.3]];

/** A held chord. */
function chord(len: number, notes: [hz: number, level: number][], seed: number): Stereo {
  const r = rng(seed), b = blank(len);
  for (const c of [0, 1] as const) for (const [hz, level] of notes) for (const [h, hl] of [[1, 1], [2, 0.35], [3, 0.14], [4, 0.05]] as const) for (const det of [-1, 1]) {
    const w = (TAU * fit(hz * h * (1 + det * 0.0011 * (c ? 1.3 : 1)), len)) / RATE, ph = r() * TAU, move = (TAU * (1 + Math.floor(r() * 4))) / len, mp = r() * TAU, a = level * hl * 0.5;
    // Turning a point round a circle is far cheaper than calling sin() for every sample.
    let s = Math.sin(ph), k = Math.cos(ph); const cw = Math.cos(w), sw = Math.sin(w); let vol = a;
    for (let i = 0; i < len; i++) { if (!(i & 63)) { vol = a * (0.65 + 0.35 * Math.sin(move * i + mp)); if (!(i & 8191)) { s = Math.sin(ph + w * i); k = Math.cos(ph + w * i); } } b[c][i] += s * vol; const t = s * cw + k * sw; k = k * cw - s * sw; s = t; }
  }
  return b;
}

const MAKE: Record<LoopId, () => Stereo> = {
  white: () => { const len = secs(20); return finish(both((s) => { const w = white(rng(s)), l = lp1(7000); return loop(len, () => l(w())); }, 1), 0.075); },
  pink: () => finish(both((s) => { const p = pinkSource(rng(s)); return loop(secs(24), () => p()); }, 2), 0.1),
  brown: () => finish(both((s) => { const p = brownSource(rng(s)); return loop(secs(28), () => p()); }, 3), 0.17),
  fan: () => {
    const len = secs(24), b = both((s) => { const p = pinkSource(rng(s)), l = lp1(1100), l2 = lp1(2400), r = bandpass(230, 2); const m = drift(len, [5, 11], [0, 1]); return loop(len, (i) => { const x = p(); return (l(l2(x)) + r.run(x) * 0.5) * (1 + 0.05 * m(i)); }); }, 4);
    const w = (TAU * fit(117, len)) / RATE; for (const c of b) for (let i = 0; i < len; i++) c[i] += 0.012 * Math.sin(w * i) + 0.005 * Math.sin(2 * w * i);
    return finish(b, 0.12);
  },
  rain: () => {
    const len = secs(30), r = rng(50), b = both((s) => { const p = pinkSource(rng(s)), h = hp1(700), l = lp1(7500), m = drift(len, [2, 5], [0.4, 2]); return loop(len, (i) => l(h(p())) * (1 + 0.12 * m(i))); }, 5);
    for (let k = 0; k < 30 * 55; k++) { const f = 1800 + r() * 4200, d = secs(0.002 + r() * 0.006), a = 0.16 * r() ** 3; put(b, r() * len, d * 5, r() * 1.8 - 0.9, (i) => a * Math.sin((TAU * f * i) / RATE) * Math.exp(-i / d)); }
    for (let k = 0; k < 30 * 2.5; k++) { const f = 420 + r() * 700, d = secs(0.012 + r() * 0.02), a = 0.05 + 0.1 * r(); put(b, r() * len, d * 5, r() * 1.4 - 0.7, (i) => a * Math.sin((TAU * f * (1 + i / d / 14) * i) / RATE) * Math.exp(-i / d) * Math.min(1, i / 20)); }
    return finish(b, 0.095);
  },
  ocean: () => {
    const len = secs(50), waves = 5, size = [1, 0.72, 0.92, 0.6, 0.85];
    return finish(both((s, side) => {
      const p = pinkSource(rng(s)), low = brownSource(rng(s + 7)); let y = 0, z = 0;
      return loop(len, (i) => {
        const t = ((((i / len) * waves + 0.35 + side * 0.03) % waves) + waves) % waves, k = Math.floor(t), u = t - k;
        const up = u < 0.42 ? ((1 - Math.cos((Math.PI * u) / 0.42)) / 2) ** 1.6 : Math.exp(-(u - 0.42) * 6.2) * (1 - ((u - 0.42) / 0.58) ** 6), e = size[k] * up;
        const g = 1 - Math.exp((-TAU * (260 + 5200 * e * e)) / RATE); y += g * (p() - y); z += g * (y - z);
        return z * (0.35 + 2.1 * e) + low() * (0.05 + 0.1 * e);
      });
    }, 6), 0.1);
  },
  stream: () => {
    const len = secs(30), r = rng(70), b = both((s) => { const p = pinkSource(rng(s)), h = hp1(350), l = lp1(2600), m = drift(len, [3, 7, 13], [0, 1, 2]); return loop(len, (i) => l(h(p())) * (0.75 + 0.2 * m(i))); }, 7);
    for (let k = 0; k < 30 * 34; k++) { const f = 380 + 1100 * r() ** 1.6, d = secs(0.012 + r() * 0.04), up = 0.15 + r() * 0.5, a = 0.02 + 0.09 * r() ** 2; let ph = 0; put(b, r() * len, d * 5, r() * 1.8 - 0.9, (i) => { ph += (TAU * f * (1 + (up * i) / (d * 5))) / RATE; return a * Math.sin(ph) * Math.exp(-i / d) * Math.min(1, i / 60); }); }
    return finish(b, 0.085);
  },
  wind: () => {
    const len = secs(48);
    return finish(both((s, side) => { const p = pinkSource(rng(s)), f = bandpass(400, 2.2), l = lp1(420), m = drift(len, [2, 3, 7], [0.2 + side * 0.4, 1.7, 3.1]), g = drift(len, [3, 5, 11], [2 + side * 0.3, 0.3, 1]); return loop(len, (i) => { if (!(i & 31)) f.set(420 * 2 ** (m(i) * 1.1)); const x = p(); return (f.run(x) * 1.5 + l(x) * 0.5) * (0.5 + 0.42 * g(i)); }); }, 8), 0.1);
  },
  fire: () => {
    const len = secs(36), r = rng(90), b = both((s) => { const w = brownSource(rng(s)), p = pinkSource(rng(s + 3)), h = hp1(1500), m = drift(len, [5, 9, 17], [0, 2, 4]); return loop(len, (i) => w() * (0.17 + 0.05 * m(i)) + h(p()) * 0.07); }, 9);
    for (let k = 0; k < 36 * 1.6; k++) { const t0 = r() * len, pan = r() * 1.2 - 0.6; for (let j = 0, n = 1 + Math.floor(r() * 7); j < n; j++) { const d = secs(0.0008 + r() * 0.004), a = 0.5 + 2.2 * r() ** 2, w = white(rng(k * 31 + j)), l = lp1(1800 + r() * 5000); put(b, t0 + secs(r() * 0.4), d * 6, pan, (i) => a * l(w()) * Math.exp(-i / d)); } }
    return finish(b, 0.07);
  },
  bowls: () => {
    const b = blank(secs(56));
    ([[0, 146.8, 1, -0.3], [10.5, 220, 0.7, 0.4], [19, 196, 0.8, 0], [29.5, 146.8, 0.85, 0.3], [38, 293.7, 0.45, -0.5], [46.5, 220, 0.65, 0.1]] as const).forEach(([t, hz, a, pan], k) => { strike(b, secs(t), hz, a, pan, BOWL, 0.05, 0.55 + k * 0.07); strike(b, secs(t), hz * 1.0032, a * 0.5, -pan, BOWL, 0.08); });
    return finish(b, 0.075);
  },
  drone: () => finish(chord(secs(40), [[73.4, 0.8], [110, 1], [146.8, 0.9], [220, 0.5], [293.7, 0.22], [329.6, 0.12]], 11), 0.085),
  chimes: () => {
    const len = secs(52), r = rng(120), b = chord(len, [[146.8, 0.05], [220, 0.05], [293.7, 0.02]], 12), notes = [440, 493.9, 587.3, 659.3, 740, 880, 987.8];
    let t = 0.5, n = 3; while (t < 50) { n = Math.max(0, Math.min(6, n + Math.round(r() * 4 - 2))); const a = 0.35 + r() * 0.4, pan = r() * 1.4 - 0.7; ([[0, 1], [0.37, 0.28], [0.71, 0.14], [1.13, 0.07]] as const).forEach(([d, k], j) => strike(b, secs(t + d), notes[n], a * k, j % 2 ? -pan : pan, CHIME, 0.006)); t += 1.8 + r() * 3.4; }
    return finish(b, 0.05);
  },
};
export const renderLoop = (id: LoopId): Stereo => MAKE[id]();
