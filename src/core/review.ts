import { activeMinutes } from './cardio';
import { addDays } from './dates';
import { average } from './sleep';
import { sessionsIn, setsPerMuscle } from './stats';
import type { Cardio, Mind, MoodLog, Session, SleepLog, Sore, Study } from './types';
import type { StretchLog } from './stretch';

/** One week across the whole app, next to the one before it, so training, sleep, studying and stretching can be seen together. */
export interface Row { id: 'train' | 'cardio' | 'flex' | 'study' | 'mind' | 'sleep' | 'mood'; name: string; now: number; was: number; unit: string; text: string; /** Nothing logged in either week. */ empty: boolean }
export interface Review { week: string; rows: Row[]; sets: number; sore: number; good: string[]; next: string[] }
const hm = (m: number) => (m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)} h${Math.round(m % 60) ? ` ${Math.round(m % 60)} min` : ''}`);
export interface Everything { sessions: Session[]; cardio: Cardio[]; stretch: StretchLog[]; study: Study[]; mind: Mind[]; sleep: SleepLog[]; moods: MoodLog[]; sore: Sore[]; target: number }
/** `to` is the last day to count, so an unfinished week is compared with the same days of the one before. */
export function review(x: Everything, week: string, today: string): Review {
  const last = addDays(week, 6), to = last < today ? last : today, span = to < last ? to : last, W = addDays(week, -7), T = addDays(span, -7);
  const mins = <E extends { day: string; secs: number }>(l: E[], a: string, b: string) => l.filter((e) => e.day >= a && e.day <= b).reduce((t, e) => t + e.secs, 0) / 60;
  const ses = (w: string, end: string) => sessionsIn(w, x.sessions).filter((s) => s.day <= end), mood = (a: string, b: string) => { const l = x.moods.filter((m) => m.day >= a && m.day <= b); return l.length ? Math.round((l.reduce((t, m) => t + m.v, 0) / l.length) * 10) / 10 : 0; };
  const act = (w: string, end: string) => activeMinutes(x.cardio.filter((c) => c.day <= end && c.day >= w), w), slept = [average(x.sleep, week, span), average(x.sleep, W, T)];
  const row = (id: Row['id'], name: string, now: number, was: number, unit: string, say: (v: number) => string): Row => ({ id, name, now, was, unit, text: say(now), empty: !now && !was });
  const n = ses(week, span).length, rows = [
    row('train', 'Training', n, ses(W, T).length, 'sessions', (v) => `${v} of ${x.target} sessions`), row('cardio', 'Cardio', Math.round(act(week, span)), Math.round(act(W, T)), 'min', (v) => `${v} of 150 active minutes`),
    row('flex', 'Flexibility', Math.round(mins(x.stretch, week, span)), Math.round(mins(x.stretch, W, T)), 'min', hm), row('study', 'Studying', Math.round(mins(x.study, week, span)), Math.round(mins(x.study, W, T)), 'min', hm),
    row('mind', 'Breathing and meditation', Math.round(mins(x.mind, week, span)), Math.round(mins(x.mind, W, T)), 'min', hm), row('sleep', 'Sleep', slept[0]?.mins ?? 0, slept[1]?.mins ?? 0, 'a night', (v) => (v ? `${hm(v)} a night, over ${slept[0]!.n}` : 'No nights noted')), row('mood', 'Mood', mood(week, span), mood(W, T), 'of 5', (v) => (v ? `${v} out of 5` : 'No check-ins')),
  ];
  const get = (id: Row['id']) => rows.find((r) => r.id === id)!, done = to >= last, sets = Math.round(Object.values(setsPerMuscle(ses(week, span))).reduce((a, b) => a + b, 0)), sore = x.sore.filter((s) => s.feel === 'sore' && s.at >= new Date(`${week}T00:00`).getTime() && s.at < new Date(`${addDays(week, 7)}T00:00`).getTime()).length;
  const good: string[] = [], next: string[] = [];
  if (n >= x.target) good.push(`You hit your training target${n > x.target ? ', and then some' : ''}.`);
  if (get('cardio').now >= 150) good.push('You did the 150 active minutes most people are told to aim for.');
  if (get('study').now >= 60 && get('study').now > get('study').was * 1.15) good.push(`You studied ${hm(get('study').now - get('study').was)} more than the week before.`);
  if (get('flex').now >= 20 && get('flex').now > get('flex').was) good.push('You stretched more than the week before.');
  if (get('mood').now && get('mood').was && get('mood').now - get('mood').was >= 0.4) good.push('Your mood’s been better than the week before.');
  if (slept[0] && slept[0].n >= 3 && slept[0].mins >= 420) good.push(`You’ve averaged ${hm(slept[0].mins)} of sleep.`);
  // At most two ideas, the ones most worth having. Sleep first: it props up everything else.
  if (slept[0] && slept[0].n >= 3 && slept[0].mins < 390) next.push('You’ve been short of sleep. An earlier night will do more than anything else on this list.');
  if (sore >= 3 && n >= x.target) next.push('Several muscles are still sore. An easier session or an extra rest day is a fair choice.');
  if (n < x.target && done) next.push(n ? 'You were a session or two short. A 15-minute one counts the same.' : 'No training this week, and that’s allowed. Start back with a 15-minute one.');
  if (get('flex').now < 10 && n > 0) next.push('Your muscles have worked and not had much stretching. Ten minutes after a session is the easiest time.');
  if (get('study').now >= 300 && get('mind').now < 5) next.push('That’s a lot of studying without much of a break for your head. Try two minutes of breathing between blocks.');
  return { week, rows, sets, sore, good, next: next.slice(0, 2) };
}
