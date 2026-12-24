import { describe, expect, it } from 'vitest';
import { addDays, dayKey } from '../src/core/dates';
import { ITEMS, TIERS } from '../src/core/plates';
import { settleSettings } from '../src/core/merge';
import { bagId, challenges, costOf, days, dryRun, earned, levelOf, nextBag, rewards, roll, run, SLOTS, visitChalk, type Bag, type Log } from '../src/core/rewards';

const T = '2026-12-24', at = (h: number, d = T) => { const [y, m, x] = d.split('-').map(Number); return new Date(y, m - 1, x, h).getTime(); };
const visits = (...ago: number[]) => ago.map((n) => ({ day: addDays(T, -n), at: at(9, addDays(T, -n)) }));
const log = (x: Partial<Log> = {}): Log => ({ visits: visits(0), bags: [], sessions: [], cardio: [], stretch: [], mind: [], study: [], water: [], sore: [], waterTarget: 2000, ...x });
const work = (day: string, n = 1) => Array.from({ length: n }, () => ({ day, start: at(17, day), end: at(18, day), status: 'done' as const, plan: '', planDay: '', place: 'gym' as const, energy: 2 as const, lastTouch: 0, slots: [{ slot: 'a', exercise: 'squat', lo: 5, hi: 8, rest: 90, sets: [{ done: true, kg: 60, reps: 5 }] }] }));
const bag = (id: string, x: Partial<Bag> = {}) => ({ id, day: T, at: at(9), chalk: 15, tier: 'common' as const, ...x });

describe('turning up', () => {
  it('counts days in a row, and still counts yesterday’s run before you’ve opened it today', () => {
    expect(run(visits(0, 1, 2), T)).toMatchObject({ days: 3, best: 3, today: true });
    expect(run(visits(1, 2, 3), T)).toMatchObject({ days: 3, today: false, away: 0 });
    expect(run([...visits(0, 1), ...visits(0)], T).days).toBe(2); // two devices, one day
    expect(run([], T)).toMatchObject({ days: 0, best: 0, today: false });
  });
  it('covers a missed day with a spare, then earns it back after a week', () => {
    expect(run(visits(0, 2, 3), T)).toMatchObject({ days: 3, spares: 0, covered: true });
    expect(run(visits(0, 2, 4), T)).toMatchObject({ days: 1, best: 2, away: 1 });
    expect(run(visits(0, 1, 2, 3, 4, 5, 6), T).spares).toBe(2);
    expect(run(visits(...Array.from({ length: 40 }, (_, i) => i)), T).spares).toBe(2);
  });
  it('starts again after a long gap, keeps your best, and has a bag waiting', () => {
    expect(run(visits(0, 9, 10, 11), T)).toMatchObject({ days: 1, best: 3, away: 8 });
    expect(rewards(log({ visits: visits(0, 9, 10) }), at(9)).ready.map((b) => b.name)).toContain('Welcome back bag');
    expect(rewards(log({ visits: visits(9, 10) }), at(9)).run).toMatchObject({ days: 0, best: 2 });
  });
  it('is worth a little more each day, up to a point', () => { expect([1, 2, 6, 60].map(visitChalk)).toEqual([5, 10, 30, 30]); });
});
describe('chalk', () => {
  const day = (x: Partial<Log>) => earned(days(log(x)).get(T)!, 2000);
  it('has a ceiling on everything, so there’s nothing to grind', () => {
    expect(day({ sessions: work(T) })).toBe(60); expect(day({ sessions: work(T, 3) })).toBe(60);
    expect(day({ water: [{ day: T, ml: 2000 }] })).toBe(16); expect(day({ water: [{ day: T, ml: 9000 }] })).toBe(16);
    expect(day({ study: [{ day: T, start: 0, secs: 9 * 3600 }] })).toBe(120);
    expect(day({ cardio: [{ day: T, start: 0, what: 'run', mins: 300 }] })).toBe(40);
  });
  it('counts training from before rewards existed, without handing out a bag for every old level', () => {
    const old = Array.from({ length: 40 }, (_, i) => work(addDays(T, -i - 2))).flat(), r = rewards(log({ sessions: old }), at(9));
    expect(r.level.level).toBeGreaterThan(8);
    expect(r.ready.map((b) => b.id)).toEqual(['bag:welcome', bagId(T, 'morning')]);
  });
  it('turns into levels that never stop', () => {
    expect(levelOf(0)).toMatchObject({ level: 1, into: 0, need: 60 }); expect(levelOf(60).level).toBe(2); expect(levelOf(59).level).toBe(1);
    expect(costOf(500)).toBe(600); expect(levelOf(100_000).level).toBeGreaterThan(150); expect(levelOf(100_000).rank).toBe('Living legend');
  });
  it('goes back down if you undo something', () => { expect(rewards(log({ water: [{ day: T, ml: 500 }] }), at(9)).chalk - rewards(log(), at(9)).chalk).toBe(4); });
});
describe('gym bags', () => {
  const ids = (h: number, x: Partial<Log> = {}) => rewards(log({ bags: [bag('bag:welcome')], ...x }), at(h)).ready.map((b) => b.id);
  it('has four through the day and none at night', () => {
    expect([6, 12, 16, 19].map((h) => ids(h)[0])).toEqual(SLOTS.map((s) => bagId(T, s.id)));
    for (const h of [22, 23, 0, 3]) expect(ids(h)).toEqual([]);
  });
  it('gives each one once', () => { expect(ids(9, { bags: [bag('bag:welcome'), bag(bagId(T, 'morning'))] })).toEqual([]); });
  it('keeps the ones you’ve earned for two weeks', () => {
    const d = addDays(T, -3), x = { visits: visits(0, 1, 2, 3), sessions: work(d), study: [{ day: d, start: 0, secs: 1500 }] };
    expect(ids(23, x)).toEqual(expect.arrayContaining([bagId(d, 'workout'), bagId(d, 'study')]));
    expect(ids(23, { visits: visits(0, 20), sessions: work(addDays(T, -20)) }).filter((i) => i.includes('workout'))).toEqual([]);
  });
  it('knows when the next one’s due', () => {
    expect(nextBag(at(9))).toBe(at(11)); expect(nextBag(at(19))).toBe(at(5, addDays(T, 1))); expect(nextBag(at(3))).toBe(at(5));
  });
  it('always finds something new by the third bag, never a repeat, until the rack’s full', () => {
    let s = 7; const rand = () => (s = (s * 48271) % 2147483647) / 2147483647;
    const owned = new Set<string>(), bags: Bag[] = []; let longest = 0, n = 0;
    while (owned.size < ITEMS.length && n < 2000) {
      const got = roll(owned, dryRun(bags), n === 0, rand);
      if (n === 0) expect(got.item && got.tier !== 'common').toBeTruthy();
      if (got.item) { expect(owned.has(got.item)).toBe(false); owned.add(got.item); }
      bags.push({ day: T, at: n++, ...got }); longest = Math.max(longest, dryRun(bags));
    }
    expect(longest).toBeLessThanOrEqual(2); expect(n).toBeGreaterThan(60); expect(n).toBeLessThan(160);
    expect(roll(owned, 9, false, rand).item).toBeUndefined();
  });
  it('sticks to the odds it shows', () => {
    expect(TIERS.reduce((a, t) => a + t.odds, 0)).toBe(100);
    let s = 11; const rand = () => (s = (s * 48271) % 2147483647) / 2147483647, c: Record<string, number> = {};
    for (let i = 0; i < 20_000; i++) { const t = roll(new Set(), 0, false, rand).tier; c[t] = (c[t] ?? 0) + 1; }
    for (const t of TIERS) expect(Math.abs(c[t.id] / 200 - t.odds)).toBeLessThan(1.2);
  });
});
describe('challenges', () => {
  it('gives the same three to every device, and mixes them up', () => {
    expect(challenges(T).map((c) => c.id)).toEqual(challenges(T).map((c) => c.id));
    const seen = new Set(Array.from({ length: 60 }, (_, i) => challenges(addDays(T, i)).map((c) => c.id).join()));
    expect(seen.size).toBeGreaterThan(12);
    for (let i = 0; i < 90; i++) expect(new Set(challenges(addDays(T, i)).map((c) => c.id)).size).toBe(3);
  });
  it('never asks for food, weight or a full workout', () => {
    for (let i = 0; i < 90; i++) for (const c of challenges(addDays(T, i))) expect(c.text).not.toMatch(/calor|weigh|\beat|workout|train/i);
  });
  it('gives a bag for all three', () => {
    const x = { mind: [{ day: T, what: 'even', secs: 600 }], stretch: [{ day: T, start: 0, secs: 1200, name: '', items: [] }], study: [{ day: T, start: 0, secs: 1800 }], water: [{ day: T, ml: 1000 }], sore: [{ muscle: 'chest' as const, feel: 'fine' as const, at: at(9) }], bags: ['morning', 'midday', 'afternoon'].map((s) => bag(bagId(T, s))) };
    const r = rewards(log(x), at(16)); expect(r.challenges.every((c) => c.done)).toBe(true); expect(r.swept).toBe(true); expect(r.ready.map((b) => b.name)).toContain('Clean sweep bag');
  });
});
describe('rewards and everything else', () => {
  it('doesn’t make two new devices look as if they’ve met', () => {
    const rec = (id: string, kind: string, updatedAt: number) => ({ id, kind, updatedAt, data: {} });
    const v = rec(`visit:${dayKey(at(9))}`, 'visit', 5), phone = [rec('profile', 'profile', 1), rec('s1', 'session', 1), rec('s2', 'session', 2), v], pc = [rec('profile', 'profile', 100), rec('w', 'water', 100), v];
    expect(settleSettings(phone as never, pc as never)).toHaveLength(1);
  });
});
