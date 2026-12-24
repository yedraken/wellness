import { addDays, daysBetween, weekStart } from './dates';
import { exercise } from './exercises';
import { bandLadder, rung } from './loads';
import { historyOf, isLight, working } from './progress';
import { counted, lighterWeekDue, sessionsIn, setsPerMuscle } from './stats';
import { muscleName, type Exercise, type Muscle, type Profile, type Session, type SetLog, type SlotLog } from './types';

/**
 * Is the training working? Looks back over twelve weeks at every lift you repeat, says which are going up, stuck or
 * slipping, and whether it's worth backing off. More weight or more reps both count as progress: trials comparing the
 * two find much the same growth (Plotkin 2022, PeerJ 14142). Lighter weeks are left out, or they'd look like failure.
 */
const WINDOW = 84;
type Unit = 'kg' | 'band' | 'reps' | 'secs';
const unitOf = (e: Exercise): Unit => (e.kind === 'band' ? 'band' : e.kind === 'bodyweight' ? 'reps' : e.kind === 'time' ? 'secs' : 'kg');
/** One number for a set, so 60 kg for 8 can be compared with 65 kg for 5. Only ever used to compare a lift with itself. */
function score(s: SetLog, u: Unit, p: Pick<Profile, 'bands'>): number {
  if (u === 'kg') return (s.kg ?? 0) * (1 + Math.min(20, s.reps ?? 0) / 30) * ((s.reps ?? 0) > 0 ? 1 : 0) * (1 + 0.02 * Math.max(0, rung(s.band, p.bands)));
  if (u === 'band') return s.band ? Math.max(0, rung(s.band, p.bands)) * 1000 + (s.reps ?? 0) : 0;
  // Heavier first, then longer or further.
  return u === 'reps' ? s.reps ?? 0 : (s.kg ?? 0) * 1000 + (s.secs ?? s.m ?? 0);
}
const bestSet = (l: SlotLog, u: Unit, p: Pick<Profile, 'bands'>) => working(l).reduce((a, s) => (score(s, u, p) > score(a, u, p) ? s : a));
export const volume = (sets: SetLog[]) => sets.reduce((a, s) => a + (s.kg ?? 0) * (s.reps ?? 0), 0);

export type LiftState = 'up' | 'steady' | 'stalled' | 'down' | 'back' | 'new' | 'away';
export interface Lift { id: string; unit: Unit; state: LiftState; points: { day: string; score: number; set: SetLog; light: boolean }[]; /** Sessions since anything got better. */ since: number; /** Days since then. */ days: number; /** Change over the last six weeks, for weights. */ change: number | null; fixes: string[] }

function lift(id: string, sessions: Session[], p: Profile, today: string, weekly: Record<string, number>): Lift | null {
  const e = exercise(id), u = unitOf(e);
  if (u === 'band' && !bandLadder(p.bands).length) return null;
  const past = historyOf(id, sessions).reverse().map((h) => { const set = bestSet(h.log, u, p); return { day: h.day, set, score: score(set, u, p), light: isLight(h, p), log: h.log }; }).filter((x) => x.score > 0);
  const real = past.filter((x) => !x.light);
  if (!past.length) return null;
  const pts = real.slice(-12), n = pts.length, top = Math.max(0, ...pts.map((x) => x.score)), peak = pts.findIndex((x) => x.score === top);
  // The last time anything got better: your strongest set, or simply more weight than ever. Going up costs a few reps at first.
  let at = peak, most = 0; pts.forEach((x, i) => { const kg = x.set.kg ?? 0; if (u === 'kg' && kg > most) { if (i > at) at = i; most = kg; } });
  const since = n - 1 - at, days = n ? daysBetween(pts[at].day, today) : 0, two = pts.slice(-2);
  const slipped = (x: (typeof pts)[number]) => (u === 'kg' ? x.score < top * 0.95 && (x.set.kg ?? 0) <= (pts[peak].set.kg ?? 0) : u === 'band' ? Math.floor(x.score / 1000) < Math.floor(top / 1000) : x.score < top * 0.85);
  // Three weeks without it, or two without any training. Missing one turn of a weekly lift isn't a break.
  const gap = pts.some((x, i) => { if (i < n - 2 || !i) return false; const was = pts[i - 1].day, d = daysBetween(was, x.day); return d >= 21 || (d >= 14 && !sessions.some((s) => s.day > was && s.day < x.day)); });
  const state: LiftState = daysBetween(past[past.length - 1].day, today) > 21 ? 'away' : n < 3 ? 'new' : gap && since > 0 ? 'back' : two.every(slipped) ? 'down' : since <= 1 && at > 0 ? 'up' : since >= 3 && days >= 14 ? 'stalled' : 'steady';
  const six = pts.filter((x) => daysBetween(x.day, today) <= 42), avg = (a: typeof pts) => a.reduce((t, x) => t + x.score, 0) / a.length;
  const change = u === 'kg' && six.length >= 4 ? Math.round((avg(six.slice(-2)) / avg(six.slice(0, 2)) - 1) * 100) : null;

  const fixes: string[] = [];
  if (state === 'stalled' || state === 'down') {
    const logs = pts.slice(-3).map((x) => x.log), rated = logs.flatMap(working).filter((s) => s.rir !== undefined), rir = rated.length >= 4 ? rated.reduce((a, s) => a + s.rir!, 0) / rated.length : null;
    const m = e.primary[0], sets = Math.round(weekly[m] ?? 0), rest = logs[logs.length - 1].rest;
    if (rir !== null && rir >= 2.5) fixes.push('You’re stopping with three or more reps left. Take the last set closer.');
    if (rir !== null && rir < 0.5) fixes.push('You’re finishing with nothing left. Stop one rep short, and see if the later sets pick up.');
    if (sets > 20) fixes.push(`About ${sets} sets a week for your ${muscleName(m).toLowerCase()} is a lot to recover from. Drop one from each session.`);
    else if (sets < 8 && state === 'stalled') fixes.push(`Only about ${sets} set${sets === 1 ? '' : 's'} a week for your ${muscleName(m).toLowerCase()}. Adding one each time is the first thing to try.`);
    if (rest < 90 && ['barbell', 'dumbbell', 'machine'].includes(e.kind) && e.secondary.length > 0) fixes.push(`Rest for two minutes between sets instead of ${rest} seconds.`);
    if (!fixes.length) fixes.push(state === 'down' ? 'Check the dull things first: sleep, food, and whether something hurts. Then drop about 10% and build back.' : 'Try different reps for a few weeks, or swap it for something similar.');
  }
  return { id, unit: u, state, points: past.slice(-14).map(({ day, set, score: s, light }) => ({ day, set, score: s, light })), since, days, change, fixes: fixes.slice(0, 2) };
}

export interface Week { w: string; kg: number; sets: number; n: number; light: boolean }
export type VerdictKind = 'light' | 'early' | 'deload' | 'push' | 'mixed' | 'hold';
export interface Overload { lifts: Lift[]; weeks: Week[]; /** Last full week against the usual, as a percentage. */ usual: { kg: number | null; sets: number | null }; verdict: { kind: VerdictKind; reasons: string[] }; up: number; stuck: number; judged: number }
const ORDER: LiftState[] = ['down', 'stalled', 'up', 'steady', 'back', 'new', 'away'];

export function analyse(all: Session[], p: Profile, today: string): Overload {
  const from = addDays(weekStart(today), -WINDOW + 7), sessions = counted(all).filter((s) => s.day >= from && s.day <= today && s.slots.length);
  const weeks: Week[] = Array.from({ length: 12 }, (_, i) => addDays(from, i * 7)).map((w) => {
    const l = sessionsIn(w, sessions), sets = l.flatMap((s) => s.slots.flatMap(working));
    return { w, n: l.length, sets: sets.length, kg: Math.round(volume(sets)), light: l.length > 0 && l.filter((s) => isLight(s, p)).length * 2 >= l.length };
  });
  const last = weeks[10], base = weeks.slice(6, 10).filter((w) => w.n && !w.light);
  const against = (k: 'kg' | 'sets') => { const b = base.reduce((a, w) => a + w[k], 0) / base.length; return base.length >= 2 && last.n && !last.light && b ? Math.round((last[k] / b - 1) * 100) : null; };
  const recent = sessions.filter((s) => s.day > addDays(today, -28) && !isLight(s, p)), per = setsPerMuscle(recent) as Record<string, number>, span = Math.max(1, Math.min(4, recent.length ? daysBetween(recent.reduce((a, s) => (s.day < a ? s.day : a), today), today) / 7 : 1));
  for (const k of Object.keys(per)) per[k] /= span;
  const ids = [...new Set(sessions.flatMap((s) => s.slots.filter((l) => working(l).length).map((l) => l.exercise)))];
  const lifts = ids.map((id) => lift(id, sessions, p, today, per)).filter((x): x is Lift => !!x).sort((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state) || b.points.length - a.points.length);

  const judged = lifts.filter((l) => !['new', 'away', 'back'].includes(l.state)), down = judged.filter((l) => l.state === 'down').length, stuck = down + judged.filter((l) => l.state === 'stalled').length, up = judged.filter((l) => l.state === 'up').length;
  const rirs = (a: string, b: string) => { const r = sessions.filter((s) => s.day > a && s.day <= b && !isLight(s, p)).flatMap((s) => s.slots.flatMap(working)).filter((s) => s.rir !== undefined); return r.length >= 12 ? r.reduce((t, s) => t + s.rir!, 0) / r.length : null; };
  const now = rirs(addDays(today, -14), today), was = rirs(addDays(today, -42), addDays(today, -14)), harder = now !== null && was !== null && was - now >= 0.7;
  const reasons: string[] = [], rested = p.lighterUntil && p.lighterUntil <= today && daysBetween(p.lighterUntil, today) < 14;
  if (!rested) {
    const weeksOn = lighterWeekDue(p, all, today);
    if (weeksOn) reasons.push(weeksOn);
    if (down >= 2 && down / judged.length >= 0.3) reasons.push(`${down} of your ${judged.length} regular lifts have slipped two sessions running.`);
    else if (stuck >= 3 && stuck / judged.length >= 0.5) reasons.push(`${stuck} of your ${judged.length} regular lifts have stopped moving.`);
    if (harder && stuck >= 2) reasons.push('Your sets have been feeling harder for the last two weeks.');
  }
  const kind: VerdictKind = p.lighterUntil && p.lighterUntil > today ? 'light' : reasons.length ? 'deload' : p.holding ? 'hold' : judged.length < 2 ? 'early' : up / judged.length >= 0.5 ? 'push' : 'mixed';
  return { lifts, weeks, usual: { kg: against('kg'), sets: against('sets') }, verdict: { kind, reasons }, up, stuck, judged: judged.length };
}

/** Each exercise in a workout against the last time you did it. */
export interface Versus { id: string; dir: 'up' | 'same' | 'down' | 'first'; now: SetLog; was?: SetLog }
export function versus(session: Session, sessions: Session[], p: Profile): Versus[] {
  const before = sessions.filter((s) => s.start < session.start), seen = new Set<string>();
  return session.slots.flatMap((l): Versus[] => {
    if (seen.has(l.exercise) || !working(l).length) return [];
    seen.add(l.exercise);
    const u = unitOf(exercise(l.exercise)), now = bestSet(l, u, p), h = historyOf(l.exercise, before).find((x) => !isLight(x, p));
    if (!h) return [{ id: l.exercise, dir: 'first', now }];
    const was = bestSet(h.log, u, p), d = score(now, u, p) - score(was, u, p);
    return [{ id: l.exercise, dir: Math.abs(d) < 0.01 ? 'same' : d > 0 ? 'up' : 'down', now, was }];
  });
}

/** Every set you've logged, one to a line, for a spreadsheet. */
export function setsCsv(sessions: Session[], p: Profile): string {
  // A name starting with = or similar would be run as a formula when the file's opened.
  const q = (v: unknown) => { const t = v === undefined || v === null ? '' : String(v), s = typeof v === 'string' && /^[=+\-@\t\r]/.test(t) ? `'${t}` : t; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const names = (l: Muscle[]) => l.map(muscleName).join(', ');
  const rows = [['Date', 'Workout', 'Exercise', 'Set', 'Warm-up', 'Weight (kg)', 'Reps', 'Seconds', 'Band', 'Reps left', 'Weight x reps (kg)', 'Lighter week', 'Metres', 'Main muscles', 'Helping muscles', 'Notes']];
  const out: unknown[][] = [...counted(sessions)].sort((a, b) => a.start - b.start).flatMap((s) => s.slots.flatMap((l) => l.sets.filter((x) => x.done).map((x, i) => [s.day, s.name ?? '', exercise(l.exercise).name, i + 1, x.warmup ? 'yes' : '', x.kg, x.reps, x.secs, x.band ? x.band.bands.map((id) => p.bands.find((b) => b.id === id)?.name ?? id).join(' + ') + (x.band.slow ? ' (slow)' : '') : '', x.rir === 3 ? '3 or more' : x.rir, x.kg && x.reps ? Math.round(x.kg * x.reps * 100) / 100 : '', isLight(s, p) ? 'yes' : '', x.m, names(exercise(l.exercise).primary), [names(exercise(l.exercise).secondary), exercise(l.exercise).also].filter(Boolean).join(', '), i ? '' : l.note])));
  return '\ufeff' + [...rows, ...out].map((r) => r.map(q).join(',')).join('\r\n');
}
