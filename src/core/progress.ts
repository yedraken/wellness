import { amount, counts } from './amount';
import { addDays, daysBetween } from './dates';
import { exercise, midName } from './exercises';
import { bandKey, bandLabel, bandLadder, gymFor, loadAtMost, nextLoad, rung, isPack } from './loads';
import type { BandLoad, Exercise, Profile, Session, SetLog, SlotLog } from './types';

export interface Past { day: string; log: SlotLog; light?: boolean }
/** Whether it was in a lighter week. Sessions say so themselves now; older ones are judged by the date of the last one. */
export const isLight = (s: { day: string; light?: boolean }, p: Pick<Profile, 'lighterUntil'>): boolean => s.light ?? (!!p.lighterUntil && s.day < p.lighterUntil && s.day >= addDays(p.lighterUntil, -7));
export interface Suggestion {
  kg?: number;
  band?: BandLoad;
  /** Reps (or seconds) to aim for on each set. */
  target: number;
  move: 'first' | 'up' | 'hold' | 'down' | 'back' | 'light';
  why: string;
  /** A harder exercise worth trying instead. */
  tryInstead?: string;
}

export const working = (l: SlotLog): SetLog[] => l.sets.filter((s) => s.done && !s.warmup);

/** Newest first. */
export function historyOf(exId: string, sessions: Session[], notSession?: Session): Past[] {
  return sessions.filter((s) => s !== notSession && s.status === 'done')
    .flatMap((s) => s.slots.filter((l) => l.exercise === exId && working(l).length).map((log) => ({ day: s.day, start: s.start, log, ...(s.light === undefined ? {} : { light: s.light }) })))
    .sort((a, b) => b.start - a.start).map(({ start: _s, ...x }) => x);
}

const SMALL = new Set(['lateral', 'reardelt', 'fly', 'curl', 'triceps', 'grip', 'abs']);
const LOWER = new Set(['squat', 'hinge', 'glute']);
const kgs = (n: number) => `${Math.round(n * 100) / 100} kg`;
const unit = (e: Exercise) => counts(e).unit;

/** Carries done with dumbbells or kettlebells go up in the sizes your gym has. */
const carriesBells = (e: Exercise) => e.needs.some((n) => n.includes('dumbbells') || n.includes('kettlebells'));
const asBells = (e: Exercise): Exercise => ({ ...e, kind: 'dumbbell' });
/**
 * Double progression: add reps until every set reaches the top of the range, then add load and start
 * again at the bottom. Loads only ever move to something the gym (or band set) actually has.
 */
export function suggest(exId: string, lo: number, hi: number, all: Past[], p: Profile, today: string, lastTrained?: string | null): Suggestion {
  // Logs from when it counted something else, such as reps before you changed it to metres, say nothing about metres.
  const e = exercise(exId), past = all.filter((x) => working(x.log).some((s) => amount(e, s) > 0));
  // Weights from a lighter week aren't what you can lift, so they're never built on: not later that week, or after it.
  const solid = past.filter((x) => !isLight(x, p)), after = past.length > 0 && solid.length > 0 && isLight(past[0], p);
  const r = work(exId, lo, hi, after ? [{ ...solid[0], day: past[0].day }, ...solid.slice(1)] : past, p, today, lastTrained);
  if (p.holding && r.move === 'up') { const s = working((after ? solid : past)[0].log), top = s.reduce((a, x) => ((x.kg ?? 0) > (a.kg ?? 0) ? x : a), s[s.length - 1]); return { ...(top.kg ? { kg: top.kg } : {}), ...(top.band ? { band: top.band } : {}), target: Math.max(1, Math.min(hi, ...s.map((x) => amount(e, x)).filter(Boolean))), move: 'hold', why: 'You’re holding steady, so the same again. Switch to building up under Progress when you’re ready.' }; }
  return after && r.move !== 'light' && r.move !== 'back' ? { ...r, why: `Lighter week’s over, so back to your normal weights. ${r.why}` } : r;
}
const AGAIN = (n: number) => `Every set hit ${n}, but you didn’t say how much was left. Do it once more, or tap how many you had left, and you’ll go up.`;
/** Stopping early leaves too few sets to judge a weight by. */
const short = (l: SlotLog, n = working(l).length) => (l.planned && n < l.planned ? `You did ${n} of ${l.planned} sets last time. Finish them all, then go up.` : null);
function work(exId: string, lo: number, hi: number, past: Past[], p: Profile, today: string, lastTrained?: string | null): Suggestion {
  const e = exercise(exId);
  const gym = gymFor(e, p);
  const last = past[0];
  const lighter = !!p.lighterUntil && p.lighterUntil > today;
  if (!last) return first(e, lo, p);

  const sets = working(last.log).filter((s) => amount(e, s) > 0);
  const away = daysBetween(last.day, today);
  // If you've kept training, missing one exercise for a while (say, a lazy week) isn't time off.
  const kept = !!lastTrained && daysBetween(lastTrained, today) <= 10;
  const gap = kept ? 21 : 14, long = kept ? 42 : 28;
  const val = (s: SetLog) => amount(e, s);

  if (e.kind === 'time') {
    const kg = e.loaded ? Math.max(...sets.map((s) => s.kg ?? 0)) : 0, best = Math.min(...sets.filter((s) => !kg || s.kg === kg).map(val));
    if (kg) {
      const less = (x: number) => (carriesBells(e) ? loadAtMost(kg * x, asBells(e), gym) : Math.max(1, Math.round(kg * x)));
      if (away >= gap) return { kg: less(0.9), target: lo, move: 'back', why: `${away} days since you last did this. Start about 10% lighter.` };
      if (lighter) return { kg: less(0.9), target: lo, move: 'light', why: 'Lighter week: about 10% off and fewer sets.' };
      const up = carriesBells(e) ? nextLoad(kg, asBells(e), gym) : kg + (e.needs.some((n) => n.includes('pack')) ? 1 : 5);
      if (best >= hi && up > kg) return { kg: up, target: lo, move: 'up', why: `Every set reached ${hi} ${unit(e)}. Go up to ${kgs(up)} and start again from ${lo}.` };
      if (best >= hi) return { kg, target: hi, move: 'hold', why: `${kgs(kg)} is the heaviest your gym has. Go slower, or rest less.` };
      return { kg, target: Math.min(hi, Math.max(lo, best + 5)), move: 'up', why: `Same weight. Your shortest set was ${best} ${unit(e)}, so aim for 5 more.` };
    }
    if (best >= hi) return { target: hi, move: 'hold', why: e.loaded ? `Every set reached ${hi} ${unit(e)}. Add some weight.` : e.far ? `Every set reached ${hi} metres. Go faster, or rest less.` : `You’re holding ${hi} seconds. Keep it there and make it stricter, or swap for something harder.` };
    return { target: Math.min(hi, Math.max(lo, best + 5)), move: 'up', why: e.far ? `Your shortest set was ${best} metres. Aim for 5 more.` : `You held ${best} seconds on your shortest set. Aim for 5 more.` };
  }

  if (e.kind === 'bodyweight') {
    const min = Math.min(...sets.map(val));
    if (min >= hi) return { target: hi, move: 'up', tryInstead: e.harder, why: e.harder ? `Every set hit ${hi}. Time for ${midName(exercise(e.harder).name)}.` : `Every set hit ${hi}. Lower for three seconds to make it harder.` };
    if (away >= gap) return { target: Math.max(1, Math.min(lo, min)), move: 'back', why: `${away} days since you last did this, so ease back in.` };
    return { target: Math.min(hi, min + 1), move: 'hold', why: `Lowest set last time was ${min}. Beat it by one.` };
  }

  if (e.kind === 'band') {
    const ladder = bandLadder(p.bands);
    if (!ladder.length) return { target: lo, move: 'hold', why: 'Add your bands in Settings to get suggestions.' };
    const used = sets[sets.length - 1].band;
    const i = rung(used, p.bands);
    if (i < 0) return first(e, lo, p);
    const same = sets.filter((s) => bandKey(s.band) === bandKey(used));
    const min = Math.min(...same.map(val));
    if (away >= long || lighter) return { band: ladder[Math.max(0, i - 2)], target: lo, move: lighter ? 'light' : 'back', why: lighter ? 'Lighter week: one band down.' : `${away} days off, so start one band down.` };
    const hard = same.some((s) => s.rir === 0);
    const cut = short(last.log);
    if (min >= hi && !hard && cut) return { band: used, target: hi, move: 'hold', why: cut };
    if (min >= hi && !hard && !sure(same, past[1] ? working(past[1].log).filter((s) => bandKey(s.band) === bandKey(used)) : [], (s) => val(s) >= hi)) return { band: used, target: hi, move: 'hold', why: AGAIN(hi) };
    if (min >= hi && !hard) {
      if (i === ladder.length - 1) return { band: used, target: hi, move: 'hold', why: 'You’re at the top of your bands. Pause at the hardest point, or it’s time for a heavier loop.' };
      const n = ladder[i + 1];
      return { band: n, target: lo, move: 'up', why: n.slow && !used?.slow ? `Every set hit ${hi}. Same band, but take three seconds to lower.` : `Every set hit ${hi}. Move up to ${bandLabel(n, p.bands)}.` };
    }
    if (min < lo && past[1] && Math.min(...working(past[1].log).map(val)) < lo && i > 0) return { band: ladder[i - 1], target: lo, move: 'down', why: `Under ${lo} reps twice in a row. Step down once and build back.` };
    return { band: used, target: Math.min(hi, Math.max(lo, min + 1)), move: 'hold', why: min >= hi ? 'You hit the reps with nothing left. Repeat it with one in reserve.' : `Same band. Your lowest set was ${min}, so beat that by one.` };
  }

  // Weights
  const kg = Math.max(...sets.map((s) => s.kg ?? 0));
  if (!kg) return first(e, lo, p);
  const atTop = sets.filter((s) => s.kg === kg);
  const min = Math.min(...atTop.map(val));
  if (away >= long) return { kg: loadAtMost(kg * 0.8, e, gym), target: lo, move: 'back', why: `${away} days since you last did this. Start about 20% lighter; it comes back fast.` };
  if (away >= gap) return { kg: loadAtMost(kg * 0.9, e, gym), target: lo, move: 'back', why: `${away} days since you last did this. Start about 10% lighter.` };
  if (lighter) return { kg: loadAtMost(kg * 0.9, e, gym), target: lo, move: 'light', why: 'Lighter week: about 10% off and fewer sets.' };

  let up = nextLoad(kg, e, gym);
  if (e.kind === 'barbell' && LOWER.has(e.pattern) && kg >= 60) { const five = nextLoad(kg + 4.999, e, gym); if ((five - kg) / kg <= 0.08) up = five; }
  const jump = (up - kg) / kg;
  const need = jump > 0.1 && !isPack(e) ? hi + 2 : hi;
  const spare = atTop.every((s) => s.rir === undefined || s.rir >= 1);
  const easy = atTop.length >= 2 && atTop.every((s) => (s.rir ?? 0) >= 3) && min >= lo;
  const cut = short(last.log);
  if (min >= need && spare && cut) return { kg, target: need, move: 'hold', why: cut };
  if (min >= need && spare && !easy && !sure(atTop, past[1] ? working(past[1].log).filter((s) => s.kg === kg) : [], (s) => val(s) >= need)) return { kg, target: need, move: 'hold', why: AGAIN(need) };
  if ((min >= need && spare) || easy) {
    if (up === kg) return { kg, target: hi + 2, move: 'hold', why: `${kgs(kg)} ${isPack(e) ? 'is about as much as a rucksack holds' : 'is the heaviest your gym has'}. Add reps or slow the lowering.` };
    return { kg: up, target: lo, move: 'up', why: easy && min < need ? `Last time felt easy, so go up to ${kgs(up)}.` : `Every set hit ${need}. Go up to ${kgs(up)}.` };
  }
  if (min >= hi && need > hi) return { kg, target: need, move: 'hold', why: `The next weight up is a big jump (${Math.round(jump * 100)}%). Get to ${need} reps first.` };
  if (min >= hi) return { kg, target: hi, move: 'hold', why: 'You hit the reps with nothing left. Repeat it with one in reserve before going up.' };
  const prev = past[1] ? working(past[1].log) : [];
  const missed = (x: SetLog[]) => x.length > 0 && Math.max(...x.filter((s) => s.kg === kg).map(val), 0) < lo && x.some((s) => s.kg === kg);
  if (missed(sets) && missed(prev)) return { kg: loadAtMost(kg * 0.9, e, gym), target: lo, move: 'down', why: `Under ${lo} reps twice in a row. Drop about 10% and build back up.` };
  return { kg, target: Math.min(hi, Math.max(lo, min + 1)), move: 'hold', why: `Same weight. Your lowest set was ${min} ${unit(e)}, so beat that by one.` };
}

/**
 * Whether the reps alone are enough to go up on. The last set is the one that tells you how hard it was, so without knowing
 * what was left after it, reaching the reps could have taken everything you had. Doing it twice running answers that just as
 * well as saying so, which means anyone who never fills it in still moves on, one session later.
 */
function sure(sets: SetLog[], before: SetLog[], reached: (s: SetLog) => boolean): boolean {
  return sets[sets.length - 1]?.rir !== undefined || (before.length > 0 && before.every(reached));
}
function first(e: Exercise, lo: number, p: Profile): Suggestion {
  if (e.kind === 'band') {
    const l = bandLadder(p.bands).filter((b) => !b.slow && b.bands.length === 1);
    const i = SMALL.has(e.pattern) ? 0 : Math.floor((l.length - 1) / 2);
    return { band: l[i], target: lo, move: 'first', why: 'First time. If you could do 5 more at the end, use the next band up.' };
  }
  if (e.far || e.loaded) return { target: lo, move: 'first', why: `First time. ${e.loaded ? 'Start with a weight you could keep moving with' : 'Go at a pace you could keep up'} for about twice as ${e.far ? 'far' : 'long'}.` };
  if (e.kind === 'bodyweight' || e.kind === 'time') return { target: lo, move: 'first', why: `First time. Stop with about two ${e.kind === 'time' ? 'breaths' : 'reps'} left in you.` };
  return { target: lo, move: 'first', why: `First time. Find a weight you could lift about ${lo + 2} times, then do ${lo}.` };
}
