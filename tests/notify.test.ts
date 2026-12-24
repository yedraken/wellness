import { describe, expect, it } from 'vitest';
import { applyPreset, hold, idFor, planNotifications, presetOf, type NotifyContext } from '../src/core/notify';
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
    expect(on(planNotifications(ctx({ stretchDays: new Set([T]) })), 'stretch')).toHaveLength(0);
  });
  it('stops water at the target and just after a drink', () => {
    expect(on(planNotifications(ctx({ waterToday: 2000 })), 'water')).toHaveLength(0);
    const a = on(planNotifications(ctx()), 'water').length;
    expect(on(planNotifications(ctx({ now: at('08:40'), waterToday: 250, lastDrink: at('08:39') })), 'water').length).toBe(a - 1);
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
    const l = planNotifications(ctx({ now: at('00:01'), settings: { ...s, cap: 99 } }));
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
