import { amount, counts } from './amount';
import { addDays, dayKey, daysBetween, weekStart } from './dates';
import { exercise } from './exercises';
import { bandKey } from './loads';
import { historyOf, working } from './progress';
import { plan } from './plans';
import type { Body, Cardio, Muscle, Profile, Session } from './types';

/** Epley estimate. Only trusted up to 12 reps. */
export const e1rm = (kg: number, reps: number): number | null => (reps < 1 || reps > 12 || !kg ? null : reps === 1 ? kg : kg * (1 + reps / 30));

export const weeklyTarget = (p: Profile) => Math.max(1, p.trainDays.length);

/** Stands in for a plan when a run or a class counts towards the week. */
export const CARDIO = 'cardio';
/** Sessions with at least one finished set. A lazy one counts the same as any other. */
export const counted = (sessions: Session[]) => sessions.filter((s) => s.status === 'done' && (s.plan === CARDIO || s.slots.some((l) => working(l).length)));

/** Cardio of 20 minutes or more counts towards the week, if you've said it should. */
export const withCardio = (sessions: Session[], cardio: Cardio[], p: Profile): Session[] => (!p.cardioCounts ? sessions : [...sessions, ...cardio.filter((c) => c.mins >= 20).map((c): Session => ({ day: c.day, start: c.start, end: c.start + c.mins * 60_000, status: 'done', plan: CARDIO, planDay: '', place: 'gym', energy: 2, slots: [], lastTouch: 0 }))]);

export function sessionsIn(week: string, sessions: Session[]): Session[] {
  const end = addDays(week, 7);
  return counted(sessions).filter((s) => s.day >= week && s.day < end).sort((a, b) => a.start - b.start);
}

export interface Streak { weeks: number; spare: number; usedSpare: boolean }
/**
 * Weeks in a row that hit the target. A missed week uses a "spare" instead of ending it: you start with
 * one, and earn another every four good weeks, up to two. The current week never counts against you.
 */
export function streak(sessions: Session[], target: number, today: string): Streak {
  const done = counted(sessions);
  if (!done.length) return { weeks: 0, spare: 1, usedSpare: false };
  const now = weekStart(today);
  let w = weekStart(done.reduce((a, s) => (s.day < a ? s.day : a), done[0].day));
  const per = new Map<string, number>();
  done.forEach((s) => per.set(weekStart(s.day), (per.get(weekStart(s.day)) ?? 0) + 1));
  let weeks = 0, spare = 1, run = 0, usedSpare = false;
  const firstWeek = w;
  for (; w <= now; w = addDays(w, 7)) {
    const n = per.get(w) ?? 0;
    if (n >= target) { weeks++; run++; usedSpare = false; if (run % 4 === 0) spare = Math.min(2, spare + 1); }
    else if (w === now || w === firstWeek) continue; // still going, or started midweek
    else if (spare > 0 && weeks > 0) { spare--; run = 0; usedSpare = true; }
    else { weeks = 0; run = 0; spare = 1; usedSpare = false; }
  }
  return { weeks, spare, usedSpare };
}

export function nextPlanDay(p: Profile, sessions: Session[]) {
  const pl = plan(p.plan);
  const last = counted(sessions).filter((s) => s.plan === pl.id).sort((a, b) => b.start - a.start)[0];
  const i = last ? pl.list.findIndex((d) => d.id === last.planDay) : -1;
  return pl.list[(i + 1) % pl.list.length];
}

export function setsPerMuscle(sessions: Session[]): Record<Muscle, number> {
  const out = {} as Record<Muscle, number>;
  for (const s of sessions) for (const l of s.slots) {
    const n = working(l).length;
    if (!n) continue;
    const e = exercise(l.exercise);
    e.primary.forEach((m) => (out[m] = (out[m] ?? 0) + n));
    e.secondary.forEach((m) => (out[m] = (out[m] ?? 0) + n / 2));
  }
  return out;
}

export interface Pr { exercise: string; text: string }
/** Personal bests in this session compared with everything before it. First-ever sessions don't count. */
export function prs(session: Session, sessions: Session[]): Pr[] {
  const before = sessions.filter((s) => s.start < session.start);
  const out: Pr[] = [];
  const seen = new Set<string>();
  for (const l of session.slots) {
    if (seen.has(l.exercise)) continue;
    seen.add(l.exercise);
    const now = working(l);
    const e = exercise(l.exercise);
    // Only sets that counted the same thing: metres aren't a best against reps.
    const old = historyOf(l.exercise, before).flatMap((h) => working(h.log)).filter((s) => amount(e, s) > 0);
    if (!now.length || !old.length) continue;
    const max = (a: number[]) => Math.max(0, ...a);
    if (e.kind === 'time') {
      const n = max(now.map((s) => amount(e, s))), kg = max(now.map((s) => s.kg ?? 0));
      if (kg > max(old.map((s) => s.kg ?? 0)) && old.some((s) => s.kg)) out.push({ exercise: e.id, text: `${kg} kg, your heaviest yet` });
      // Going longer with less weight isn't a best.
      else if (n > max(old.map((s) => amount(e, s))) && kg >= max(old.map((s) => s.kg ?? 0))) out.push({ exercise: e.id, text: `${n} ${counts(e).unit}` });
    } else if (e.kind === 'bodyweight') {
      const n = max(now.map((s) => s.reps ?? 0));
      if (n > max(old.map((s) => s.reps ?? 0))) out.push({ exercise: e.id, text: `${n} reps` });
    } else if (e.kind === 'band') {
      for (const s of now) {
        const same = old.filter((o) => bandKey(o.band) === bandKey(s.band));
        if (same.length && (s.reps ?? 0) > max(same.map((o) => o.reps ?? 0)) && (s.reps ?? 0) === max(now.filter((x) => bandKey(x.band) === bandKey(s.band)).map((x) => x.reps ?? 0))) { out.push({ exercise: e.id, text: `${s.reps} reps on the same band` }); break; }
      }
    } else {
      const top = max(now.map((s) => s.kg ?? 0));
      if (top > max(old.map((s) => s.kg ?? 0))) { out.push({ exercise: e.id, text: `${top} kg, your heaviest yet` }); continue; }
      const est = (a: typeof now) => max(a.map((s) => e1rm(s.kg ?? 0, s.reps ?? 0) ?? 0));
      const best = now.reduce((a, s) => ((e1rm(s.kg ?? 0, s.reps ?? 0) ?? 0) > (e1rm(a.kg ?? 0, a.reps ?? 0) ?? 0) ? s : a), now[0]);
      if (est(now) > est(old) + 0.01) out.push({ exercise: e.id, text: `${best.kg} kg for ${best.reps}, your strongest set yet` });
    }
  }
  return out;
}

/** Suggest a lighter week after six solid weeks without one, or when several lifts stall together. */
export function lighterWeekDue(p: Profile, sessions: Session[], today: string): string | null {
  if (p.lighterUntil && daysBetween(p.lighterUntil, today) < 28) return null;
  const target = weeklyTarget(p);
  let run = 0;
  for (let w = addDays(weekStart(today), -7); sessionsIn(w, sessions).length >= target && run < 20; w = addDays(w, -7)) {
    if (p.lighterUntil && w < p.lighterUntil) break;
    run++;
  }
  return run >= 6 ? `You’ve trained ${run} full weeks in a row.` : null;
}

/** Smooths daily water-weight noise, allowing for gaps between weigh-ins. */
export function weightTrend(body: Body[]): { day: string; kg: number; trend: number }[] {
  const pts = body.filter((b) => b.kg).sort((a, b) => (a.day < b.day ? -1 : 1));
  let t = 0;
  return pts.map((b, i) => {
    if (!i) t = b.kg!;
    else { const gap = Math.max(1, daysBetween(pts[i - 1].day, b.day)); t += (b.kg! - t) * (1 - Math.pow(0.85, gap)); }
    return { day: b.day, kg: b.kg!, trend: Math.round(t * 10) / 10 };
  });
}

export const lastSessionDay = (sessions: Session[]): string | null => counted(sessions).reduce<string | null>((a, s) => (!a || s.day > a ? s.day : a), null);
export const today = () => dayKey();
