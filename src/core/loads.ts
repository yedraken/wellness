import type { Band, BandLoad, Exercise, Gym, Profile } from './types';

const U = 4; // work in quarter-kilos so sums stay exact
const MAX_SIDE = 200 * U;
const cache = new Map<string, Int32Array>();

/** For each per-side weight, the last plate used in the shortest way to make it (or -1). */
function sideTable(plates: number[]): Int32Array {
  const key = [...plates].sort((a, b) => b - a).join(',');
  const hit = cache.get(key);
  if (hit) return hit;
  const units = key ? key.split(',').map((p) => Math.round(Number(p) * U)).filter((u) => u > 0) : [];
  const count = new Int32Array(MAX_SIDE + 1).fill(1e9);
  const last = new Int32Array(MAX_SIDE + 1).fill(-1);
  count[0] = 0; last[0] = 0;
  for (let w = 1; w <= MAX_SIDE; w++) for (const u of units) {
    if (u <= w && count[w - u] + 1 < count[w]) { count[w] = count[w - u] + 1; last[w] = u; }
  }
  cache.set(key, last);
  return last;
}

/** Loaded with whatever's about, so it isn't tied to the gym's dumbbells. */
export const isPack = (e: Exercise) => e.kind === 'dumbbell' && e.needs.some((n) => n.includes('pack'));
/** The gym as it applies to one exercise: some machines go up in their own steps. */
export function gymFor(e: Exercise, p: Pick<Profile, 'gym' | 'prefs'>): Gym {
  if (isPack(e)) return { ...p.gym, dbMin: 1, dbMax: 30, dbStep: p.prefs[e.id]?.step ?? 1 };
  const own = p.prefs[e.id]?.step ?? (e.needs.some((n) => n.includes('dipbelt')) ? 2.5 : undefined);
  return own && e.kind === 'machine' ? { ...p.gym, machineStep: own } : p.gym;
}
/** EZ bars are lighter than Olympic bars. */
export const barFor = (e: Exercise, gym: Gym): number =>
  e.needs.some((n) => n.includes('ezbar')) && !gym.missing.includes('ezbar') ? 10 : gym.barKg;

/** Plates for one side of the bar, heaviest first, or null if the gym's plates can't make it. */
export function platesFor(kg: number, bar: number, plates: number[]): number[] | null {
  const side = ((kg - bar) / 2) * U;
  if (side < 0 || side > MAX_SIDE || Math.abs(side - Math.round(side)) > 1e-6) return null;
  const t = sideTable(plates);
  let w = Math.round(side);
  if (t[w] < 0) return null;
  const out: number[] = [];
  while (w > 0) { out.push(t[w] / U); w -= t[w]; }
  return out.sort((a, b) => b - a);
}

function step(kg: number, e: Exercise, gym: Gym, dir: 1 | -1, inclusive: boolean): number {
  const eps = 1e-6;
  if (e.kind === 'barbell') {
    const bar = barFor(e, gym);
    const t = sideTable(gym.plates);
    const side = ((kg - bar) / 2) * U;
    let w = dir === 1 ? Math.ceil(side - eps) : Math.floor(side + eps);
    if (!inclusive && Math.abs(w - side) < eps) w += dir;
    if (w < 0) return bar;
    for (; w >= 0 && w <= MAX_SIDE; w += dir) if (t[w] >= 0) return bar + (w / U) * 2;
    return kg;
  }
  const min = e.kind === 'dumbbell' ? gym.dbMin : gym.machineStep;
  const max = e.kind === 'dumbbell' ? gym.dbMax : 400;
  const s = Math.max(0.25, e.kind === 'dumbbell' ? gym.dbStep : gym.machineStep);
  const k = (kg - min) / s;
  let n = dir === 1 ? Math.ceil(k - eps) : Math.floor(k + eps);
  if (!inclusive && Math.abs(n - k) < eps) n += dir;
  const top = Math.floor((max - min) / s + eps);
  return Math.round((min + Math.min(top, Math.max(0, n)) * s) * 100) / 100;
}
/** The next weight up that this gym actually has. Same number back means there isn't one. */
export const nextLoad = (kg: number, e: Exercise, gym: Gym) => Math.max(kg, step(kg, e, gym, 1, false));
export const prevLoad = (kg: number, e: Exercise, gym: Gym) => Math.min(kg, step(kg, e, gym, -1, false));
/** Nearest weight at or below the target that this gym has. */
export const loadAtMost = (kg: number, e: Exercise, gym: Gym) => step(kg, e, gym, -1, true);

/**
 * Bands have no single weight: tension changes with stretch and brand. So instead of kilos there's
 * a ladder. Each band at normal speed, then with a slow lower, then the next band up. After the
 * heaviest band, it's the heaviest with a lighter one added.
 */
export function bandLadder(bands: Band[]): BandLoad[] {
  const b = [...bands].sort((x, y) => x.tier - y.tier);
  const out: BandLoad[] = [];
  const add = (ids: string[]) => out.push({ bands: ids }, { bands: ids, slow: true });
  b.forEach((x) => add([x.id]));
  const top = b[b.length - 1];
  b.slice(0, -1).forEach((x) => add([top.id, x.id]));
  return out;
}
export const bandKey = (l?: BandLoad): string => (l ? [...l.bands].sort().join('+') + (l.slow ? '~' : '') : '');
export const rung = (l: BandLoad | undefined, bands: Band[]): number => bandLadder(bands).findIndex((x) => bandKey(x) === bandKey(l));
export function bandLabel(l: BandLoad | undefined, bands: Band[]): string {
  if (!l) return 'Pick a band';
  const names = l.bands.map((id) => bands.find((b) => b.id === id)?.name ?? 'Old band');
  return names.join(' + ') + (l.slow ? ', slow lower' : '');
}

export interface WarmupSet { kg: number; reps: number }
/** Ramp-up sets for heavy barbell work. */
export function warmups(kg: number, e: Exercise, gym: Gym): WarmupSet[] {
  if (e.kind !== 'barbell') return [];
  const bar = barFor(e, gym);
  if (kg < bar * 1.5) return [];
  const raw: WarmupSet[] = [{ kg: bar, reps: 10 }, { kg: loadAtMost(kg * 0.5, e, gym), reps: 6 }, { kg: loadAtMost(kg * 0.75, e, gym), reps: 3 }];
  return raw.filter((w, i) => w.kg < kg && (i === 0 || w.kg > raw[i - 1].kg));
}
