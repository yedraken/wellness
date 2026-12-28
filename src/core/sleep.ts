import { addDays, daysBetween, fromKey, mins } from './dates';
import type { MoodLog, Profile, Session, SleepLog, Study } from './types';

/** Sleep, as you remember it. No wearable and no scores out of a hundred: just how long, how it felt, and how regular it is. */
export const minsAsleep = (s: Pick<SleepLog, 'bed' | 'up'>): number => (mins(s.up) - mins(s.bed) + 1440) % 1440;
export const long = (m: number) => `${Math.floor(m / 60)} h${m % 60 ? ` ${Math.round(m % 60)} min` : ''}`;
type Plan = NonNullable<Profile['sleep']>;
export const DEFAULT_SLEEP: Plan = { bed: '22:30', wake: '07:00' };
/** Friday and Saturday nights can have their own times, and so can the mornings after. */
export const bedOn = (s: Plan, day: string) => ([5, 6].includes(fromKey(day).getDay()) && s.bedWeekend) || s.bed;
export const wakeOn = (s: Plan, day: string) => ([6, 0].includes(fromKey(day).getDay()) && s.wakeWeekend) || s.wake;
/** Minutes after midday, so 23:50 and 00:10 are twenty minutes apart. */
const fromNoon = (t: string) => (mins(t) + 720) % 1440;
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

export interface Steady { nights: number; /** Average distance from your own usual time, in minutes. */ bed: number; up: number; usualBed: number; usualUp: number; word: 'Very steady' | 'Fairly steady' | 'Moves about a lot' }
/** How regular the last two weeks have been. Needs five nights. */
export function steadiness(l: SleepLog[], today: string): Steady | null {
  const r = l.filter((s) => s.day > addDays(today, -14) && s.day <= today);
  if (r.length < 5) return null;
  const off = (a: number[]) => { const m = mean(a); return { m, d: mean(a.map((x) => Math.abs(x - m))) }; }, b = off(r.map((s) => fromNoon(s.bed))), u = off(r.map((s) => mins(s.up))), d = Math.max(b.d, u.d);
  return { nights: r.length, bed: Math.round(b.d), up: Math.round(u.d), usualBed: Math.round((b.m + 720) % 1440), usualUp: Math.round(u.m), word: d < 25 ? 'Very steady' : d < 60 ? 'Fairly steady' : 'Moves about a lot' };
}
export interface Nights { n: number; mins: number; quality: number | null }
export function average(l: SleepLog[], from: string, to: string): Nights | null {
  const r = l.filter((s) => s.day >= from && s.day <= to), q = r.flatMap((s) => (s.quality ? [s.quality] : []));
  return r.length ? { n: r.length, mins: Math.round(mean(r.map(minsAsleep))), quality: q.length ? Math.round(mean(q) * 10) / 10 : null } : null;
}

export interface Pair { id: 'mood' | 'focus' | 'train'; name: string; long: string; short: string; nLong: number; nShort: number; /** Which side came out better, if there's anything in it. */ better: 'long' | 'short' | null }
/** The days after longer nights against the days after shorter ones. Says nothing until there are four of each. */
export function afterSleep(l: SleepLog[], moods: MoodLog[], study: Study[], sessions: Session[], today: string): { cut: number; pairs: Pair[] } {
  const r = l.filter((s) => s.day > addDays(today, -90) && s.day <= today), LEAST = 4;
  if (r.length < LEAST * 2) return { cut: 0, pairs: [] };
  // Split at your own middle night, so it works for someone who sleeps six hours and someone who sleeps nine.
  const all = r.map(minsAsleep).sort((a, b) => a - b), cut = Math.round(all[Math.floor(all.length / 2)] / 15) * 15, hi = new Set(r.filter((s) => minsAsleep(s) >= cut).map((s) => s.day)), lo = new Set(r.filter((s) => minsAsleep(s) < cut).map((s) => s.day));
  const pairs: Pair[] = [], side = (days: Set<string>, f: (d: string) => number | null) => [...days].flatMap((d) => { const v = f(d); return v === null ? [] : [v]; });
  const add = (id: Pair['id'], name: string, f: (d: string) => number | null, say: (v: number) => string, least: number) => { const a = side(hi, f), b = side(lo, f); if (a.length < LEAST || b.length < LEAST) return; const x = mean(a), y = mean(b); pairs.push({ id, name, long: say(x), short: say(y), nLong: a.length, nShort: b.length, better: Math.abs(x - y) < least ? null : x > y ? 'long' : 'short' }); };
  const mood = (d: string) => { const v = [...moods.filter((m) => m.day === d).map((m) => m.v), ...sessions.filter((s) => s.day === d && s.moodBefore).map((s) => s.moodBefore!)]; return v.length ? mean(v) : null; };
  add('mood', 'Mood', mood, (v) => `${Math.round(v * 10) / 10} out of 5`, 0.4);
  add('focus', 'Study blocks finished', (d) => { const x = study.filter((s) => s.day === d && s.mins); return x.length ? x.filter((s) => !s.early).length / x.length : null; }, (v) => `${Math.round(v * 100)}%`, 0.12);
  add('train', 'Felt better after training', (d) => { const x = sessions.filter((s) => s.day === d && s.moodBefore && s.moodAfter); return x.length ? x.filter((s) => s.moodAfter! > s.moodBefore!).length / x.length : null; }, (v) => `${Math.round(v * 100)}%`, 0.15);
  return { cut, pairs };
}
/** Nights in a row you've noted down, for a gentle "keep going". */
export function nightsRunning(l: SleepLog[], today: string): number { const d = new Set(l.map((s) => s.day)); let n = 0, k = d.has(today) ? today : addDays(today, -1); while (d.has(k)) { n++; k = addDays(k, -1); } return n; }
export const sinceLast = (l: SleepLog[], today: string) => { const last = l.map((s) => s.day).filter((d) => d <= today).sort().at(-1); return last ? daysBetween(last, today) : null; };
