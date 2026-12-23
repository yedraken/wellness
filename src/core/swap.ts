import { EXERCISES, exercise, findExercise } from './exercises';
import type { PlanDay, PlanSlot } from './plans';
import type { Exercise, Pattern, Place, Profile } from './types';

const NEAR: Partial<Record<Pattern, Partial<Record<Pattern, number>>>> = {
  hpush: { ipush: 6, fly: 4, vpush: 2 }, ipush: { hpush: 6, vpush: 4, fly: 4 }, fly: { hpush: 5, ipush: 5 }, vpush: { ipush: 5, lateral: 3 },
  lateral: { vpush: 4 }, hpull: { vpull: 4, reardelt: 2 }, vpull: { hpull: 4 }, reardelt: { hpull: 4 },
  squat: { lunge: 6, legext: 4 }, lunge: { squat: 6, legext: 3 }, legext: { squat: 5, lunge: 4 },
  hinge: { legcurl: 4, glute: 5, backext: 5 }, legcurl: { hinge: 5, glute: 2 }, glute: { hinge: 5, lunge: 3 }, backext: { hinge: 5 },
  triceps: { hpush: 2 }, grip: { carry: 7 }, carry: { grip: 7 },
};

export const isAvoided = (id: string, p: Profile, today: string) => !!p.avoid[id] && p.avoid[id] > today;

export function canDo(e: Exercise, place: Place, p: Profile): boolean {
  if (place === 'lazy') return !!e.lazy;
  const have = new Set(place === 'gym' ? [...p.gym.equipment, 'loop'] : ['loop', ...(p.hasAnchor ? ['anchor'] : [])]);
  return e.needs.some((n) => n.every((x) => have.has(x)));
}

function score(orig: Exercise, e: Exercise, place: Place, gentle: boolean): number {
  const shared = orig.primary.filter((m) => e.primary.includes(m)).length;
  if (!shared) return -1;
  let s = (e.pattern === orig.pattern ? 10 : NEAR[orig.pattern]?.[e.pattern] ?? 0) + shared * 3 + (e.primary[0] === orig.primary[0] ? 3 : 0);
  if (e.kind === orig.kind) s += 2;
  if (e.sides === orig.sides) s += 0.5;
  if (place === 'gym') { if (e.kind === 'band') s -= 7; if (e.kind === 'bodyweight' && orig.kind !== 'bodyweight') s -= 6; }
  else if (e.kind === 'band') s += 4;
  // After pain, move away from the bar and from the exact same movement.
  if (gentle) { if (e.kind === 'barbell') s -= 8; if (e.pattern === orig.pattern) s -= 3; if (e.kind === 'machine') s += 2; }
  return s;
}

/** Best stand-ins first. Everything returned works the same main muscle and can be done where you are. */
export function alternatives(id: string, place: Place, p: Profile, today: string, not: string[] = [], gentle = false): Exercise[] {
  const o = exercise(id);
  return EXERCISES.filter((e) => e.id !== id && !not.includes(e.id) && canDo(e, place, p) && !isAvoided(e.id, p, today))
    .map((e) => ({ e, s: score(o, e, place, gentle) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.e);
}

export const swapKey = (place: Place, id: string) => `${place}:${id}`;

export function resolve(id: string, place: Place, p: Profile, today: string, used: string[] = []): Exercise | null {
  const pick = p.swaps[swapKey(place, id)];
  const chosen = pick ? findExercise(pick) : undefined;
  const ok = (e?: Exercise) => !!e && canDo(e, place, p) && !isAvoided(e.id, p, today) && !used.includes(e.id);
  if (ok(chosen)) return chosen!;
  const o = exercise(id);
  if (ok(o)) return o;
  return alternatives(id, place, p, today, used)[0] ?? null;
}

export interface ReadySlot extends PlanSlot { from: string }

/** Turns a plan day into what you'll do today: where you are, how you feel, what's off-limits. */
export function buildDay(day: PlanDay, place: Place, energy: 1 | 2 | 3, p: Profile, today: string): ReadySlot[] {
  const out: ReadySlot[] = [];
  const used: string[] = [];
  let src = day.slots;
  if (place === 'lazy') {
    // Five exercises, one per movement, biggest first.
    const seen = new Set<string>();
    src = src.filter((s) => { const k = exercise(s.ex).pattern; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 5);
  }
  const lighter = !!p.lighterUntil && p.lighterUntil > today;
  for (const s of src) {
    const e = resolve(s.ex, place, p, today, used);
    if (!e) continue;
    used.push(e.id);
    const o = exercise(s.ex);
    let { sets, lo, hi, rest } = s;
    if (e.kind === 'time' && o.kind !== 'time') { lo = 20; hi = 60; rest = 45; }
    else if (e.kind !== 'time' && o.kind === 'time') { lo = 10; hi = 15; rest = 45; }
    else if ((e.kind === 'band' || e.kind === 'bodyweight') && o.kind !== e.kind && lo < 10) { lo = 10; hi = 20; rest = Math.min(rest, 75); }
    if (place === 'lazy') { sets = 2; rest = 45; }
    else if (lighter) sets = Math.max(1, Math.ceil(sets / 2));
    else if (energy === 1) sets = Math.max(2, sets - 1);
    out.push({ ex: e.id, from: s.ex, sets, lo, hi, rest });
  }
  return out;
}
