import { describe, expect, it } from 'vitest';
import { burnByDay, cardioBurn, sessionBurn, weightOn } from '../src/core/burn';
import { buckets, byMeal, calorieStats, caloriesCsv, mealAt, periods, spanStart, topFoods } from '../src/core/calories';
import { addDays, fromKey } from '../src/core/dates';
import type { DayFood } from '../src/core/needs';
import type { Meal } from '../src/core/types';
import { session, T } from './fixtures';

const log = (days: [string, number, number?][]) => new Map<string, DayFood>(days.map(([d, kcal, protein]) => [d, { kcal, protein, from: 'total' }]));
const run = (n: number, f: (i: number) => number) => log(Array.from({ length: n }, (_, i) => [addDays(T, -1 - i), f(i)]));

describe('calorie trends', () => {
  it('leaves today and half-logged days out of every average', () => {
    const s = calorieStats(log([[T, 900], [addDays(T, -1), 2000, 100], [addDays(T, -2), 2400, 140], [addDays(T, -3), 200]]), addDays(T, -27), T)!;
    expect(s).toMatchObject({ days: 2, avg: 2200, protein: 120, of: 2 }); expect(s.low.kcal).toBe(2000);
    expect(calorieStats(log([[T, 900]]), addDays(T, -27), T)).toBeNull();
  });
  it('compares with the same stretch before, only when both have enough', () => {
    const from = addDays(T, -27);
    expect(calorieStats(run(54, (i) => (i < 27 ? 2300 : 2500)), from, T)!.before).toEqual({ avg: 2500, diff: -200 });
    expect(calorieStats(run(29, () => 2300), from, T)!.before).toBeNull();
  });
  it('sorts days against the target without losing any', () => {
    const t = calorieStats(run(20, (i) => [2000, 2199, 2201, 1799][i % 4]), addDays(T, -27), T, 2000)!.target!;
    expect(t).toEqual({ near: 10, over: 5, under: 5 });
  });
  it('knows weekends from weekdays', () => {
    const f = new Map([...run(27, () => 0)].map(([d]) => [d, { kcal: [0, 6].includes(fromKey(d).getDay()) ? 2800 : 2200, from: 'total' as const }]));
    const s = calorieStats(f, addDays(T, -27), T)!; expect([s.weekday, s.weekend]).toEqual([2200, 2800]); expect(s.byDay).toEqual([2200, 2200, 2200, 2200, 2200, 2800, 2800]);
  });
  it('covers every day once, by day, week and month, over a clock change and a leap year', () => {
    for (const today of [T, '2026-03-31', '2028-02-29', '2027-01-01']) for (const by of ['day', 'week', 'month'] as const) for (const span of ['4w', '3m', '6m', '1y'] as const) {
      const from = spanStart(span, today), p = periods(from, today, by);
      expect(p[0].from).toBe(from); expect(p.at(-1)!.from <= today && p.at(-1)!.to > today).toBe(true); p.slice(1).forEach((x, i) => expect(x.from).toBe(p[i].to));
    }
    expect(periods(spanStart('4w', T), T, 'day')).toHaveLength(28); expect(periods(spanStart('3m', T), T, 'week')).toHaveLength(13); expect(periods(spanStart('1y', T), T, 'month')).toHaveLength(12);
    expect(spanStart('all', T, '2024-05-17')).toBe('2024-05-01');
  });
  it('averages logged days, not the calendar, and leaves gaps as gaps', () => {
    const b = buckets(log([['2026-12-14', 2000], ['2026-12-16', 3000], [T, 400]]), '2026-12-07', T, 'week');
    expect(b.map((x) => [x.v, x.n, !!x.part])).toEqual([[null, 0, false], [2500, 2, false], [null, 0, true]]);
    expect(buckets(log([[T, 400]]), T, T, 'day')[0]).toMatchObject({ v: 400, part: true });
  });
  it('adds foods up whatever their capitals, and by meal over the days that had one', () => {
    const m: Meal[] = [{ day: T, name: 'Toast', kcal: 200, when: 'breakfast' }, { day: T, name: 'toast ', kcal: 300, when: 'breakfast' }, { day: addDays(T, -1), name: 'Curry', kcal: 450, when: 'dinner' }, { day: '2020-01-01', name: 'Old', kcal: 9000 }];
    expect(topFoods(m, addDays(T, -27))).toEqual([{ name: 'Toast', times: 2, kcal: 500, each: 250 }, { name: 'Curry', times: 1, kcal: 450, each: 450 }]);
    expect(byMeal(m, addDays(T, -27)).map((x) => [x.id, x.avg, x.days])).toEqual([['breakfast', 500, 1], ['dinner', 450, 1]]);
    expect([8, 13, 16, 19, 23].map(mealAt)).toEqual(['breakfast', 'lunch', 'snack', 'dinner', 'snack']);
  });
  it('exports a line for each day', () => { expect(caloriesCsv(log([[T, 2000, 90]]), new Map([[T, 123.4]]), new Map([[addDays(T, -1), 80]]), 2100).split('\r\n').slice(1)).toEqual([`${addDays(T, -1)},,,2100,,80`, `${T},2000,90,2100,123,`]); });
});
describe('what training uses', () => {
  const hour = (x = {}) => session(T, 'bench', [{ done: true, kg: 50, reps: 5 }], { start: 0, end: 3_600_000, ...x });
  it('counts only what’s above sitting still, and says nothing without a weight', () => {
    expect(sessionBurn(hour(), 80)).toBe(200); expect(sessionBurn(hour(), null)).toBeNull(); expect(sessionBurn(hour({ end: 90 * 3_600_000 }), 80)).toBe(600);
    expect(cardioBurn({ what: 'run', mins: 30, effort: 2 }, 80)).toBeCloseTo(332); expect(cardioBurn({ what: 'run', mins: 30, kcal: 290 }, 80)).toBe(290); expect(cardioBurn({ what: 'tyre flips', mins: 30 }, 80)).toBe(160);
  });
  it('uses what you weighed at the time, and adds a day’s training together', () => {
    const w = weightOn([{ day: '2026-06-01', kg: 90 }, { day: '2026-12-01', kg: 80 }]); expect(['2026-01-01', '2026-07-01', T].map(w)).toEqual([90, 90, 80]); expect(weightOn([])(T)).toBeNull();
    expect(burnByDay([hour(), hour({ status: 'active' })], [{ day: T, start: 0, what: 'walk', mins: 30, kcal: 100 }], [{ day: T, kg: 80 }]).get(T)).toBe(300);
  });
});
