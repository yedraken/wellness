import { addDays, daysBetween } from './dates';
import type { Body, Fuel, Goal, Meal } from './types';

/** Energy in a kilo of body weight change. A long-used average: real changes include water and muscle, hence the wide range. */
const KCAL_PER_KG = 7700;
const WINDOW = 42;
export const MIN_DAYS = 14, MIN_FOOD = 10, MIN_WEIGH = 4;

export type Needs =
  | { state: 'waiting'; food: number; weigh: number; days: number }
  /** The sums came out somewhere a body can't be, so something's missing from the log. */
  | { state: 'odd'; kcal: number }
  | { state: 'ok'; kcal: number; give: number; intake: number; perWeek: number; days: number; food: number; weigh: number; rough: boolean };

export interface DayFood { kcal?: number; protein?: number; /** Where the figure came from: a total you typed in, or the foods added up. */ from: 'total' | 'foods' }
type Dated<T> = T & { updatedAt?: number };
/**
 * What you ate each day. There's one answer for a day, whichever way of logging is switched on: a total you typed in,
 * or the foods added up. If a day has both, the one you touched last is the one you meant.
 */
export function dayFood(fuel: Dated<Fuel>[], meals: Dated<Meal>[]): Map<string, DayFood> {
  const out = new Map<string, DayFood & { at: number }>();
  for (const m of meals) {
    const d = out.get(m.day) ?? { kcal: 0, protein: undefined, from: 'foods' as const, at: 0 };
    out.set(m.day, { from: 'foods', kcal: d.kcal! + m.kcal, protein: m.protein === undefined ? d.protein : (d.protein ?? 0) + m.protein, at: Math.max(d.at, m.updatedAt ?? 0) });
  }
  for (const f of fuel) {
    if (f.kcal === undefined && f.protein === undefined) continue;
    const d = out.get(f.day);
    if (!d || (f.updatedAt ?? 0) >= d.at) out.set(f.day, { from: 'total', kcal: f.kcal, protein: f.protein, at: f.updatedAt ?? 0 });
  }
  return new Map([...out].map(([k, { at: _at, ...v }]) => [k, v]));
}
/** Calories by day, for working out what you burn. */
export const intake = (fuel: Dated<Fuel>[], meals: Dated<Meal>[]): Map<string, number> => new Map([...dayFood(fuel, meals)].flatMap(([d, v]) => (v.kcal ? [[d, v.kcal] as const] : [])));

/**
 * What you burn = what you ate, minus what went into (or came out of) your body. The weight side is a
 * straight line through your weigh-ins, so one salty dinner doesn't move it. Food only counts from the first weigh-in up to the
 * day before the last one: anything eaten outside that can't have shown up on the scales.
 */
export function needs(body: Body[], eaten: Map<string, number>, today: string): Needs {
  const from = addDays(today, -WINDOW);
  const w = body.filter((b) => b.kg && b.day >= from && b.day <= today).sort((a, b) => (a.day < b.day ? -1 : 1));
  const start = w[0]?.day ?? today, end = w[w.length - 1]?.day ?? today;
  const food = [...eaten].filter(([d, k]) => k >= 500 && d >= start && d < end).map(([, k]) => k);
  const span = daysBetween(start, end);
  if (span < MIN_DAYS || w.length < MIN_WEIGH || food.length < MIN_FOOD) return { state: 'waiting', food: food.length, weigh: w.length, days: span };

  const x = w.map((b) => daysBetween(start, b.day)), y = w.map((b) => b.kg!), n = x.length;
  const mx = x.reduce((a, v) => a + v, 0) / n, my = y.reduce((a, v) => a + v, 0) / n;
  const sxx = x.reduce((a, v) => a + (v - mx) ** 2, 0);
  const slope = x.reduce((a, v, i) => a + (v - mx) * (y[i] - my), 0) / sxx;
  const left = Math.max(0.35, Math.sqrt(x.reduce((a, v, i) => a + (y[i] - my - slope * (v - mx)) ** 2, 0) / Math.max(1, n - 2)));
  const avg = food.reduce((a, v) => a + v, 0) / food.length;
  const sd = Math.sqrt(food.reduce((a, v) => a + (v - avg) ** 2, 0) / (food.length - 1));
  const kcal = avg - slope * KCAL_PER_KG;
  const give = 2 * Math.hypot((left / Math.sqrt(sxx)) * KCAL_PER_KG, sd / Math.sqrt(food.length));
  const r = (v: number, to: number) => Math.round(v / to) * to;
  if (kcal < 1200 || kcal > 6000) return { state: 'odd', kcal: r(kcal, 50) };
  return { state: 'ok', kcal: r(kcal, 50), give: Math.max(100, r(give, 50)), intake: r(avg, 10), perWeek: Math.round(slope * 70) / 10, days: span, food: food.length, weigh: n, rough: give > 350 || span < 28 };
}

export const GOALS: { id: Goal; name: string; about: string }[] = [
  { id: 'lose', name: 'Lose a little', about: 'About 15% under what you burn, and never more than 500 under' },
  { id: 'hold', name: 'Stay put', about: 'What you burn' },
  { id: 'gain', name: 'Build', about: 'About 10% over, and never more than 300 over' },
];
/** Gentle on purpose. Returns null where a target would be too low to suggest without a professional. */
export function targetFor(kcal: number, goal: Goal): number | null {
  const t = goal === 'hold' ? kcal : goal === 'lose' ? kcal - Math.min(500, kcal * 0.15) : kcal + Math.min(300, kcal * 0.1);
  const r = Math.round(t / 50) * 50;
  return r < 1500 && goal === 'lose' ? null : r;
}
