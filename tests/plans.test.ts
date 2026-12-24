import { describe, expect, it } from 'vitest';
import { HOUSE_USUAL, GYM_PRESETS, DEFAULT_GYM } from '../src/core/equipment';
import { allExercises, exercise, findExercise } from '../src/core/exercises';
import { BAND, BODY, howFor, HOW, MIX, rungs } from '../src/core/ladder';
import { gymFor, nextLoad } from '../src/core/loads';
import { daysFor, estMinutes, PLANS } from '../src/core/plans';
import { suggest } from '../src/core/progress';
import { buildDay, canDo, weeklySets } from '../src/core/swap';
import { MUSCLES, type Muscle, type Place } from '../src/core/types';
import { profile, session, T } from './fixtures';

const KITS: [string, Place, ReturnType<typeof profile>][] = [
  ['a gym', 'gym', profile()], ['a gym and bands', 'mix', profile()], ['a gym and bands, no anchor', 'mix', profile({ hasAnchor: false })], ['bands', 'bands', profile()], ['bands, no anchor', 'bands', profile({ hasAnchor: false })], ['no kit', 'none', profile({ hasAnchor: false })],
  ['no kit, starting out', 'none', profile({ level: 1 })], ['no kit, strong', 'none', profile({ level: 3 })], ['dumbbells at home and bands', 'mix', profile({ gym: { ...DEFAULT_GYM, missing: GYM_PRESETS.find((x) => x.id === 'homedb')!.missing } })],
];
const BIG: Muscle[] = ['chest', 'lats', 'upperback', 'shoulders', 'quads', 'hamstrings', 'glutes'], MID: Muscle[] = ['biceps', 'triceps', 'reardelts', 'calves', 'abs'];

describe('every plan trains every muscle', () => {
  for (const [name, place, p] of KITS) it(`with ${name}`, () => {
    const low: string[] = [];
    for (const pl of PLANS) {
      const days = pl.list.map((d) => buildDay(d, place, 2, p, T)), c = weeklySets(days, pl.days.length), [big, mid, small] = pl.days.length < 3 ? [5, 2.5, 1] : [7.5, 4.5, 1.5];
      for (const { id } of MUSCLES) { const need = BIG.includes(id) ? big : MID.includes(id) ? mid : small; if ((c[id] ?? 0) < need) low.push(`${pl.id} ${id} ${c[id] ?? 0}/${need}`); }
      days.forEach((d, i) => { expect(d.length, `${pl.id} ${i}`).toBeGreaterThanOrEqual(pl.list[i].slots.length - 1); expect(new Set(d.map((s) => s.ex)).size).toBe(d.length); for (const s of d) expect(canDo(exercise(s.ex), place, p), s.ex).toBe(true); expect(estMinutes(d), `${pl.id} ${i}`).toBeLessThanOrEqual(65); });
    }
    expect(low).toEqual([]);
  });
  it('still gives a decent day with an empty house', () => { for (const pl of PLANS) for (const d of pl.list) expect(buildDay(d, 'none', 2, profile({ house: [], hasAnchor: false }), T).length, `${pl.id} ${d.id}`).toBeGreaterThanOrEqual(4); });
  it('comes in three lengths, and every one hits the day’s main muscles', () => {
    for (const [name, place, p] of KITS) for (const pl of PLANS) for (const d of pl.list) {
      const [q, n, l] = ([1, 2, 3] as const).map((x) => buildDay(d, place, x, p, T)), at = `${name} ${pl.id} ${d.id}`, big = (x: typeof q) => new Set(x.flatMap((s) => exercise(s.ex).primary).filter((m) => BIG.includes(m)));
      expect(q.length, at).toBeGreaterThanOrEqual(4); expect(q.length, at).toBeLessThanOrEqual(5); expect(estMinutes(q), at).toBeLessThanOrEqual(30);
      for (const m of big(n)) expect(big(q).has(m) || q.length === 5, `${at} ${m}`).toBe(true);
      expect(l.length, at).toBeGreaterThan(n.length); expect(estMinutes(l), at).toBeGreaterThan(estMinutes(n)); expect(estMinutes(l), at).toBeLessThanOrEqual(80); expect(new Set(l.map((s) => s.ex)).size, at).toBe(l.length);
    }
    const p = profile({ lighterUntil: '2027-01-01' }), d = PLANS[0].list[0]; expect(buildDay(d, 'gym', 3, p, T)).toEqual(buildDay(d, 'gym', 2, p, T));
  });
  it('has the splits people ask for, for two to six days', () => {
    expect(PLANS.find((x) => x.id === 'ppl')!.list.map((d) => d.name)).toEqual(['Push A', 'Pull A', 'Legs A', 'Push B', 'Pull B', 'Legs B']);
    for (const n of [2, 3, 4, 5, 6]) expect(PLANS.some((x) => x.fits!.includes(n))).toBe(true);
    for (const x of PLANS) { expect(x.fits).toContain(x.days.length); for (const d of x.list) for (const s of d.slots) expect(findExercise(s.ex), s.ex).toBeTruthy(); }
    const ppl = PLANS.find((x) => x.id === 'ppl')!; expect(daysFor(ppl, [1, 3, 5])).toEqual([1, 3, 5]); expect(daysFor(ppl, [2])).toEqual(ppl.days);
  });
});
describe('mixing bands and kit', () => {
  const day = (id: string, i = 0) => PLANS.find((x) => x.id === id)!.list[i];
  it('uses both in every session, often in one exercise, and keeps the first lift plain', () => {
    for (const pl of PLANS) if (!['bands3', 'body3'].includes(pl.id)) for (const d of pl.list) {
      const b = buildDay(d, 'mix', 2, profile(), T).map((s) => exercise(s.ex)), band = (e: (typeof b)[number]) => e.kind === 'band' || !!e.plusBand;
      expect(b.filter(band).length, `${pl.id} ${d.id}`).toBeGreaterThanOrEqual(2); expect(b.filter((e) => !band(e)).length).toBeGreaterThanOrEqual(2); expect(band(b[0])).toBe(false);
    }
    expect(buildDay(day('ppl'), 'mix', 2, profile(), T).map((s) => s.ex)).toContain('dbohpb');
  });
  it('leaves the separate ones separate', () => {
    for (const pl of PLANS) for (const d of pl.list) { if (pl.id !== 'bands3') for (const s of buildDay(d, 'gym', 2, profile(), T)) expect(exercise(s.ex).kind === 'band' || exercise(s.ex).plusBand, s.ex).toBeFalsy(); for (const s of buildDay(d, 'bands', 2, profile(), T)) expect(exercise(s.ex).plusBand).toBeFalsy(); for (const s of buildDay(d, 'none', 2, profile(), T)) expect(exercise(s.ex).kind).not.toBe('band'); }
    for (const e of allExercises()) if (e.plusBand) { expect(canDo(e, 'gym', profile())).toBe(false); expect(canDo(e, 'mix', profile()), e.id).toBe(true); }
  });
  it('keeps to what you’ve swapped yourself', () => { expect(buildDay(day('ppl'), 'mix', 2, profile({ swaps: { 'mix:dbohp': 'shoulderpress' } }), T)[1].ex).toBe('shoulderpress'); });
});
describe('not much kit', () => {
  it('only names exercises that exist and do that job', () => {
    for (const l of [BODY, BAND, MIX]) for (const [k, v] of Object.entries(l)) for (const id of v!.split(/[ /]/)) expect(findExercise(id), `${k} ${id}`).toBeTruthy();
    for (const l of [BODY, BAND]) for (const lv of [1, 2, 3] as const) for (const k of Object.keys(l)) expect(rungs(l, k as never, lv).length).toBeGreaterThan(0);
  });
  it('gives real pulls and loaded legs, not only floor work', () => {
    const pull = buildDay(PLANS.find((x) => x.id === 'ppl')!.list[1], 'none', 2, profile(), T).map((s) => s.ex); expect(pull).toEqual(expect.arrayContaining(['tablerow', 'packcurl'])); expect(pull).not.toContain('pronepull');
    expect(buildDay(PLANS.find((x) => x.id === 'ppl')!.list[1], 'none', 2, profile({ house: [...HOUSE_USUAL, 'pullupbar'] }), T)[0].ex).toBe('pullup');
    expect(buildDay(PLANS.find((x) => x.id === 'ppl')!.list[0], 'none', 2, profile({ level: 1 }), T)[0].ex).toBe('kneepushup');
  });
  it('says how to make it hard, except in a lighter week or at the gym', () => {
    const d = PLANS[0].list[0], hows = (pl: Place, en: 1 | 2, p = profile()) => buildDay(d, pl, en, p, T).filter((s) => s.how).length;
    expect(hows('none', 2)).toBeGreaterThan(4); expect(hows('bands', 2)).toBeGreaterThan(4); expect(hows('none', 1)).toBeGreaterThan(2); expect(hows('gym', 2)).toBe(0); expect(hows('none', 2, profile({ lighterUntil: '2027-01-01' }))).toBe(0);
    for (const e of allExercises()) { const h = howFor(e); if (h) expect(HOW[h]).toBeTruthy(); }
  });
  it('adds to a rucksack a kilo at a time, whatever dumbbells the gym has', () => {
    const p = profile({ gym: { ...DEFAULT_GYM, dbMin: 10, dbStep: 5 } }), e = exercise('packrow'); expect(nextLoad(8, e, gymFor(e, p))).toBe(9);
    const h = [{ day: '2026-12-20', log: session('2026-12-20', 'packrow', [1, 2, 3].map(() => ({ kg: 8, reps: 20, done: true, rir: 2 }))).slots[0] }]; expect(suggest('packrow', 10, 20, h, p, T)).toMatchObject({ move: 'up' });
  });
});
