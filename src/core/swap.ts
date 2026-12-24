import { ALL_EQUIPMENT, HOUSE_USUAL } from './equipment';
import { allExercises, exercise, findExercise, isDeleted } from './exercises';
import { BAND, BODY, howFor, MIX, rungs } from './ladder';
import { isPack } from './loads';
import type { PlanDay, PlanSlot } from './plans';
import type { Exercise, Gym, Muscle, Pattern, Place, Profile } from './types';

const NEAR: Partial<Record<Pattern, Partial<Record<Pattern, number>>>> = {
  hpush: { ipush: 6, fly: 4, vpush: 2 }, ipush: { hpush: 6, vpush: 4, fly: 4 }, fly: { hpush: 5, ipush: 5 }, vpush: { ipush: 5, lateral: 3 },
  lateral: { vpush: 4 }, hpull: { vpull: 4, reardelt: 2 }, vpull: { hpull: 4 }, reardelt: { hpull: 4 },
  squat: { lunge: 6, legext: 4 }, lunge: { squat: 6, legext: 3 }, legext: { squat: 5, lunge: 4 },
  hinge: { legcurl: 4, glute: 5, backext: 5 }, legcurl: { hinge: 5, glute: 2 }, glute: { hinge: 5, lunge: 3 }, backext: { hinge: 5 },
  triceps: { hpush: 2 }, grip: { carry: 7 }, carry: { grip: 7 },
  shrug: { hpull: 2 }, adduct: { squat: 2, lunge: 3 }, abduct: { glute: 6, lunge: 2 }, side: { abs: 5, carry: 3 }, abs: { side: 4 }, power: { hinge: 5, squat: 4, lunge: 3 },
};

export const isAvoided = (id: string, p: Profile, today: string) => !!p.avoid[id] && p.avoid[id] > today;

const KNOWN = new Set(ALL_EQUIPMENT.map((e) => e.id));
/** A gym has everything on the list except what's been taken off it. */
export const inGym = (id: string, g: Gym) => (KNOWN.has(id) ? !g.missing.includes(id) : g.extra.some((x) => x.id === id));
/** The one machine an exercise can't do without, if there is exactly one. */
export const onlyNeeds = (e: Exercise): string | null => (e.needs.length === 1 && e.needs[0].length === 1 && KNOWN.has(e.needs[0][0]) ? e.needs[0][0] : null);
export const hidden = (id: string, p: Profile) => !!p.prefs[id]?.hide;

/** Around the house: a rucksack, a table and so on. Only counts when you're not at the gym. */
export const inHouse = (id: string, p: Pick<Profile, 'house'>) => (p.house ?? HOUSE_USUAL).includes(id);
export function canDo(e: Exercise, place: Place, p: Profile): boolean {
  if (place === 'lazy') return !!e.lazy;
  // Weights with bands are for when you've said you want both.
  if (place === 'gym' && e.plusBand) return false;
  const home = place !== 'gym', kit = place === 'gym' || place === 'mix', bands = place !== 'none';
  const have = (x: string) => (x === 'loop' ? bands : x === 'anchor' ? home && bands && p.hasAnchor : (home && inHouse(x, p)) || (kit && inGym(x, p.gym)));
  return e.needs.some((n) => n.every(have));
}

function score(orig: Exercise, e: Exercise, place: Place, gentle: boolean): number {
  const shared = orig.primary.filter((m) => e.primary.includes(m)).length;
  if (!shared) return -1;
  let s = (e.pattern === orig.pattern ? 10 : NEAR[orig.pattern]?.[e.pattern] ?? 0) + shared * 3 + (e.primary[0] === orig.primary[0] ? 3 : 0);
  if (e.kind === orig.kind) s += 2;
  if (e.sides === orig.sides) s += 0.5;
  if (place === 'none') { if (e.lazy && !e.sides) s += 1; }
  else if (place === 'mix') { if (isPack(e) || (e.kind === 'bodyweight' && orig.kind !== 'bodyweight')) s -= 5; if (e.plusBand) s += 1; }
  else if (place === 'gym') { if (e.kind === 'band') s -= 7; if (e.kind === 'bodyweight' && orig.kind !== 'bodyweight') s -= 6; }
  else if (e.kind === 'band') s += 4;
  // After pain, move away from the bar and from the exact same movement.
  if (gentle) { if (e.kind === 'barbell') s -= 8; if (e.pattern === orig.pattern) s -= 3; if (e.kind === 'machine') s += 2; }
  return s;
}

/** Something heavy of your own with no kit written down. It can't be assumed to be in the house. */
const needsMore = (e: Exercise) => !!e.own && !e.needs.some((n) => n.length) && (e.loaded || ['barbell', 'dumbbell', 'machine'].includes(e.kind));
/** Best stand-ins first. Everything returned works the same main muscle and can be done where you are. */
export function alternatives(id: string, place: Place, p: Profile, today: string, not: string[] = [], gentle = false): Exercise[] {
  const o = exercise(id);
  return allExercises().filter((e) => e.id !== id && !not.includes(e.id) && canDo(e, place, p) && !isAvoided(e.id, p, today) && !hidden(e.id, p) && !((place === 'none' || place === 'bands') && needsMore(e)))
    .map((e) => { const s = score(o, e, place, gentle); return { e, s: s > 0 ? s + (p.prefs[e.id]?.fav ? 4 : 0) : s }; }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.e);
}

export const swapKey = (place: Place, id: string) => `${place}:${id}`;

export function resolve(id: string, place: Place, p: Profile, today: string, used: string[] = []): Exercise | null {
  const pick = p.swaps[swapKey(place, id)];
  const chosen = pick ? findExercise(pick) : undefined;
  const ok = (e?: Exercise) => !!e && !isDeleted(e.id) && canDo(e, place, p) && !isAvoided(e.id, p, today) && !hidden(e.id, p) && !used.includes(e.id);
  if (ok(chosen)) return chosen!;
  const o = exercise(id);
  if (ok(o)) return o;
  const first = (ids: string[]) => ids.map(findExercise).find(ok);
  if (place === 'mix') {
    // Real kit for the same movement, then bands, then whatever's in the house.
    const kit = alternatives(id, place, p, today, used).find((e) => e.pattern === o.pattern && !['band', 'bodyweight', 'time'].includes(e.kind) && !isPack(e) && !e.plusBand);
    if (kit) return kit;
  }
  if (place === 'mix' || place === 'bands' || place === 'none') {
    const e = first([...(place === 'none' ? [] : rungs(BAND, o.pattern, p.level)), ...rungs(BODY, o.pattern, p.level)]);
    if (e) return e;
  }
  return alternatives(id, place, p, today, used)[0] ?? null;
}

export interface ReadySlot extends PlanSlot { from: string; how?: string }
/** Light enough that the plan's low reps would be too easy. */
export const isLightKit = (e: Exercise) => e.kind === 'band' || e.kind === 'bodyweight' || isPack(e);

/** Quick keeps the fewest exercises that still hit every main muscle of the day, biggest first, and never under four. */
function quick(src: ReadySlot[]): ReadySlot[] {
  const left = new Set(src.flatMap((s) => exercise(s.ex).primary)), keep = new Set<ReadySlot>(src.slice(0, 1));
  const hit = (s: ReadySlot) => exercise(s.ex).primary.filter((m) => left.has(m)).length;
  keep.forEach((s) => exercise(s.ex).primary.forEach((m) => left.delete(m)));
  while (keep.size < 5 && keep.size < src.length) {
    const rest = src.filter((s) => !keep.has(s)), best = rest.reduce((a, s) => (hit(s) > hit(a) ? s : a));
    if (!hit(best) && keep.size >= 4) break;
    keep.add(best); exercise(best.ex).primary.forEach((m) => left.delete(m));
  }
  return src.filter((s) => keep.has(s)).map((s, i) => ({ ...s, sets: i ? 2 : Math.min(3, s.sets), rest: Math.min(s.rest, i ? 60 : 120) }));
}
/** Long adds two exercises, for whichever of the day's muscles got the least. */
function extras(out: ReadySlot[], place: Place, p: Profile, today: string): ReadySlot[] {
  const sets = weeklySets([out], 1), main = [...new Set(out.flatMap((s) => exercise(s.ex).primary))].sort((a, b) => (sets[a] ?? 0) - (sets[b] ?? 0));
  const used = out.map((s) => s.ex), add: ReadySlot[] = [], done = new Set(out.map((s) => exercise(s.ex).pattern));
  for (const m of main) {
    if (add.length === 2) break;
    const like = out.find((s) => exercise(s.ex).primary[0] === m) ?? out.find((s) => exercise(s.ex).primary.includes(m))!;
    // Small, simple and different from what you've done: a fly after pressing, not a third press.
    const cost = (x: Exercise) => x.secondary.length * 2 + (done.has(x.pattern) ? 3 : 0) + (x.pattern === 'power' ? 9 : 0) + (x.own ? 2 : 0);
    const e = alternatives(like.ex, place, p, today, used).filter((x) => x.primary[0] === m).map((x, i) => ({ x, c: cost(x) + i * 0.3 })).sort((a, b) => a.c - b.c)[0]?.x;
    if (!e) continue;
    done.add(e.pattern);
    used.push(e.id);
    const timed = e.kind === 'time', [lo, hi] = e.range ?? (timed ? [20, 45] : [10, 15]);
    add.push({ ex: e.id, from: e.id, sets: 3, lo, hi, rest: timed ? 45 : 60 });
  }
  return add;
}
/** Turns a plan day into what you'll do today: where you are, how much you want to do (1 quick, 2 normal, 3 long), what's off-limits. */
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
  for (const [i, s] of src.entries()) {
    let e = resolve(s.ex, place, p, today, used);
    if (!e) continue;
    // Mixing: every other exercise brings the band in, and the first stays a plain heavy lift.
    if (place === 'mix' && i % 2 === 1 && !p.swaps[swapKey(place, s.ex)] && e.kind !== 'band') {
      const was = e, both = rungs(MIX, exercise(s.ex).pattern).map(findExercise).filter((x): x is Exercise => !!x && canDo(x, place, p) && !isAvoided(x.id, p, today) && !hidden(x.id, p) && !used.includes(x.id));
      e = both.find((x) => x.plusBand && x.kind === was.kind) ?? both[0] ?? e;
    }
    used.push(e.id);
    const o = exercise(s.ex);
    let { sets, lo, hi, rest } = s;
    if (e.range && e.id !== o.id) { [lo, hi] = e.range; rest = Math.min(rest, 90); }
    else if (e.kind === 'time' && o.kind !== 'time') { lo = 20; hi = 60; rest = 45; }
    else if (e.kind !== 'time' && o.kind === 'time') { lo = 10; hi = 15; rest = 45; }
    else if (isLightKit(e) && e.id !== o.id && !(o.kind === e.kind && !isPack(e)) && lo < 10) { lo = 10; hi = 20; rest = Math.min(rest, 75); }
    if (place === 'lazy') { sets = 2; rest = 45; }
    else if (lighter) sets = Math.max(1, Math.ceil(sets / 2));
    else if (energy === 3 && out.length < 2) sets = Math.min(5, sets + 1);
    const how = (place === 'none' || place === 'bands') && !lighter && isLightKit(e) ? howFor(e) : undefined;
    out.push({ ex: e.id, from: s.ex, sets, lo, hi, rest, ...(how ? { how } : {}) });
  }
  // A lighter week stays light, whatever you ask for.
  if (place === 'lazy' || !out.length) return out;
  if (energy === 1) return lighter ? quick(out).map((s) => ({ ...s, sets: Math.min(2, s.sets) })) : quick(out);
  return energy === 3 && !lighter ? [...out, ...extras(out, place, p, today)] : out;
}
/** Hard sets a week for each muscle if you train this often, going round the plan's days in turn. */
export function weeklySets(days: PlanSlot[][], perWeek: number): Partial<Record<Muscle, number>> {
  const c: Partial<Record<Muscle, number>> = {}, k = perWeek / Math.max(1, days.length);
  for (const s of days.flat()) { const e = exercise(s.ex); e.primary.forEach((m) => { c[m] = (c[m] ?? 0) + s.sets * k; }); e.secondary.forEach((m) => { c[m] = (c[m] ?? 0) + (s.sets * k) / 2; }); }
  return c;
}
