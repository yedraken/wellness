import { describe, expect, it } from 'vitest';
import { make, type Key } from '../src/core/make';
import { barSecs, partSecs, pulseHz, track, type PartKey } from '../src/core/music';
import { CALM_MIXES, FOCUS_MIXES, isTrack, mixName, RATE, SOUNDS, TRACKS, withSound, type LoopId, type Stereo } from '../src/core/sounds';

const loops = SOUNDS.filter((s) => !isTrack(s.id)).map((s) => s.id as LoopId), parts = TRACKS.flatMap((t) => track(t).parts.map((p) => `${t}/${p.id}` as PartKey)), steady = new Set(SOUNDS.filter((s) => s.group === 'Steady noise').map((s) => s.id as Key));
const all = Object.fromEntries([...loops, ...parts].map((k) => { const t = performance.now(), b = make(k); return [k, { b, ms: performance.now() - t }]; })) as Record<Key, { b: Stereo; ms: number }>;
const rms = (c: Float32Array, a = 0, z = c.length) => { let s = 0; for (let i = a; i < z; i++) s += c[i] ** 2; return Math.sqrt(s / (z - a)); };
/** Share of the energy that's in quick changes: a rough "brightness". */
const bright = (c: Float32Array) => { let d = 0, s = 0; for (let i = 1; i < c.length; i++) { d += (c[i] - c[i - 1]) ** 2; s += c[i] ** 2; } return Math.sqrt(d / s); };

describe.each([...loops, ...parts])('%s', (id) => {
  const { b, ms } = all[id];
  it('is clean: no gaps, no clipping, no offset, real stereo', () => {
    for (const c of b) {
      let peak = 0, mean = 0; for (const v of c) { if (!Number.isFinite(v)) throw new Error('bad sample'); peak = Math.max(peak, Math.abs(v)); mean += v; }
      expect(peak).toBeLessThan(0.96); expect(Math.abs(mean / c.length)).toBeLessThan(0.001); expect(rms(c)).toBeGreaterThan(0.025); expect(rms(c)).toBeLessThan(0.2);
    }
    expect(b[0].length).toBe(b[1].length);
    if (!/low|bass|kick|rumble/.test(id)) expect(b[0].some((v, i) => Math.abs(v - b[1][i]) > 0.005)).toBe(true); // deep parts are centred on purpose
    expect(ms).toBeLessThan(8000);
  });
  it('loops without a click', () => {
    for (const c of b) {
      const steps = Array.from({ length: 4000 }, (_, i) => Math.abs(c[(c.length - 2000 + i + 1) % c.length] - c[(c.length - 2000 + i) % c.length])).sort((x, y) => x - y);
      expect(Math.abs(c[0] - c[c.length - 1])).toBeLessThanOrEqual(steps[3990] * 1.6 + 2e-4);
      if (!steady.has(id)) continue; // notes and gusts are allowed to change level here
      const near = rms(c, 0, RATE), end = rms(c, c.length - RATE); expect(near / end).toBeGreaterThan(0.8); expect(near / end).toBeLessThan(1.25);
    }
  });
});
describe('focus music', () => {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a), lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
  it.each(TRACKS)('%s: parts are whole beats long, and the pulse lands on every beat', (id) => {
    const t = track(id);
    for (const p of t.parts) { expect(all[`${id}/${p.id}` as PartKey].b[0].length).toBe(Math.round(partSecs(t, p) * RATE)); expect((partSecs(t, p) * RATE) % 1).toBe(0); }
    if (t.pulse) { const per = (pulseHz(t) * 60) / t.bpm; expect(Math.abs(per - Math.round(per))).toBeLessThan(1e-9); expect(pulseHz(t)).toBeGreaterThan(15); expect(pulseHz(t)).toBeLessThan(17.5); }
  });
  it.each(TRACKS)('%s: takes at least 25 minutes to come back to the same place', (id) => {
    const t = track(id), beats = t.parts.map((p) => p.bars * 4);
    expect((beats.reduce(lcm) * 60) / t.bpm).toBeGreaterThan(25 * 60);
    expect(barSecs(t)).toBeGreaterThan(1);
  });
  it('really does differ from vibe to vibe', () => {
    const busy = (id: string) => { const c = all[id as PartKey].b[0]; let n = 0, was = 0; for (let i = 0; i + 640 <= c.length; i += 640) { const v = rms(c, i, i + 640); if (v > was * 1.8 && v > 0.03) n++; was = v; } return n / (c.length / RATE); };
    expect(busy('techno/kick')).toBeGreaterThan(1.8); expect(busy('rush/break')).toBeGreaterThan(busy('keys/beat')); expect(track('techno').bpm).toBeGreaterThan(track('sunny').bpm); expect(track('tide').bpm).toBeLessThan(track('keys').bpm);
  });
  it('has something in the middle for the pulse to work on', () => {
    for (const id of TRACKS) if (track(id).pulse) expect(Math.max(...track(id).parts.map((p) => { const c = all[`${id}/${p.id}` as PartKey].b[0]; let lo = 0, hi = 0, m = 0; const a = 1 - Math.exp((-2 * Math.PI * 1000) / RATE), z = 1 - Math.exp((-2 * Math.PI * 200) / RATE); for (const v of c) { hi += a * (v - hi); lo += z * (hi - lo); m += (hi - lo) ** 2; } return Math.sqrt(m / c.length) * p.level; }))).toBeGreaterThan(0.025);
  });
});
it('orders the noises from dark to bright', () => { expect(bright(all.brown.b[0])).toBeLessThan(bright(all.pink.b[0]) / 2); expect(bright(all.pink.b[0])).toBeLessThan(bright(all.white.b[0])); });
it('waves rise and fall', () => { const c = all.ocean.b[0], v = Array.from({ length: 50 }, (_, i) => rms(c, i * RATE, (i + 1) * RATE)); expect(Math.max(...v) / Math.min(...v)).toBeGreaterThan(4); });
it('names mixes, and plays one piece of music at a time', () => {
  expect(mixName({ rain: 0.6, brown: 0.4 })).toBe('Rainy desk'); expect(mixName({ fire: 0.2, brown: 0.4 })).toBe('Campfire and brown noise'); expect(mixName({})).toBe('No sound');
  expect(new Set([...FOCUS_MIXES, ...CALM_MIXES].map((m) => m.name)).size).toBe(FOCUS_MIXES.length + CALM_MIXES.length);
  expect(withSound({ tide: 0.7, rain: 0.3 }, 'techno', 0.6)).toEqual({ rain: 0.3, techno: 0.6 }); expect(withSound({ tide: 0.7 }, 'rain', 0.5)).toEqual({ tide: 0.7, rain: 0.5 });
});
