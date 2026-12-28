import { describe, expect, it } from 'vitest';
import { ACTIONS, applyMind, applyPreset, catchUp, hold, holdDuring, idFor, MIND_LEVELS, mindLevelOf, MINDS, muteBudget, oldDefault, planNotifications, presetOf, seasonRule, SEASONS, TYPE_INFO, type MindContext, type NotifyContext, type NotifySettings } from '../src/core/notify';
import { breakMiddles, focusRounds, POMODOROS } from '../src/core/pomodoro';
import { addDays, dayKey } from '../src/core/dates';
import { profile, session, T } from './fixtures';

const at = (t: string, d = T) => new Date(`${d}T${t}:00`).getTime();
const ctx = (x: Partial<NotifyContext> = {}): NotifyContext => ({
  now: at('08:00'), profile: profile(), settings: applyPreset('all'), sessions: [], fuelDays: new Set(), bodyDays: new Set(), mindDays: new Set(), waterToday: 0, bests: {}, lastBackup: null, ...x,
});
const on = (l: ReturnType<typeof planNotifications>, type: string, d = T) => l.filter((n) => n.type === type && dayKey(n.at) === d);
const ok = [{ done: true, kg: 60, reps: 8 }];

describe('reminders', () => { // T is a Wednesday, a training day
  it('reminds you on training days with the right workout', () => {
    const l = planNotifications(ctx({ sessions: [session('2026-12-21', 'squat', ok)] }));
    expect(on(l, 'workout')[0].title).toBe('Full body B today');
    expect(on(l, 'workout', '2026-12-25')[0].title).toBe('Full body C today');
    expect(on(l, 'workout', '2026-12-24')).toHaveLength(0);
    expect(on(l, 'prep', '2026-12-24')[0].title).toContain('Full body C');
  });
  it('goes quiet once you’ve trained', () => {
    const l = planNotifications(ctx({ sessions: [session(T, 'squat', ok)] }));
    expect(on(l, 'workout')).toHaveLength(0);
    expect(on(l, 'nudge')).toHaveLength(0);
  });
  it('names your most neglected tight spots, and leaves you alone once you’ve stretched', () => {
    const n = on(planNotifications(ctx({ tight: ['your calves', 'the front of your hips', 'your chest'] })), 'stretch')[0];
    expect(n.body).toBe('Least time this week: your calves and the front of your hips.'); expect(n.route).toBe('/flow/mine');
    expect(on(planNotifications(ctx()), 'stretch')[0].route).toBe('/flow/bed');
    expect(on(planNotifications(ctx({ tight: ['your calves'], goal: { name: 'Touch your toes', n: 5, of: 18 } })), 'stretch')[0]).toMatchObject({ title: 'Touch your toes', body: 'Session 5 of 18. The quick one’s about five minutes.', route: '/flow/goal' });
    expect(on(planNotifications(ctx({ stretchDays: new Set([T]) })), 'stretch')).toHaveLength(0);
  });
  it('stops water at the target and just after a drink', () => {
    const f = applyPreset('few'), settings = { ...f, cap: 99, budgets: {}, types: { ...f.types, water: { ...f.types.water, on: true } } };
    expect(on(planNotifications(ctx({ settings, waterToday: 2000 })), 'water')).toHaveLength(0);
    const a = on(planNotifications(ctx({ settings })), 'water').length;
    expect(on(planNotifications(ctx({ settings, now: at('08:40'), waterToday: 250, lastDrink: at('08:39') })), 'water').length).toBe(a - 1);
  });
  it('skips food, breathing and weigh-ins already done', () => {
    const l = planNotifications(ctx({ fuelDays: new Set([T]), mindDays: new Set([T]), bodyDays: new Set(['2026-12-28']) }));
    expect([...on(l, 'food'), ...on(l, 'breathe'), ...on(l, 'weigh', '2026-12-28')]).toHaveLength(0);
  });
  it('never sends one in the past and never repeats an id', () => {
    const l = planNotifications(ctx({ now: at('15:00') }));
    expect(l.every((n) => n.at > at('15:00'))).toBe(true);
    expect(new Set(l.map((n) => n.id)).size).toBe(l.length);
  });
  it('holds automatic ones in quiet hours but keeps times you chose', () => {
    const s = applyPreset('all');
    s.types.water = { on: true, from: '05:00', to: '23:30', every: 60 };
    const l = planNotifications(ctx({ now: at('00:01'), settings: { ...s, cap: 99, budgets: {} } }));
    expect(on(l, 'water').every((n) => { const h = new Date(n.at).getHours(); return h >= 7 && h < 22; })).toBe(true);
    expect(on(l, 'winddown')).toHaveLength(1);
  });
  it('sticks to the daily cap, however often it re-plans, and drops the least useful first', () => {
    const s = { ...applyPreset('all'), cap: 4 };
    const full = on(planNotifications(ctx({ now: at('00:01'), settings: s })), 'workout').length;
    expect(full).toBe(1);
    const day = (now: string) => planNotifications(ctx({ now: at(now), settings: s })).filter((n) => dayKey(n.at) === T);
    expect(day('00:01')).toHaveLength(4);
    expect(day('00:01').some((n) => n.type === 'move')).toBe(false);
    expect(day('18:00').length).toBeLessThan(4);
  });
  it('warns at the weekend only while the week can be saved', () => {
    const sat = '2026-12-26';
    const two = [session('2026-12-21', 'squat', ok), session(T, 'squat', ok)];
    expect(on(planNotifications(ctx({ now: at('08:00', sat), sessions: two })), 'week', sat)[0].title).toBe('One more hits your week');
    expect(on(planNotifications(ctx({ now: at('08:00', sat), sessions: [] })), 'week', sat)).toHaveLength(0);
  });
  it('celebrates bests the next morning', () => expect(on(planNotifications(ctx({ bests: { '2026-12-22': ['Bench press: 65 kg'] } })), 'records')[0].body).toContain('65 kg'));
  it('checks in after time away, three times at most', () => {
    const l = planNotifications(ctx({ sessions: [session(T, 'squat', ok)] })).filter((n) => n.type === 'comeback');
    expect(l.map((n) => dayKey(n.at))).toEqual([5, 10, 20].map((n) => addDays(T, n)));
  });
  it('follows up a workout left open', () => {
    const l = planNotifications(ctx({ sessions: [session(T, 'squat', ok, { status: 'active', lastTouch: at('07:55') })] }));
    expect(l.find((n) => n.type === 'unfinished')!.at).toBe(at('08:40'));
  });
  it('rings your own reminders outside the cap', () => {
    const s = { ...applyPreset('few'), cap: 0, custom: [{ id: 'c', title: 'Creatine', time: '23:30', days: [0, 1, 2, 3, 4, 5, 6], on: true }] };
    expect(planNotifications(ctx({ settings: s })).filter((n) => n.type === 'custom')).toHaveLength(7);
  });
  it('suggests studying on study days, unless you already have', () => {
    expect(on(planNotifications(ctx()), 'study')).toHaveLength(1);
    expect(on(planNotifications(ctx({ studyDays: new Set([T]) })), 'study')).toHaveLength(0);
    expect(on(planNotifications(ctx({ settings: applyPreset('plenty') })), 'study')).toHaveLength(0);
  });
  it('holds everything but your own reminders while you study', () => {
    const s = { ...applyPreset('all'), custom: [{ id: 'c', title: 'Tablets', time: '09:15', days: [3], on: true }] };
    const l = hold(planNotifications(ctx({ settings: s })), at('12:00')).filter((n) => n.at < at('12:00'));
    expect(l.map((n) => n.title)).toEqual(['Tablets']);
  });
  it('presets keep your times', () => {
    const s = applyPreset('plenty'); s.types.workout.time = '06:15';
    const b = applyPreset('all', s);
    expect(b.types.workout.time).toBe('06:15');
    expect(presetOf(b)).toBe('all');
  });
  it('makes ids Android accepts', () => ['a', 'water:2026-12-23:4', ''].forEach((k) => { const i = idFor(k); expect(Number.isInteger(i) && i >= 1000 && i < 2 ** 31).toBe(true); }));
});

describe('reward reminders', () => {
  const rw = { days: 6, spares: 1, today: false, opened: [] as string[], left: 3, done: 0 };
  const plan = (x: Partial<typeof rw> = {}, now = at('08:00')) => planNotifications(ctx({ now, settings: { ...applyPreset('all'), cap: 99 }, rewards: { ...rw, ...x } }));
  it('says when each bag turns up, all by day, and drops the ones you’ve opened', () => {
    expect(on(plan(), 'bag').map((n) => new Date(n.at).getHours())).toEqual([8, 12, 15, 18]);
    expect(on(plan({ opened: ['morning', 'midday'] }), 'bag')).toHaveLength(2);
    expect(on(plan(), 'bag')[0].route).toBe('/rewards?open=1');
    const s = { ...applyPreset('all'), cap: 99, quiet: { on: true, from: '18:00', to: '09:00' } };
    expect(on(planNotifications(ctx({ settings: s, rewards: rw })), 'bag')).toHaveLength(2);
  });
  it('offers to keep a run going only while it’s true, and never guilt-trips', () => {
    expect(on(plan(), 'streak')[0].title).toBe('Day 7 is waiting'); expect(on(plan(), 'streak')[0].body).toMatch(/spare covers you/);
    const l = plan({ today: true, days: 7 }); expect(on(l, 'streak')).toHaveLength(0); expect(on(l, 'streak', addDays(T, 1))[0].title).toBe('Day 8 is waiting');
    expect(l.filter((n) => n.type === 'streak')).toHaveLength(1); expect(plan({ days: 0 }).filter((n) => n.type === 'streak')).toHaveLength(0);
    for (const n of plan()) expect(`${n.title} ${n.body}`).not.toMatch(/lose|losing|last chance|don’t break/i);
  });
  it('nudges you to finish challenges only once you’ve started them', () => {
    expect(on(plan(), 'challenge')).toHaveLength(0); expect(on(plan({ done: 2, left: 1 }), 'challenge')[0].title).toBe('One challenge to go'); expect(on(plan({ done: 3, left: 0 }), 'challenge')).toHaveLength(0);
  });
  it('sends none of them with rewards off', () => { expect(planNotifications(ctx({ rewards: null })).filter((n) => ['bag', 'streak', 'challenge'].includes(n.type))).toEqual([]); });
  it('switches them on for people who already had reminders, to match what they’d picked', () => {
    const old = (p: 'few' | 'plenty' | 'all', cap: number) => { const s = applyPreset(p), types = { ...s.types } as Record<string, unknown>; ['bag', 'streak', 'challenge'].forEach((k) => delete types[k]); return { ...s, cap, types } as never as typeof s; };
    expect(presetOf(catchUp(old('plenty', 9)))).toBe('plenty'); expect(catchUp(old('plenty', 9)).cap).toBe(13); expect(catchUp(old('plenty', 5)).cap).toBe(5);
    expect(catchUp(old('few', 3)).types.bag.on).toBe(false); expect(presetOf(catchUp(old('all', 16)))).toBe('all');
    const mix = old('plenty', 9); mix.types.water = { ...mix.types.water, on: false }; expect(catchUp(mix).types.bag.on).toBe(true); expect(catchUp(mix).types.water.on).toBe(false);
  });
});

describe('mind reminders', () => {
  const none: MindContext = { moodDays: new Set(), sleepDays: new Set(), eveningDays: new Set(), intentionDays: new Set(), dumpDays: new Set(), slots: [], due: [], carry: null, window: null, milestone: null, trainedAt: null, lastDay: null, breaks: [], programme: null, nightMix: null, chains: [] };
  const open: NotifySettings = { ...applyPreset('all'), cap: 99, budgets: {} };
  const of = (type: string, mind: Partial<MindContext> = {}, x: Partial<NotifyContext> = {}, d = T) => on(planNotifications(ctx({ settings: open, mind: { ...none, ...mind }, ...x })), type, d);
  const hm = (n: { at: number }) => new Date(n.at).toTimeString().slice(0, 5);
  it('has 42 kinds, each with a part of the app, somewhere in the order, and something to do', () => {
    expect(TYPE_INFO).toHaveLength(42); expect(new Set(TYPE_INFO.map((t) => t.id)).size).toBe(42); expect(MINDS).toHaveLength(21);
    for (const t of TYPE_INFO) expect(ACTIONS[t.id], t.id).toBeDefined();
    for (const id of ['breathe', 'meditate', 'study', 'revision'] as const) expect(ACTIONS[id]).toEqual(['go', 'later', 'tonight', 'skip']);
  });
  it('starts quiet: three a day, with none of them about Mind', () => {
    const s = applyPreset('few'); expect(s.cap).toBe(3); expect(MINDS.some((t) => s.types[t].on)).toBe(false);
    for (let i = 0; i < 7; i++) expect(planNotifications(ctx({ settings: s, mind: { ...none, due: [T], carry: { task: 'x' } } })).filter((n) => dayKey(n.at) === addDays(T, i)).length).toBeLessThanOrEqual(3);
  });
  it('breathing and meditating don’t cancel each other, and several a day tick off one at a time', () => {
    expect(of('breathe', {}, { mindDays: new Set([T]), breaths: 0, meditations: 1 })).toHaveLength(1); expect(of('meditate', {}, { mindDays: new Set([T]), breaths: 0, meditations: 1 })).toHaveLength(0);
    const s = { ...open, types: { ...open.types, breathe: { on: true, time: '13:00', times: ['09:00', '18:00'] } } };
    expect(of('breathe', {}, { settings: s }).map(hm)).toEqual(['09:00', '13:00', '18:00']); expect(of('breathe', {}, { settings: s, breaths: 1 }).map(hm)).toEqual(['13:00', '18:00']); expect(of('breathe', {}, { settings: s, breaths: 3 })).toHaveLength(0);
    expect(of('breathe', {}, { settings: s, breaths: 3 }, addDays(T, 1))).toHaveLength(3);
  });
  it('follows your bedtime and wake-up time, across midnight too, until you pick a time', () => {
    const p = profile({ sleep: { bed: '00:20', wake: '08:00', bedWeekend: '01:30', wakeWeekend: '10:00' } });
    expect(hm(of('sleeplog', {}, { profile: p, now: at('00:30') })[0])).toBe('08:10'); const b = of('bedtime', {}, { profile: p }, T); expect(b.map(hm)).toEqual(['23:50']); // for the night that ends T + 1
    expect(of('nightmix', {}, { profile: p }, addDays(T, 1)).map(hm)[0]).toBe('00:15'); // the small hours belong to the evening before
    expect(of('winddown', {}, { profile: p })).toHaveLength(0); expect(of('bedtime')).toHaveLength(0); expect(of('winddown')).toHaveLength(1);
    const mine = { ...open, types: { ...open.types, checkin: { on: true, time: '11:11', auto: false } } }; expect(hm(of('checkin', {}, { profile: p, settings: mine })[0])).toBe('11:11');
    expect(hm(of('sleeplog', {}, { profile: p }, '2026-12-26')[0])).toBe('10:10');
  });
  it('knows your timetable, what’s due, and what you left', () => {
    const slots = [{ day: T, time: '16:00', mins: 25, subject: 'Biology', topic: 'Osmosis' }, { day: T, time: '16:30', mins: 25, subject: 'Maths' }];
    expect(of('studyprep', { slots }).map((n) => [hm(n), n.title])).toEqual([['15:50', 'Biology in 10 minutes'], ['16:20', 'Maths in 10 minutes']]); expect(of('study', { slots })).toHaveLength(0); expect(of('study')).toHaveLength(1);
    expect(of('revision', { due: [T, addDays(T, 2)] })[0].title).toBe('A topic’s ready for another look'); expect(of('revision', { due: [T, addDays(T, 2)] }, {}, addDays(T, 2))[0].title).toBe('2 topics are ready for another look'); expect(of('revision')).toHaveLength(0);
    expect(of('carry', { carry: { task: 'Past paper 3' } })[0].body).toContain('Past paper 3'); expect(of('carry', { carry: { task: 'x' } }, {}, addDays(T, 3))).toHaveLength(0);
    expect(hm(of('window', { window: { from: 10, to: 12 } })[0])).toBe('10:00'); const smart = { ...open, types: { ...open.types, study: { ...open.types.study, smart: true } } }; expect(hm(of('study', { window: { from: 10, to: 12 } }, { settings: smart })[0])).toBe('10:00'); expect(of('window', { window: { from: 10, to: 12 } }, { settings: smart })).toHaveLength(0);
    expect(of('milestone', { milestone: { hours: 5, day: T } })[0].title).toBe('5 hours this week'); expect(hm(of('calm', { trainedAt: at('18:00') })[0])).toBe('18:15');
    expect([4, 10].map((n) => of('mindback', { lastDay: addDays(T, 1 - n) }, {}, addDays(T, 1)).length)).toEqual([1, 1]); expect(of('mindback', { lastDay: addDays(T, -6) })).toHaveLength(0);
  });
  it('gives nothing away unless you ask it to', () => {
    const l = planNotifications(ctx({ settings: open, waterToday: 750, bests: { '2026-12-22': ['Bench press: 65 kg'] }, mind: { ...none, slots: [{ day: T, time: '16:00', mins: 25, subject: 'Biology', topic: 'Osmosis' }], carry: { task: 'Letter to the clinic' }, due: [T], milestone: { hours: 5, day: T } } }));
    const plain = l.map((n) => `${(n.plain ?? n).title} ${(n.plain ?? n).body}`).join('|'); expect(plain).not.toMatch(/Biology|Osmosis|clinic|65 kg|0\.75|5 hours/); expect(l.map((n) => `${n.title} ${n.body}`).join('|')).toMatch(/Biology[^]*/);
  });
  it('keeps each part to its own allowance, and everything to the daily limit, counting what’s already gone off', () => {
    const s = { ...applyPreset('all'), budgets: { training: 2, food: 3, mind: 4, rewards: 1 }, cap: 99 }, bud = new Map(TYPE_INFO.map((t) => [t.id as string, t.budget]));
    const full: Partial<NotifyContext> = { settings: s, rewards: { days: 3, spares: 1, today: false, opened: [], left: 3, done: 0 }, mind: { ...none, due: [T], window: { from: 10, to: 12 } } };
    const n: Record<string, number> = {}; planNotifications(ctx({ ...full, now: at('00:01') })).filter((x) => dayKey(x.at) === T).forEach((x) => { const b = bud.get(x.type)!; n[b] = (n[b] ?? 0) + 1; }); expect(n.mind).toBe(4); expect(n.food).toBe(3); expect(n.rewards).toBe(1); expect(n.training).toBeLessThanOrEqual(2);
    // Coming back, and a workout left open, used to be sent on top of the limit.
    const zero = { ...applyPreset('all'), cap: 0 }, l = planNotifications(ctx({ settings: zero, sessions: [session(addDays(T, -5), 'squat', ok), session(T, 'squat', ok, { status: 'active', lastTouch: at('07:55') })] })); expect(l).toEqual([]);
    const sent = [1, 2, 3].map((i) => ({ key: `water:${T}:${i}`, at: at('07:00') + i, type: 'water' as const })); expect(planNotifications(ctx({ settings: { ...applyPreset('all'), cap: 3 }, sent })).filter((x) => dayKey(x.at) === T)).toEqual([]);
    expect(planNotifications(ctx({ settings: { ...applyPreset('all'), cap: 5 }, sent })).filter((x) => dayKey(x.at) === T)).toHaveLength(2);
  });
  it('has a dial of its own that the three presets don’t mind', () => {
    const s = applyPreset('few'); for (const l of MIND_LEVELS) { const m = applyMind(l.id, s); expect(mindLevelOf(m)).toBe(l.id); expect(presetOf(m)).toBe('few'); expect(m.cap).toBeGreaterThanOrEqual(l.budget); }
    expect(applyMind('frequent', s).budgets!.mind).toBe(6); expect(applyMind('off', s).cap).toBe(3);
  });
  it('doesn’t switch 18 new things on for people who were already here', () => {
    const old = (p: 'few' | 'plenty' | 'all') => { const s = applyPreset(p), types = Object.fromEntries(Object.entries(s.types).filter(([k]) => !MINDS.includes(k as never) || ['study', 'breathe', 'winddown'].includes(k))); return { types, quiet: s.quiet, cap: s.cap, custom: [] } as never as NotifySettings; };
    expect(MINDS.filter((t) => catchUp(old('plenty')).types[t].on).sort()).toEqual(['bedtime', 'breathe', 'revision', 'studyprep']); expect(MINDS.some((t) => catchUp(old('few')).types[t].on)).toBe(false); expect(presetOf(catchUp(old('plenty')))).toBe('plenty');
  });
  it('changes with the season, and changes back', () => {
    const s: NotifySettings = { ...open, season: { id: 'holiday', until: addDays(T, 2) }, custom: [{ id: 'c', title: 'Tablets', time: '09:15', days: [0, 1, 2, 3, 4, 5, 6], on: true }] }, l = planNotifications(ctx({ settings: s, mind: none }));
    expect(new Set(l.filter((n) => dayKey(n.at) <= addDays(T, 2)).map((n) => n.type))).toEqual(new Set(['custom'])); expect(l.filter((n) => dayKey(n.at) === addDays(T, 3)).length).toBeGreaterThan(5);
    const few: NotifySettings = { ...applyPreset('few'), season: { id: 'exam' } }; expect(on(planNotifications(ctx({ settings: few, mind: { ...none, due: [T] } })), 'revision')).toHaveLength(1);
    const wk: NotifySettings = { ...open, weekend: true }, sat = '2026-12-26'; expect(of('intention', {}, { settings: wk }, sat)).toHaveLength(0); expect(of('intention', {}, { settings: wk })).toHaveLength(1); expect(planNotifications(ctx({ settings: wk, mind: none })).filter((n) => dayKey(n.at) === sat).every((n) => new Date(n.at).getHours() >= 9)).toBe(true);
    const r = muteBudget(SEASONS.exam, 'food', true); expect(on(planNotifications(ctx({ settings: { ...open, season: { id: 'exam' }, seasons: { exam: r } } })), 'water')).toHaveLength(0); expect(seasonRule(open, 'exam')).toBe(SEASONS.exam); expect(muteBudget(r, 'food', false).mute).not.toContain('water');
  });
  it('leaves every focus round alone, not just the one you’re in, and lets breaks through', () => {
    const run = { phase: 'focus' as const, since: at('09:00'), ends: at('09:25'), started: at('09:00'), round: 1, rounds: { ...POMODOROS[0].r, auto: true } }, r = focusRounds(run);
    expect(r.map(([a, b]) => [hm({ at: a }), hm({ at: b })])).toEqual([['09:00', '09:25'], ['09:30', '09:55'], ['10:00', '10:25'], ['10:30', '10:55']]);
    const n = (t: string) => ({ id: 1, key: t, type: 'water' as const, at: at(t), title: '', body: '', route: '/' }); expect(holdDuring(['09:10', '09:28', '09:40', '10:12', '10:50', '11:00'].map(n), r).map((x) => x.key)).toEqual(['09:28', '11:00']);
    expect(breakMiddles(run).map((t) => hm({ at: t }))).toEqual(['09:27', '09:57', '10:27', '11:02']); expect(focusRounds({ ...run, since: null })).toEqual([]);
  });
  it('rings for a routine with its own time, outside the limits', () => expect(planNotifications(ctx({ settings: { ...applyPreset('few'), cap: 0 }, mind: { ...none, chains: [{ id: 'q', name: 'Revision', time: '16:00', days: [3], mins: 60 }] } })).map((n) => [n.type, n.route, n.body])).toEqual([['custom', '/routine/q', 'Your routine, 60 minutes']]));
});

it('someone from before, who never touched reminders, stays on what they had', () => {
  const n = oldDefault(); expect(presetOf(n)).toBe('plenty'); expect(n.types.water.on).toBe(true);
  // Of all the new ones for Mind, only those that answer something you've set up.
  expect(MINDS.filter((x) => n.types[x].on && !['study', 'breathe', 'winddown'].includes(x)).sort()).toEqual(['bedtime', 'revision', 'studyprep']);
});
