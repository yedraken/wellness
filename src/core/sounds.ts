/**
 * Every sound in the app is worked out here from numbers: no recordings, no downloads, nothing to license,
 * and it all works offline. Each one is a loop whose end runs into its start without a join.
 */
export const RATE = 32000;
export type LoopId = 'brown' | 'pink' | 'white' | 'fan' | 'rain' | 'ocean' | 'stream' | 'wind' | 'fire' | 'bowls' | 'drone' | 'chimes'
  | 'cafe' | 'cups' | 'clock' | 'pages' | 'birds' | 'leaves' | 'thunder' | 'ship';
export type TrackId = 'tide' | 'piano' | 'guitar' | 'keys' | 'wood' | 'sunny' | 'arcade' | 'drive' | 'techno' | 'rush' | 'float' | 'strings';
export type SoundId = LoopId | TrackId;
export type Mix = Partial<Record<SoundId, number>>;
export interface SoundInfo { id: SoundId; name: string; about: string; group: 'Music' | 'Steady noise' | 'Outdoors' | 'Places' | 'Tones' }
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
  { id: 'birds', name: 'Birdsong', about: 'A few birds, a little way off', group: 'Outdoors' },
  { id: 'leaves', name: 'Leaves', about: 'Wind through the tops of trees', group: 'Outdoors' },
  { id: 'thunder', name: 'Distant thunder', about: 'Long, low rolls. Nothing sudden', group: 'Outdoors' },
  { id: 'cafe', name: 'Quiet chatter', about: 'People talking across the room, too far off to follow', group: 'Places' },
  { id: 'cups', name: 'Cups and saucers', about: 'The odd clink behind the counter', group: 'Places' },
  { id: 'clock', name: 'Ticking clock', about: 'A soft one, on the far wall', group: 'Places' },
  { id: 'pages', name: 'Turning pages', about: 'Somebody else reading nearby', group: 'Places' },
  { id: 'ship', name: 'Ship’s hum', about: 'Engines a few decks down', group: 'Places' },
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
/** Whole places, each with a picture to go with it. */
export interface Scene { id: SceneId; name: string; about: string; mix: Mix; good: 'focus' | 'rest' }
export type SceneId = 'cafe' | 'library' | 'forest' | 'storm' | 'space' | 'fire';
export const SCENES: Scene[] = [
  { id: 'cafe', name: 'Rainy café', about: 'Rain, quiet chatter, cups and a mellow piano', mix: { rain: 0.4, cafe: 0.45, cups: 0.35, piano: 0.5 }, good: 'focus' },
  { id: 'library', name: 'Midnight library', about: 'Turning pages, a ticking clock and a still room', mix: { pages: 0.5, clock: 0.35, brown: 0.3 }, good: 'focus' },
  { id: 'forest', name: 'Forest retreat', about: 'Birds, leaves, a stream and wind a long way off', mix: { birds: 0.5, leaves: 0.45, stream: 0.4, wind: 0.2 }, good: 'rest' },
  { id: 'storm', name: 'Thunderstorm', about: 'Heavy rain on the window and thunder rolling round', mix: { rain: 0.85, thunder: 0.65, wind: 0.35 }, good: 'rest' },
  { id: 'space', name: 'Space station', about: 'A low mechanical hum and one long, slow chord', mix: { ship: 0.65, drone: 0.35 }, good: 'focus' },
  { id: 'fire', name: 'Cosy fireplace', about: 'Crackling wood, winter wind and an acoustic guitar', mix: { fire: 0.7, wind: 0.3, guitar: 0.45 }, good: 'rest' },
];
export const NIGHT_MIXES: { name: string; mix: Mix }[] = [{ name: 'Waves', mix: { ocean: 0.7 } }, { name: 'Rain', mix: { rain: 0.6 } }, { name: 'Brown noise', mix: { brown: 0.8 } }, { name: 'Fan', mix: { fan: 0.7 } }, { name: 'Floating', mix: { float: 0.7 } }, { name: 'Thunderstorm', mix: SCENES[3].mix }, { name: 'Drone', mix: { drone: 0.6 } }];
export const WAKE_MIXES: { name: string; mix: Mix }[] = [{ name: 'Birdsong', mix: { birds: 0.7 } }, { name: 'Woodland morning', mix: { birds: 0.6, stream: 0.4 } }, { name: 'Acoustic guitar', mix: { guitar: 0.75 } }, { name: 'Soft chimes', mix: { chimes: 0.7 } }];
export const BREAK_MIXES: { name: string; mix: Mix }[] = [{ name: 'Stream and birds', mix: { stream: 0.45, birds: 0.4 } }, { name: 'Waves', mix: { ocean: 0.7 } }, { name: 'Floating', mix: { float: 0.7 } }];
/** Mixes you've named, so they're called that everywhere. */
let mine: { name: string; mix: Mix }[] = [];
export const setOwnMixes = (l: { name: string; mix: Mix }[]) => { mine = l; };
export const sameMix = (a: Mix, b: Mix) => { const k = new Set([...Object.keys(a), ...Object.keys(b)] as SoundId[]); return [...k].every((x) => (a[x] ?? 0) === (b[x] ?? 0)); };
export function mixName(m: Mix): string {
  const preset = [...mine, ...FOCUS_MIXES, ...CALM_MIXES, ...SCENES, ...WAKE_MIXES, ...BREAK_MIXES, ...NIGHT_MIXES].find((p) => sameMix(p.mix, m));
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
  // People talking, too far away to catch: a dozen voices, each a buzz through a moving mouth, with the top taken off by the room.
  cafe: () => {
    const len = secs(44), r = rng(130), b = blank(len);
    for (let v = 0; v < 12; v++) {
      const pan = r() * 1.7 - 0.85, pitch = v % 2 ? 175 + r() * 50 : 100 + r() * 35, level = 0.3 + r() * 0.5; let t = r() * 4;
      while (t < 43.5) { // a sentence: four to fourteen syllables, then somebody else's turn
        const n = 4 + Math.floor(r() * 11), rise = 0.9 + r() * 0.25;
        for (let k = 0; k < n; k++) {
          const d = 0.09 + r() * 0.14, N = secs(d), f = bandpass(380 + r() * 500, 3), g = bandpass(1000 + r() * 1100, 4), hiss = r() < 0.25, w = white(rng(v * 977 + k * 31 + Math.floor(t * 100))), a = level * (0.6 + r() * 0.5), hz = pitch * rise * (1 + 0.12 * Math.sin(k * 1.3) - (0.12 * k) / n);
          let ph = r();
          put(b, secs(t), N, pan, (i) => { ph = (ph + hz / RATE) % 1; const x = hiss ? w() * 0.35 : ph < 0.35 ? Math.sin((ph / 0.35) * Math.PI) : -0.28, e = Math.sin((Math.PI * i) / N) ** 1.5; return (f.run(x) + g.run(x) * 0.5) * e * a; });
          t += d * (0.95 + r() * 0.35);
        }
        t += 0.8 + r() * 5;
      }
    }
    through(b, () => { const l = lp1(1300), l2 = lp1(2200), h = hp1(140); return (x) => h(l2(l(x))); });
    const room = both((s) => { const p = pinkSource(rng(s)), l = lp1(500); return loop(len, () => l(p())); }, 131); finish(room, 0.012);
    finish(b, 0.06); for (const c of [0, 1] as const) for (let i = 0; i < len; i++) b[c][i] += room[c][i];
    return finish(b, 0.062);
  },
  cups: () => {
    const len = secs(50), r = rng(140), b = blank(len), CUP: [number, number, number][] = [[1, 1, 0.09], [2.32, 0.6, 0.06], [4.25, 0.35, 0.035], [6.6, 0.15, 0.02]], SPOON: [number, number, number][] = [[1, 1, 0.22], [2.76, 0.5, 0.12], [5.4, 0.2, 0.05]];
    let t = 1.2;
    while (t < 48) {
      const pan = r() * 1.3 - 0.65, a = 0.1 + r() * 0.16, kind = r();
      if (kind < 0.5) { strike(b, secs(t), 1500 + r() * 900, a, pan, CUP, 0.001); if (r() < 0.7) strike(b, secs(t + 0.07 + r() * 0.08), 1400 + r() * 700, a * 0.5, pan, CUP, 0.001); } // cup on to saucer
      else if (kind < 0.8) for (let k = 0, n = 4 + Math.floor(r() * 5); k < n; k++) strike(b, secs(t + k * (0.24 + r() * 0.03)), 2300 + r() * 160, a * 0.35, pan, SPOON, 0.001); // stirring
      else { const d = secs(0.03), w = white(rng(Math.floor(t * 50))), l = lp1(420); put(b, secs(t), d * 7, pan, (i) => l(w()) * a * 2.4 * Math.exp(-i / d)); } // something set down
      t += 1.6 + r() * 4.6;
    }
    const room = both((s) => { const p = pinkSource(rng(s)), l = lp1(900), m = drift(len, [3, 7], [0, 1]); return loop(len, (i) => l(p()) * (1 + 0.15 * m(i))); }, 141); finish(room, 0.024);
    through(b, () => lp1(5200)); for (const c of [0, 1] as const) for (let i = 0; i < len; i++) b[c][i] += room[c][i];
    return finish(b, 0.032);
  },
  clock: () => {
    const len = secs(32), b = both((s) => { const p = pinkSource(rng(s)), l = lp1(380); return loop(len, () => l(p())); }, 150); finish(b, 0.022);
    // One tick a second, the tock a shade lower, no two quite the same.
    const r = rng(151); for (let k = 0; k < 32; k++) { const tock = k % 2, a = 0.2 * (0.88 + r() * 0.2), w = white(rng(k + 9)), l = hp1(900), d = secs(0.0035); strike(b, secs(k + 0.2), tock ? 1180 : 1420, a, 0.25, [[1, 1, 0.02], [2.7, 0.45, 0.01], [0.42, 0.5, 0.035]], 0.0008); put(b, secs(k + 0.2), d * 6, 0.25, (i) => l(w()) * a * 0.6 * Math.exp(-i / d)); }
    return finish(b, 0.03);
  },
  pages: () => {
    const len = secs(56), r = rng(160), b = blank(len); let t = 3;
    while (t < 53) {
      // A page: fingertips finding the corner, the sheet lifting and bending, then settling.
      const pan = r() * 1.2 - 0.6, a = 0.55 + r() * 0.4, d = 0.55 + r() * 0.35, N = secs(d), w = white(rng(Math.floor(t * 91))), f = bandpass(1800, 1.1), h = hp1(500), crackle = rng(Math.floor(t * 17)); let bend = 1;
      put(b, secs(t), N, pan, (i) => { const u = i / N; if (!(i & 63)) { f.set(1500 + 2600 * Math.sin(Math.PI * u) ** 2); bend = 0.55 + 0.9 * crackle(); } const e = Math.sin(Math.PI * u ** 0.75) ** 2 * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.6))); return h(f.run(w())) * e * bend * a * 0.5; });
      const M = secs(0.09), q = white(rng(Math.floor(t * 7))), l = lp1(1400); put(b, secs(t + d * 0.92), M, pan, (i) => l(q()) * a * 0.35 * Math.sin((Math.PI * i) / M) ** 2);
      t += 5 + r() * 9;
    }
    const room = both((s) => { const p = brownSource(rng(s)), q = pinkSource(rng(s + 5)), l = lp1(700); return loop(len, () => p() * 0.6 + l(q()) * 0.3); }, 161); finish(room, 0.026);
    for (const c of [0, 1] as const) for (let i = 0; i < len; i++) b[c][i] += room[c][i];
    return finish(b, 0.034);
  },
  birds: () => {
    const len = secs(52), r = rng(170), b = blank(len);
    // Five birds. Each has its own few notes and says them again, a little differently, with long gaps.
    const birds = Array.from({ length: 5 }, (_, k) => ({ pan: -0.8 + k * 0.4, hz: 2100 + r() * 2000, far: 0.35 + r() * 0.65, song: Array.from({ length: 2 + Math.floor(r() * 4) }, () => ({ at: 0.09 + r() * 0.13, from: 0.85 + r() * 0.4, to: 0.8 + r() * 0.5, d: 0.05 + r() * 0.11, trill: r() < 0.3 ? 22 + r() * 14 : 0 })), gap: 3.5 + r() * 5 }));
    for (const x of birds) { let t = r() * 6; while (t < 49) { const lift = 0.96 + r() * 0.08; for (let n = 0, times = 1 + Math.floor(r() * 3); n < times; n++) { for (const s of x.song) { const N = secs(s.d); let ph = 0; put(b, secs(t), N, x.pan, (i) => { const u = i / N, hz = x.hz * lift * (s.from + (s.to - s.from) * u) * (s.trill ? 1 + 0.05 * Math.sin((TAU * s.trill * i) / RATE) : 1); ph += (TAU * hz) / RATE; return (Math.sin(ph) + 0.12 * Math.sin(2 * ph)) * Math.sin(Math.PI * u) ** 1.4 * x.far * 0.22; }); t += s.at; } t += 0.12 + r() * 0.2; } t += x.gap * (0.6 + r()); } }
    // The far side of the wood: a faint echo of all of it, and air.
    const dry: Stereo = [b[0].slice(), b[1].slice()], tail = secs(0.19); for (const c of [0, 1] as const) { const l = lp1(2200), o = dry[c ? 0 : 1]; for (let i = 0; i < len; i++) b[c][i] += l(o[(i - tail + len) % len]) * 0.35; }
    const air = both((s) => { const p = pinkSource(rng(s)), h = hp1(250), l = lp1(2600), m = drift(len, [2, 5], [0, 2]); return loop(len, (i) => l(h(p())) * (0.8 + 0.25 * m(i))); }, 171); finish(air, 0.022);
    for (const c of [0, 1] as const) for (let i = 0; i < len; i++) b[c][i] += air[c][i];
    return finish(b, 0.04);
  },
  leaves: () => {
    const len = secs(46);
    return finish(both((s, side) => { const p = pinkSource(rng(s)), h = hp1(1500), l = lp1(6500), rustle = rng(s + 40), g = drift(len, [2, 5, 9], [side * 0.5, 1.1, 2.6]), q = drift(len, [23, 37], [0.3, 1.9 + side]); let k = 1; return loop(len, (i) => { if (!(i & 255)) k += (0.6 + 0.8 * rustle() - k) * 0.25; return l(h(p())) * (0.5 + 0.38 * g(i) + 0.1 * q(i)) * k; }); }, 18), 0.07);
  },
  // Every roll swells over a second or more, so it never makes you jump.
  thunder: () => {
    const len = secs(58), r = rng(190), b = blank(len), when = [4, 17.5, 29, 43];
    when.forEach((t, n) => { const far = [0.9, 0.5, 1, 0.65][n], pan = [-0.4, 0.5, 0.1, -0.6][n], bumps = Array.from({ length: 7 }, (_, k) => ({ at: 0.6 + k * 0.75 + r() * 0.6, w: 0.35 + r() * 0.6, a: (0.4 + r() * 0.6) * Math.exp(-k * 0.28) })), N = secs(9.5);
      for (const side of [0, 1]) { const src = brownSource(rng(191 + n * 7 + side)), l = lp1(120 + 90 * far), l2 = lp1(260); let e = 0; put(b, secs(t), N, Math.max(-1, Math.min(1, pan + (side ? 0.45 : -0.45))), (i) => { if (!(i & 31)) { const s = i / RATE; e = bumps.reduce((a, x) => a + x.a * Math.exp(-(((s - x.at) / x.w) ** 2)), 0) * Math.min(1, s / 1.2) * Math.min(1, (9.5 - s) / 3); } return l2(l(src())) * e * far * 2.6; }); } });
    const air = both((s) => { const p = brownSource(rng(s)); return loop(len, () => p()); }, 195); finish(air, 0.016);
    finish(b, 0.075); for (const c of [0, 1] as const) for (let i = 0; i < len; i++) b[c][i] += air[c][i];
    return finish(b, 0.08);
  },
  ship: () => {
    const len = secs(40), b = both((s) => { const n = brownSource(rng(s)), p = pinkSource(rng(s + 3)), l = lp1(160), f = bandpass(640, 5), m = drift(len, [3, 7], [0, 1.4]), v = drift(len, [2, 5], [1, 0.2]); return loop(len, (i) => l(n()) * (1.1 + 0.12 * m(i)) + f.run(p()) * 0.09 * (1 + 0.5 * v(i))); }, 20);
    for (const [hz, a, side] of [[55, 0.05, 0], [82.5, 0.03, 0.2], [110, 0.026, -0.2], [165, 0.012, 0.4], [247.5, 0.006, -0.5]] as const) { const w = (TAU * fit(hz, len)) / RATE, beat = (TAU * 6) / len, l = Math.cos(((side + 1) * Math.PI) / 4), r = Math.sin(((side + 1) * Math.PI) / 4); for (let i = 0; i < len; i++) { const x = a * Math.sin(w * i) * (1 + 0.18 * Math.sin(beat * i + hz)); b[0][i] += x * l * 1.4; b[1][i] += x * r * 1.4; } }
    // A far-off chime from the bridge, twice in the loop.
    strike(b, secs(11), 659.3, 0.03, 0.5, CHIME, 0.02); strike(b, secs(30.5), 587.3, 0.026, -0.5, CHIME, 0.02);
    return finish(b, 0.12);
  },
};
export const renderLoop = (id: LoopId): Stereo => MAKE[id]();
