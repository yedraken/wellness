import { afterEach, describe, expect, it } from 'vitest';
import { buildWorkout, readiest, SPLITS } from '../src/core/build';
import { activeMinutes, CARDIO_KINDS, pace } from '../src/core/cardio';
import { addDays, at } from '../src/core/dates';
import { ALL_EQUIPMENT, DEFAULT_GYM, GYM_PRESETS, HOUSE, readGym } from '../src/core/equipment';
import { allExercises, exercise, EXERCISES, setOwnExercises } from '../src/core/exercises';
import { gymFor, nextLoad } from '../src/core/loads';
import { parseDoc, toDoc } from '../src/core/merge';
import { dayFood, intake, needs, targetFor } from '../src/core/needs';
import { applyPreset, planNotifications, type NotifyContext } from '../src/core/notify';
import { allPlans, defaultSlot, estMinutes, plan, PLANS, planDayName, sessionName, setOwnPlans, type Plan } from '../src/core/plans';
import { hoursFor, recovery } from '../src/core/recover';
import { sessionsIn, streak, withCardio } from '../src/core/stats';
import { alternatives, canDo, inGym, onlyNeeds, resolve } from '../src/core/swap';
import { MUSCLES, PATTERNS, type Body, type Exercise, type Rec, type Session } from '../src/core/types';
import { profile, session, T } from './fixtures';

const H = 3_600_000;
afterEach(() => { setOwnExercises([]); setOwnPlans([]); });

describe('your gym', () => {
  it('starts with everything, and every exercise can be done there or with bands', () => {
    for (const e of EXERCISES) expect((['gym', 'bands', 'lazy', 'mix'] as const).some((p) => canDo(e, p, profile({ house: HOUSE.map((h) => h.id) }))), e.id).toBe(true);
  });
  it('only asks for kit that’s on the list, and every kind of kit is used by something', () => {
    const ids = new Set([...ALL_EQUIPMENT.map((e) => e.id), ...HOUSE.map((e) => e.id), 'loop', 'anchor']);
    EXERCISES.forEach((e) => e.needs.flat().forEach((n) => expect(ids.has(n), `${e.id} needs ${n}`).toBe(true)));
    const used = new Set([...EXERCISES.flatMap((e) => e.needs.flat()), ...CARDIO_KINDS.map((c) => c.needs)]);
    // A pool, ropes and skipping ropes have cardio entries that don't insist on the gym having them.
    expect(ALL_EQUIPMENT.map((e) => e.id).filter((e) => !used.has(e)).sort()).toEqual(['jumprope', 'pool']);
  });
  it('drops exercises when kit goes, and swaps them for something that works the same muscle', () => {
    const p = profile({ gym: { ...DEFAULT_GYM, missing: ['hacksquat', 'barbell'] } });
    expect(canDo(exercise('hacksquat'), 'gym', p)).toBe(false);
    const r = resolve('squat', 'gym', p, T)!;
    expect(r.id).not.toBe('squat'); expect(r.primary).toContain('quads');
    expect(onlyNeeds(exercise('hacksquat'))).toBe('hacksquat'); expect(onlyNeeds(exercise('bench'))).toBe(null);
  });
  it('reads a version 1.1 gym: untouched means everything, changed keeps the changes', () => {
    const old = 'barbell dumbbells kettlebells ezbar rack smith bench incline pullupbar dipbars backext cable latpulldown cablerow chestpress shoulderpress rowmachine pecdeck assistpull preacher legpress hacksquat legext legcurl calfmachine abmachine'.split(' ');
    expect(readGym({ equipment: old }).missing).toEqual([]);
    const g = readGym({ equipment: ['dumbbells', 'bench'], dbMax: 20 });
    expect(inGym('dumbbells', g)).toBe(true); expect(inGym('smith', g)).toBe(false); expect(inGym('treadmill', g)).toBe(true); expect(g.dbMax).toBe(20);
    expect(readGym(undefined).missing).toEqual([]);
  });
  it('uses a step you’ve set for one machine, and leaves the others alone', () => {
    const p = profile({ prefs: { pulldown: { step: 2.5 } } });
    expect(nextLoad(40, exercise('pulldown'), gymFor(exercise('pulldown'), p))).toBe(42.5);
    expect(nextLoad(40, exercise('cablerow'), gymFor(exercise('cablerow'), p))).toBe(45);
  });
});

const mine: Exercise = { id: 'own-1', name: 'Stone lift', pattern: 'hinge', primary: ['glutes'], secondary: [], kind: 'dumbbell', needs: [['stones']], cues: [], own: true };
describe('your own exercises and plans', () => {
  it('only offers one where you have the kit, and hides ones you’ve ruled out', () => {
    setOwnExercises([mine]);
    expect(allExercises()).toHaveLength(EXERCISES.length + 1);
    expect(canDo(mine, 'gym', profile())).toBe(false);
    const p = profile({ gym: { ...DEFAULT_GYM, extra: [{ id: 'stones', name: 'Atlas stones' }] } });
    expect(alternatives('rdl', 'gym', p, T).map((e) => e.id)).toContain('own-1');
    expect(alternatives('rdl', 'gym', { ...p, prefs: { 'own-1': { hide: true } } }, T).map((e) => e.id)).not.toContain('own-1');
    expect(alternatives('rdl', 'gym', { ...p, prefs: { 'own-1': { fav: true } } }, T).findIndex((e) => e.id === 'own-1')).toBeLessThan(alternatives('rdl', 'gym', p, T).findIndex((e) => e.id === 'own-1') + 1);
  });
  it('keeps the name in old workouts after you delete it, and copes with one it’s never heard of', () => {
    setOwnExercises([], [mine]);
    expect(allExercises()).toHaveLength(EXERCISES.length); expect(exercise('own-1').name).toBe('Stone lift');
    expect(exercise('9f2c-unknown-id').name).toBe('An exercise from another device');
    expect(canDo(exercise('9f2c-unknown-id'), 'gym', profile())).toBe(false);
  });
  it('uses your plan, survives it being emptied or deleted, and keeps old names', () => {
    const p: Plan = { id: 'p1', name: 'Mine', days: [1], about: '', best: '', list: [{ id: 'd1', name: 'Heavy day', slots: [defaultSlot(exercise('squat'))] }] };
    setOwnPlans([p]);
    expect(plan('p1').name).toBe('Mine'); expect(allPlans()).toHaveLength(PLANS.length + 1); expect(planDayName('p1', 'd1')).toBe('Heavy day');
    setOwnPlans([{ ...p, list: [] }]); expect(plan('p1').id).toBe('full3');
    setOwnPlans([], [p]); expect(plan('p1').id).toBe('full3'); expect(planDayName('p1', 'd1')).toBe('Heavy day');
    expect(sessionName({ plan: '', planDay: '' })).toBe('Workout'); expect(sessionName({ plan: 'full3', planDay: 'a' })).toBe('Full body A'); expect(sessionName({ name: 'Legs', plan: 'full3', planDay: 'a' })).toBe('Legs');
  });
  it('syncs kinds of entry it doesn’t know yet instead of losing them', () => {
    const r = { id: 'x', kind: 'sleep', updatedAt: 5, data: { h: 8 } } as unknown as Rec;
    expect(parseDoc(JSON.stringify(toDoc([r], 6))).records).toEqual([r]);
  });
  it('has a movement name for every pattern in the library', () => { const p = new Set(PATTERNS.map((x) => x.id)); EXERCISES.forEach((e) => expect(p.has(e.pattern), e.id).toBe(true)); });
});

describe('building a workout', () => {
  it('hits every muscle you pick, fits the time, never repeats, and only uses your kit', () => {
    for (const g of GYM_PRESETS) for (const s of SPLITS) for (const mins of [20, 45, 75]) for (const place of ['gym', 'bands', 'lazy'] as const) {
      const p = profile({ gym: { ...DEFAULT_GYM, missing: g.missing }, hasAnchor: false });
      const w = buildWorkout(s.muscles, mins, place, p, [], T);
      const tag = `${g.id} ${s.id} ${mins} ${place}`;
      expect(w.length, tag).toBeGreaterThanOrEqual(2);
      if (w.length > 2) expect(estMinutes(w), tag).toBeLessThanOrEqual(mins);
      expect(new Set(w.map((x) => x.ex)).size, tag).toBe(w.length);
      w.forEach((x) => { expect(canDo(exercise(x.ex), place, p), tag).toBe(true); expect(exercise(x.ex).primary.some((m) => s.muscles.includes(m)), tag).toBe(true); });
      if (mins === 75 && g.id === 'full' && place === 'gym') for (const m of s.muscles) expect(w.some((x) => exercise(x.ex).primary.includes(m)), `${tag} ${m}`).toBe(true);
    }
  });
  it('gives a different one when you ask again, and starts with the big lifts', () => {
    const a = buildWorkout(SPLITS[1].muscles, 45, 'gym', profile(), [], T), b = buildWorkout(SPLITS[1].muscles, 45, 'gym', profile(), [], T, 1);
    expect(a.map((x) => x.ex)).not.toEqual(b.map((x) => x.ex));
    expect(a.every((x) => exercise(x.ex).kind !== 'band')).toBe(true); // bands only fill in when the gym has nothing else
    expect(['hpush', 'vpull', 'hpull', 'ipush', 'vpush']).toContain(exercise(a[0].ex).pattern);
  });
  it('leaves out what hurts and what you’ve hidden', () => {
    const base = buildWorkout(['quads'], 45, 'gym', profile(), [], T)[0].ex;
    expect(buildWorkout(['quads'], 45, 'gym', profile({ avoid: { [base]: addDays(T, 5) } }), [], T).map((x) => x.ex)).not.toContain(base);
    expect(buildWorkout(['quads'], 45, 'gym', profile({ prefs: { [base]: { hide: true } } }), [], T).map((x) => x.ex)).not.toContain(base);
  });
});

const now = at(T, '18:00').getTime();
const did = (ago: number, ex: string, n: number, rir = 1): Session => ({ ...session(addDays(T, -Math.ceil(ago / 24)), ex, Array.from({ length: n }, () => ({ done: true, kg: 50, reps: 8, rir }))), start: now - ago * H - H, end: now - ago * H });
describe('recovery', () => {
  it('matches what the studies found: about two days for three hard sets, longer for more', () => {
    expect(hoursFor(3)).toBeGreaterThan(36); expect(hoursFor(3)).toBeLessThanOrEqual(48);
    expect(hoursFor(7)).toBeGreaterThan(60); expect(hoursFor(7)).toBeLessThanOrEqual(96); expect(hoursFor(40)).toBe(96); expect(hoursFor(0.5)).toBe(0);
    expect(recovery([did(1, 'bench', 4)], [], [], now).chest.state).toBe('tired');
    expect(recovery([did(40, 'bench', 4)], [], [], now).chest.state).toBe('nearly');
    expect(recovery([did(60, 'bench', 4)], [], [], now).chest.state).toBe('ready');
    expect(recovery([did(1, 'bench', 4)], [], [], now).quads.state).toBe('ready');
  });
  it('takes longer after going to failure, and after training again too soon', () => {
    const at0 = (s: Session[]) => recovery(s, [], [], now).chest.readyAt!;
    expect(at0([did(1, 'bench', 4, 0)])).toBeGreaterThan(at0([did(1, 'bench', 4, 2)]));
    expect(at0([did(20, 'bench', 6), did(1, 'bench', 4)])).toBeGreaterThan(at0([did(1, 'bench', 4)]));
  });
  it('believes you over the estimate, until you train again', () => {
    const s = [did(2, 'bench', 4)];
    expect(recovery(s, [], [{ muscle: 'chest', feel: 'fine', at: now - H }], now).chest.state).toBe('ready');
    expect(recovery([did(70, 'bench', 4)], [], [{ muscle: 'chest', feel: 'sore', at: now - H }], now).chest.state).toBe('tired');
    expect(recovery(s, [], [{ muscle: 'chest', feel: 'fine', at: now - 5 * H }], now).chest.state).toBe('tired');
    expect(recovery([], [], [{ muscle: 'chest', feel: 'sore', at: now - 40 * H }], now).chest.state).toBe('ready');
  });
  it('knows a hard run tires your legs, and a walk doesn’t', () => {
    const run = { day: T, start: now - 2 * H, what: 'run', mins: 60, effort: 3 as const };
    expect(recovery([], [run], [], now).quads.state).toBe('tired'); expect(recovery([], [{ ...run, what: 'walk' }], [], now).quads.state).toBe('ready');
    expect(recovery([], [{ ...run, what: 'Something I typed' }], [], now).quads.state).toBe('ready');
    const r = recovery([did(3, 'bench', 5)], [], [], now); expect(readiest(r)).not.toContain('chest'); expect(MUSCLES.every((m) => r[m.id])).toBe(true);
  });
});

describe('what you burn', () => {
  /** Someone burning `burn`, eating `eat`, weighed every `every` days with some noise. */
  const live = (burn: number, eat: number, days = 42, every = 2) => {
    const body: Body[] = [], eaten = new Map<string, number>();
    for (let i = 0; i <= days; i++) { const d = addDays(T, i - days); if (i % every === 0) body.push({ day: d, kg: Math.round((80 + ((eat - burn) * i) / 7700 + Math.sin(i * 2.3) * 0.5) * 10) / 10 }); if (i % 7 !== 3) eaten.set(d, eat + ((i * 131) % 300) - 150); }
    return needs(body, eaten, T);
  };
  it('lands close to the truth whether you’re losing, holding or gaining', () => {
    for (const [burn, eat] of [[2500, 2000], [2500, 2500], [2500, 2900], [1900, 1700], [3400, 3100]]) {
      const r = live(burn, eat); expect(r.state).toBe('ok');
      if (r.state === 'ok') { expect(Math.abs(r.kcal - burn), `${burn}/${eat} gave ${r.kcal}`).toBeLessThanOrEqual(150); expect(Math.abs(r.kcal - burn)).toBeLessThanOrEqual(r.give); expect(Math.sign(r.perWeek) === Math.sign(eat - burn) || Math.abs(r.perWeek) < 0.15).toBe(true); }
    }
  });
  it('waits for enough to go on, and says it’s rough early', () => {
    expect(live(2500, 2400, 10).state).toBe('waiting'); expect(needs([], new Map(), T).state).toBe('waiting');
    const r = live(2500, 2400, 16); if (r.state === 'ok') expect(r.rough).toBe(true); else expect(r.state).toBe('waiting');
    const a = live(2500, 2400, 20), b = live(2500, 2400, 42); if (a.state === 'ok' && b.state === 'ok') expect(a.give).toBeGreaterThan(b.give);
  });
  it('says when the numbers can’t be right, and ignores days that are barely logged', () => {
    expect(live(2500, 700).state === 'odd' || live(900, 800).state === 'odd').toBe(true);
    const eaten = new Map(Array.from({ length: 30 }, (_, i) => [addDays(T, -i - 1), i % 3 ? 2400 : 200] as const)); const body = Array.from({ length: 11 }, (_, i) => ({ day: addDays(T, -3 * i), kg: 80 }));
    const r = needs(body, eaten, T); expect(r.state === 'ok' && r.intake).toBe(2400);
  });
  it('keeps targets gentle, and won’t suggest a very low one', () => {
    expect(targetFor(2500, 'hold')).toBe(2500); expect(targetFor(2500, 'lose')).toBe(2150); expect(targetFor(4000, 'lose')).toBe(3500); expect(targetFor(2500, 'gain')).toBe(2750); expect(targetFor(4000, 'gain')).toBe(4300); expect(targetFor(1650, 'lose')).toBe(null);
  });
  it('adds up meals or uses the day’s total, whichever you use', () => {
    const Y = addDays(T, -1), foods = [{ day: T, name: 'a', kcal: 300, updatedAt: 5 }, { day: T, name: 'b', kcal: 400, protein: 20, updatedAt: 9 }];
    expect(dayFood([], foods).get(T)).toEqual({ from: 'foods', kcal: 700, protein: 20 });
    // A day logged one way is still there when the other way's switched on.
    const both = intake([{ day: Y, kcal: 2549, protein: 161 }], foods); expect([both.get(Y), both.get(T)]).toEqual([2549, 700]);
    // Both on one day: whichever was touched last.
    expect(intake([{ day: T, kcal: 2000, updatedAt: 6 }], foods).get(T)).toBe(700); expect(intake([{ day: T, kcal: 2000, updatedAt: 10 }], foods).get(T)).toBe(2000);
    expect(dayFood([{ day: T, protein: 90 }], []).get(T)).toEqual({ from: 'total', kcal: undefined, protein: 90 });
  });
  it('only uses food eaten between the first and last weigh-in', () => {
    const body = [30, 25, 20, 15].map((n) => ({ day: addDays(T, -n), kg: 80 })), eaten = new Map<string, number>();
    for (let i = 1; i <= 40; i++) eaten.set(addDays(T, -i), i > 15 && i <= 30 ? 2400 : 4000); // very different either side
    const r = needs(body, eaten, T); expect(r.state === 'ok' && [r.kcal, r.food]).toEqual([2400, 15]);
    // Ten days logged, none of them while there were weigh-ins to compare with.
    expect(needs(body, new Map(Array.from({ length: 12 }, (_, i) => [addDays(T, -i - 1), 2400] as const)), T)).toMatchObject({ state: 'waiting', food: 0 });
  });
});

describe('cardio', () => {
  const c = (day: string, mins: number, effort?: 1 | 2 | 3) => ({ day, start: at(day, '10:00').getTime(), what: 'run', mins, effort });
  it('counts hard minutes double and easy ones not at all', () => expect(activeMinutes([c('2026-12-21', 30), c('2026-12-22', 20, 3), c('2026-12-23', 60, 1), c('2026-12-20', 60)], '2026-12-21')).toBe(70));
  it('works out pace the way each sport says it', () => { expect(pace({ what: 'run', mins: 25, km: 5 })).toBe('5:00 per km'); expect(pace({ what: 'rower', mins: 8, km: 2 })).toBe('2:00 per 500 m'); expect(pace({ what: 'cycle', mins: 60, km: 24 })).toBe('24.0 km/h'); expect(pace({ what: 'run', mins: 25 })).toBe(null); });
  it('only puts a plate on the bar if you’ve asked it to, and only from 20 minutes', () => {
    const list = [c('2026-12-21', 30), c('2026-12-22', 10)];
    expect(sessionsIn('2026-12-21', withCardio([], list, profile()))).toHaveLength(0);
    const on = withCardio([], list, profile({ cardioCounts: true })); expect(sessionsIn('2026-12-21', on)).toHaveLength(1); expect(streak(on, 1, T).weeks).toBe(1);
  });
});

describe('the two new reminders', () => {
  const ctx = (x: Partial<NotifyContext> = {}): NotifyContext => ({ now: at(T, '12:00').getTime(), profile: profile(), settings: { ...applyPreset('all'), cap: 99 }, sessions: [], fuelDays: new Set(), bodyDays: new Set(), mindDays: new Set(), waterToday: 0, bests: {}, lastBackup: null, ...x });
  const of = (t: string, x: Partial<NotifyContext> = {}) => planNotifications(ctx(x)).filter((n) => n.type === t);
  it('says once when you’ve recovered, and holds it until morning if that’s overnight', () => {
    const r = of('ready', { ready: { at: at(T, '16:20').getTime(), names: ['chest', 'triceps'] } });
    expect(r).toHaveLength(1); expect(new Date(r[0].at).getHours()).toBe(16); expect(r[0].body).toBe('Your chest and triceps should be ready to go again.');
    const n = of('ready', { ready: { at: at(addDays(T, 1), '03:00').getTime(), names: ['quads'] } });
    expect(n).toHaveLength(1); expect(n[0].at).toBe(at(addDays(T, 1), '08:30').getTime());
    expect(of('ready')).toHaveLength(0);
  });
  it('drops the cardio nudge once you’ve done your 150 minutes', () => {
    expect(of('cardio', { active: 60 })[0].body).toContain('60 of 150'); expect(of('cardio', { active: 160 })).toHaveLength(0);
  });
});
