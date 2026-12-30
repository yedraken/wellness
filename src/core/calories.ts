import { addDays, daysBetween, fromKey, weekStart } from './dates';
import type { DayFood } from './needs';
import type { Meal } from './types';

/** Under this a day's taken as only half logged, the same as when working out what you burn. */
export const HALF_LOGGED = 500;
export type Span = '4w' | '3m' | '6m' | '1y' | 'all';
export const SPANS: { id: Span; name: string; long: string; by: 'day' | 'week' | 'month' }[] = [
  { id: '4w', name: '4 weeks', long: 'four weeks', by: 'day' }, { id: '3m', name: '3 months', long: 'three months', by: 'week' }, { id: '6m', name: '6 months', long: 'six months', by: 'week' }, { id: '1y', name: 'Year', long: 'year', by: 'month' }, { id: 'all', name: 'All', long: '', by: 'month' },
];
export const MEALS = [{ id: 'breakfast', name: 'Breakfast' }, { id: 'lunch', name: 'Lunch' }, { id: 'dinner', name: 'Dinner' }, { id: 'snack', name: 'Snacks' }] as const;
export type MealTime = (typeof MEALS)[number]['id'];
/** Which meal it probably is, so there's nothing to choose most of the time. */
export const mealAt = (hour: number): MealTime => (hour >= 4 && hour < 11 ? 'breakfast' : hour >= 11 && hour < 15 ? 'lunch' : hour >= 17 && hour < 22 ? 'dinner' : 'snack');

const monthStart = (d: string) => `${d.slice(0, 7)}-01`;
const nextMonth = (d: string) => { const x = fromKey(monthStart(d)); return addDays(monthStart(d), new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()); };
const monthsBack = (d: string, n: number) => { let m = monthStart(d); for (let i = 0; i < n; i++) m = monthStart(addDays(m, -1)); return m; };

/** Where a span starts. Weeks and months are whole ones, so the first bar is never a stub. */
export function spanStart(span: Span, today: string, first?: string): string {
  if (span === '4w') return addDays(today, -27);
  if (span === '3m') return addDays(weekStart(today), -7 * 12);
  if (span === '6m') return addDays(weekStart(today), -7 * 25);
  const year = monthsBack(today, 11);
  return span === '1y' ? year : first && first < year ? monthStart(first) : year;
}
export interface Bucket { from: string; /** Not included. */ to: string; /** The average day in it. Null with nothing to go on. */ v: number | null; /** Days that went into the average. */ n: number; /** Still going, or only partly logged. */ part?: boolean }
export function periods(from: string, today: string, by: 'day' | 'week' | 'month'): { from: string; to: string }[] {
  const out: { from: string; to: string }[] = [];
  for (let d = from; d <= today;) { const to = by === 'day' ? addDays(d, 1) : by === 'week' ? addDays(d, 7) : nextMonth(d); out.push({ from: d, to }); d = to; }
  return out;
}
/** Average calories for each day, week or month. Today's never finished, so it only shows when it's a bar of its own. */
export function buckets(food: Map<string, DayFood>, from: string, today: string, by: 'day' | 'week' | 'month'): Bucket[] {
  return periods(from, today, by).map(({ from: a, to: b }) => {
    if (by === 'day') { const k = food.get(a)?.kcal; return { from: a, to: b, v: k || null, n: k ? 1 : 0, ...(k && (a === today || k < HALF_LOGGED) ? { part: true } : {}) }; }
    const l = whole(food, a, b, today).map((x) => x.kcal);
    return { from: a, to: b, v: l.length ? Math.round(mean(l)) : null, n: l.length, ...(b > today ? { part: true } : {}) };
  });
}
/** Totals, for training. */
export const totals = (m: Map<string, number>, from: string, today: string, by: 'day' | 'week' | 'month'): Bucket[] =>
  periods(from, today, by).map(({ from: a, to: b }) => { const l = [...m].filter(([d]) => d >= a && d < b); return { from: a, to: b, v: l.length ? l.reduce((s, [, v]) => s + v, 0) : null, n: l.length, ...(by !== 'day' && b > today ? { part: true } : {}) }; });

const mean = (l: number[]) => l.reduce((a, v) => a + v, 0) / l.length;
interface Whole { day: string; kcal: number; protein?: number }
/** Finished days with a believable total, from `a` up to but not including `b`. */
const whole = (food: Map<string, DayFood>, a: string, b: string, today: string): Whole[] =>
  [...food].flatMap(([day, f]) => (day >= a && day < b && day < today && (f.kcal ?? 0) >= HALF_LOGGED ? [{ day, kcal: f.kcal!, protein: f.protein }] : []));

export interface CalorieStats {
  /** Whole days logged, out of how many there could have been. */
  days: number; of: number; avg: number; protein: number | null;
  high: Whole; low: Whole;
  /** Days within 10% of your target, over it and under it. */
  target: { near: number; over: number; under: number } | null;
  /** Compared with the same stretch before it, when both have enough days. */
  before: { avg: number; diff: number } | null;
  weekday: number | null; weekend: number | null;
  /** Average for each day of the week, Monday first. */
  byDay: (number | null)[];
}
const ENOUGH = 5;
/** Everything there is to say about a stretch of days. Null until there's a whole day logged. */
export function calorieStats(food: Map<string, DayFood>, from: string, today: string, target?: number): CalorieStats | null {
  const l = whole(food, from, today, today);
  if (!l.length) return null;
  const first = l.reduce((a, x) => (x.day < a ? x.day : a), l[0].day), k = l.map((x) => x.kcal), p = l.flatMap((x) => (x.protein === undefined ? [] : [x.protein])), avg = Math.round(mean(k));
  const len = daysBetween(from, today), old = whole(food, addDays(from, -len), from, today).map((x) => x.kcal);
  const dow = (x: Whole) => (fromKey(x.day).getDay() + 6) % 7, some = (f: (d: number) => boolean, min = 1) => { const m = l.filter((x) => f(dow(x))).map((x) => x.kcal); return m.length >= min ? Math.round(mean(m)) : null; };
  const near = target ? l.filter((x) => Math.abs(x.kcal - target) <= target * 0.1).length : 0, over = target ? l.filter((x) => x.kcal > target * 1.1).length : 0;
  return {
    // Counting from when you started, so the weeks before you had the app aren't held against you.
    days: l.length, of: daysBetween(old.length ? from : first, today), avg, protein: p.length ? Math.round(mean(p)) : null,
    high: l.reduce((a, x) => (x.kcal > a.kcal ? x : a)), low: l.reduce((a, x) => (x.kcal < a.kcal ? x : a)),
    target: target ? { near, over, under: l.length - near - over } : null,
    before: old.length >= ENOUGH && l.length >= ENOUGH ? { avg: Math.round(mean(old)), diff: avg - Math.round(mean(old)) } : null,
    weekday: some((d) => d < 5, 3), weekend: some((d) => d > 4, 2), byDay: [0, 1, 2, 3, 4, 5, 6].map((d) => some((x) => x === d)),
  };
}

export interface FoodShare { name: string; times: number; kcal: number; each: number }
/** The foods that add up to the most, whatever size each one was. */
export function topFoods(meals: Meal[], from: string, n = 8): FoodShare[] {
  const m = new Map<string, FoodShare>();
  for (const x of [...meals].filter((x) => x.day >= from && x.kcal > 0)) { const k = x.name.trim().toLowerCase(), was = m.get(k); m.set(k, { name: was?.name ?? x.name.trim(), times: (was?.times ?? 0) + 1, kcal: (was?.kcal ?? 0) + x.kcal, each: 0 }); }
  return [...m.values()].map((x) => ({ ...x, each: Math.round(x.kcal / x.times) })).sort((a, b) => b.kcal - a.kcal).slice(0, n);
}
/** The average breakfast, lunch and so on, over the days you logged one. */
export const byMeal = (meals: Meal[], from: string): { id: MealTime; name: string; avg: number; days: number }[] =>
  MEALS.flatMap(({ id, name }) => { const l = meals.filter((x) => x.day >= from && x.when === id), days = new Set(l.map((x) => x.day)).size; return days ? [{ id, name, avg: Math.round(l.reduce((a, x) => a + x.kcal, 0) / days), days }] : []; });

/** One line a day, for a spreadsheet. */
export function caloriesCsv(food: Map<string, DayFood>, burn: Map<string, number>, weight: Map<string, number>, target?: number): string {
  const days = [...new Set([...food.keys(), ...burn.keys(), ...weight.keys()])].sort();
  return ['Day,Calories eaten,Protein (g),Target,Training calories (estimate),Weight (kg)', ...days.map((d) => [d, food.get(d)?.kcal ?? '', food.get(d)?.protein ?? '', target ?? '', burn.has(d) ? Math.round(burn.get(d)!) : '', weight.get(d) ?? ''].join(','))].join('\r\n');
}
