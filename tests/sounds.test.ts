import { describe, expect, it } from 'vitest';
import { make, type Key } from '../src/core/make';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { barSecs, plan, pulseHz, sectionBars, stemUrl, track, type Lively } from '../src/core/music';
import { CALM_MIXES, FOCUS_MIXES, isTrack, mixName, RATE, SOUNDS, TRACKS, withSound, type LoopId, type Stereo } from '../src/core/sounds';

const loops = SOUNDS.filter((s) => !isTrack(s.id)).map((s) => s.id as LoopId), steady = new Set(SOUNDS.filter((s) => s.group === 'Steady noise').map((s) => s.id as Key));
const all = Object.fromEntries(loops.map((k) => { const t = performance.now(), b = make(k); return [k, { b, ms: performance.now() - t }]; })) as Record<Key, { b: Stereo; ms: number }>;
const rms = (c: Float32Array, a = 0, z = c.length) => { let s = 0; for (let i = a; i < z; i++) s += c[i] ** 2; return Math.sqrt(s / (z - a)); };
/** Share of the energy that's in quick changes: a rough "brightness". */
const bright = (c: Float32Array) => { let d = 0, s = 0; for (let i = 1; i < c.length; i++) { d += (c[i] - c[i - 1]) ** 2; s += c[i] ** 2; } return Math.sqrt(d / s); };

describe.each(loops)('%s', (id) => {
  const { b, ms } = all[id];
  it('is clean: no gaps, no clipping, no offset, real stereo', () => {
    for (const c of b) {
      let peak = 0, mean = 0; for (const v of c) { if (!Number.isFinite(v)) throw new Error('bad sample'); peak = Math.max(peak, Math.abs(v)); mean += v; }
      expect(peak).toBeLessThan(0.96); expect(Math.abs(mean / c.length)).toBeLessThan(0.001); expect(rms(c)).toBeGreaterThan(0.025); expect(rms(c)).toBeLessThan(0.2);
    }
    expect(b[0].length).toBe(b[1].length);
    expect(b[0].some((v, i) => Math.abs(v - b[1][i]) > 0.005)).toBe(true); // deep parts are centred on purpose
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
describe.each(TRACKS)('music: %s', (id) => {
  const t = track(id), rnd = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  it('has a file for every stem in both chapters, and nothing left over', () => {
    const want = t.stems.flatMap((x, ch) => Object.keys(x).map((n) => stemUrl(id, ch as 0 | 1, n)));
    for (const f of want) { expect(existsSync(`public/${f}`), f).toBe(true); expect(statSync(`public/${f}`).size, f).toBeGreaterThan(15_000); }
    expect(readdirSync(`public/music/${id}`).length).toBe(want.length); expect(t.stems).toHaveLength(2); expect(Object.keys(t.stems[0])).toEqual(Object.keys(t.stems[1]));
  });
  it('only asks for stems it has, uses all of them, and always has something to hold it together', () => {
    const have = Object.keys(t.stems[0]);
    for (const s of t.scenes) { for (const n of s.on) expect(have, `${s.e} ${n}`).toContain(n); expect(new Set(s.on).size).toBe(s.on.length); expect(s.on.some((n) => ['c', 'p', 'h'].includes(t.stems[0][n]))).toBe(true); }
    expect(new Set(t.scenes.flatMap((s) => s.on)).size).toBe(have.length); expect(new Set(t.scenes.map((s) => s.on.slice().sort().join())).size).toBe(t.scenes.length);
  });
  it('moves without jumping: no repeats, no leaps, plenty of variety, at the energy you asked for', () => {
    for (const lively of [0, 1, 2] as Lively[]) for (let seed = 1; seed < 12; seed++) {
      const p = plan(t, [], 60, lively, rnd(seed)), e = p.map((i) => t.scenes[i].e);
      p.forEach((x, i) => { if (i) { expect(x).not.toBe(p[i - 1]); expect(Math.abs(e[i] - e[i - 1])).toBeLessThanOrEqual(1); } });
      expect(e[0]).toBeLessThanOrEqual(lively === 2 ? 3 : 2); expect(new Set(p).size).toBeGreaterThanOrEqual(lively === 0 ? 2 : 3);
      const avg = e.slice(3).reduce((a, x) => a + x, 0) / (e.length - 3); if (lively === 0) expect(avg).toBeLessThan(2.4); if (lively === 2 && id !== 'float') expect(avg).toBeGreaterThan(2.7);
      expect(plan(t, p, 1, lively, rnd(3))[0]).not.toBe(p[59]);
    }
  });
  it('keeps to the beat: whole bars, sections of 13 to 40 seconds that fit the loop, and a pulse on every beat', () => {
    expect(t.secs * 48000 % 1).toBeLessThan(1e-6 + 1); expect(Math.abs(t.secs - t.bars * barSecs(t))).toBeLessThan(1e-4);
    const sec = sectionBars(t) * barSecs(t); expect(sec).toBeGreaterThan(12); expect(sec).toBeLessThan(40); expect(t.bars % sectionBars(t)).toBe(0);
    if (t.pulse) { const per = (pulseHz(t) * 60) / t.bpm; expect(Math.abs(per - Math.round(per))).toBeLessThan(1e-9); expect(pulseHz(t)).toBeGreaterThan(14.5); expect(pulseHz(t)).toBeLessThan(17.5); }
  });
});
it('covers slow to fast', () => { expect(track('techno').bpm).toBeGreaterThan(track('sunny').bpm); expect(track('rush').bpm).toBeGreaterThan(track('techno').bpm); expect(track('keys').bpm).toBeLessThan(track('wood').bpm); });
it('orders the noises from dark to bright', () => { expect(bright(all.brown.b[0])).toBeLessThan(bright(all.pink.b[0]) / 2); expect(bright(all.pink.b[0])).toBeLessThan(bright(all.white.b[0])); });
it('waves rise and fall', () => { const c = all.ocean.b[0], v = Array.from({ length: 50 }, (_, i) => rms(c, i * RATE, (i + 1) * RATE)); expect(Math.max(...v) / Math.min(...v)).toBeGreaterThan(4); });
it('names mixes, and plays one piece of music at a time', () => {
  expect(mixName({ rain: 0.6, brown: 0.4 })).toBe('Rainy desk'); expect(mixName({ fire: 0.2, brown: 0.4 })).toBe('Campfire and brown noise'); expect(mixName({})).toBe('No sound');
  expect(new Set([...FOCUS_MIXES, ...CALM_MIXES].map((m) => m.name)).size).toBe(FOCUS_MIXES.length + CALM_MIXES.length);
  expect(withSound({ tide: 0.7, rain: 0.3 }, 'techno', 0.6)).toEqual({ rain: 0.3, techno: 0.6 }); expect(withSound({ tide: 0.7 }, 'rain', 0.5)).toEqual({ tide: 0.7, rain: 0.5 });
});
