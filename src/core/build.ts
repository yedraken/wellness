import { allExercises } from './exercises';
import { defaultSlot, estMinutes, type PlanSlot } from './plans';
import type { Recovery } from './recover';
import { canDo, hidden, isAvoided, variantGroup } from './swap';
import { BAND, BODY, rungs } from './ladder';
import { isPack } from './loads';
import { isHome, MUSCLES, PATTERNS, type Exercise, type Muscle, type Place, type Profile, type Session } from './types';

export const SPLITS: { id: string; name: string; muscles: Muscle[] }[] = [
  { id: 'full', name: 'Whole body', muscles: ['quads', 'chest', 'upperback', 'hamstrings', 'shoulders', 'lats', 'abs'] },
  { id: 'upper', name: 'Upper body', muscles: ['chest', 'upperback', 'lats', 'shoulders', 'biceps', 'triceps'] },
  { id: 'lower', name: 'Legs and bum', muscles: ['quads', 'hamstrings', 'glutes', 'calves', 'adductors'] },
  { id: 'push', name: 'Push', muscles: ['chest', 'shoulders', 'triceps'] },
  { id: 'pull', name: 'Pull', muscles: ['lats', 'upperback', 'biceps', 'reardelts'] },
  { id: 'chestback', name: 'Chest and back', muscles: ['chest', 'upperback', 'lats'] },
  { id: 'shoulders', name: 'Shoulders', muscles: ['shoulders', 'reardelts', 'traps'] },
  { id: 'glutes', name: 'Glutes', muscles: ['glutes', 'hamstrings', 'adductors'] },
  { id: 'arms', name: 'Arms', muscles: ['biceps', 'triceps', 'forearms'] },
  { id: 'core', name: 'Abs and back', muscles: ['abs', 'obliques', 'lowerback'] },
];
const BIG = new Set(['squat', 'hinge', 'hpush', 'ipush', 'vpush', 'hpull', 'vpull']);
const ORDER = ['power', 'squat', 'hinge', 'hpush', 'vpull', 'ipush', 'hpull', 'vpush', 'lunge', 'glute'];

/** The big muscles that are furthest along in recovering, for when you'd rather not choose. */
export function readiest(r: Record<Muscle, Recovery>, n = 4): Muscle[] {
  const main: Muscle[] = ['chest', 'upperback', 'lats', 'quads', 'hamstrings', 'glutes', 'shoulders', 'biceps', 'triceps', 'abs'];
  return [...main].sort((a, b) => r[b].pct - r[a].pct || (r[a].last ?? 0) - (r[b].last ?? 0)).slice(0, n);
}

/**
 * Builds a workout from the kit you have: biggest movements first, no movement twice in a row, things you
 * like and haven't just done ranked higher. `turn` gives a different one each time you ask.
 */
export function buildWorkout(muscles: Muscle[], minutes: number, place: Place, p: Profile, sessions: Session[], today: string, turn = 0): PlanSlot[] {
  const recent = sessions.filter((s) => s.status === 'done').sort((a, b) => b.start - a.start).slice(0, 12);
  const known = new Map<string, number>();
  recent.forEach((s, i) => s.slots.forEach((l) => { if (!known.has(l.exercise)) known.set(l.exercise, i); }));
  const usable = allExercises().filter((e) => canDo(e, place, p) && !isAvoided(e.id, p, today) && !hidden(e.id, p));
  // With little kit, the hand-picked ones come first.
  const good = new Set(isHome(place) ? PATTERNS.flatMap((x) => [...rungs(BODY, x.id, p.level), ...(place === 'bands' ? rungs(BAND, x.id, p.level) : [])]) : []);
  const jitter = (id: string) => { let h = turn * 7919 + 17; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h % 100) / 100; };
  const out: PlanSlot[] = [], used = new Set<string>(), pats = new Map<string, number>();
  const variants = new Set<string | number>();
  const hit = new Map<Muscle, number>();
  const score = (e: Exercise, m: Muscle) => {
    if (used.has(e.id) || !e.primary.includes(m)) return -1e9;
    const ago = known.get(e.id);
    return (variants.has(variantGroup(e)) ? -24 : 0) + (e.primary[0] === m ? 6 : 0) + (BIG.has(e.pattern) && !hit.get(m) ? 6 : 0) + (e.kind === 'time' ? -3 : 0) + (e.kind !== 'band' ? 0 : place === 'gym' ? -40 : place === 'mix' ? 1 : 4) + (e.plusBand ? 3 : 0) + (place === 'mix' && isPack(e) ? -12 : 0) + (place === 'mix' && e.kind === 'bodyweight' ? -3 : 0) + (good.has(e.id) ? 6 : 0) + (place === 'gym' && e.kind === 'bodyweight' ? -3 : 0)
      + (p.prefs[e.id]?.fav ? 7 : 0) + (ago === undefined ? 0 : ago < 1 ? -4 : 3) - (pats.get(e.pattern) ?? 0) * 6 - e.primary.filter((x) => !muscles.includes(x)).length * 2 + jitter(e.id) * (turn ? 9 : 1.5) - (e.note ? 1 : 0) - (e.pattern === 'power' ? 5 : 0);
  };
  const queue = MUSCLES.map((m) => m.id).filter((m) => muscles.includes(m)).sort((a, b) => muscles.indexOf(a) - muscles.indexOf(b));
  for (let round = 0; round < 6 && queue.length; round++) {
    for (const m of [...queue]) {
      if ((hit.get(m) ?? 0) > round) continue;
      const best = usable.map((e) => ({ e, s: score(e, m) })).filter((x) => x.s > -1e8).sort((a, b) => b.s - a.s || (a.e.id < b.e.id ? -1 : 1))[0];
      if (!best) { queue.splice(queue.indexOf(m), 1); continue; }
      const slot = { ...defaultSlot(best.e), ...(place === 'lazy' ? { sets: 2, rest: 45 } : {}) };
      if (out.length >= 2 && estMinutes([...out, slot]) > minutes) return order(out);
      out.push(slot); used.add(best.e.id); variants.add(variantGroup(best.e)); pats.set(best.e.pattern, (pats.get(best.e.pattern) ?? 0) + 1);
      best.e.primary.forEach((x) => hit.set(x, (hit.get(x) ?? 0) + 1));
    }
  }
  return order(out);
}
function order(l: PlanSlot[]): PlanSlot[] {
  const at = (s: PlanSlot) => { const p = allExercises().find((e) => e.id === s.ex)!.pattern, i = ORDER.indexOf(p); return i < 0 ? 20 : i; };
  return [...l].sort((a, b) => at(a) - at(b));
}
