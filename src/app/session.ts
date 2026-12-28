import { counts } from '../core/amount';
import { looking } from './desk';
import { addDays, dayKey } from '../core/dates';
import { exercise } from '../core/exercises';
import { ALL_EQUIPMENT } from '../core/equipment';
import { defaultSlot, plan, type PlanSlot } from '../core/plans';
import { historyOf, suggest, type Suggestion } from '../core/progress';
import { lastSessionDay, nextPlanDay } from '../core/stats';
import { howFor } from '../core/ladder';
import { bandLadder, isPack } from '../core/loads';
import { buildDay, isLightKit, onlyNeeds, refit, swapKey, type ReadySlot } from '../core/swap';
import { isHome, type Place, type Session, type SetLog, type SlotLog } from '../core/types';
import { local } from './platform';
import { restOver, restStart, restStop } from './notifier';
import { restDone, wakeSound } from './sound';
import { put, setProfile, state, uid } from './store';
import { syncNow } from './sync';

const today = () => dayKey();

export function adviceFor(exId: string, lo: number, hi: number, ignore?: Session): Suggestion {
  const s = state();
  return suggest(exId, lo, hi, historyOf(exId, s.sessions, ignore), s.profile, today(), lastSessionDay(s.sessions));
}
const blankSets = (exId: string, n: number, a: Suggestion): SetLog[] => {
  const e = exercise(exId), key = counts(e).key, s = state();
  // Weight and band: the same band as last time, or your lightest to start with.
  if (e.plusBand) { const was = historyOf(exId, s.sessions)[0]?.log.sets.find((x) => x.band)?.band, l = bandLadder(s.profile.bands); a = { ...a, band: was ?? l[e.pattern === 'squat' || e.pattern === 'hinge' || e.pattern === 'glute' ? Math.min(2, l.length - 1) : 0] }; }
  // Carries and sleds: the weight from last time, unless there's advice to change it.
  if (e.loaded && a.kg === undefined) a = { ...a, kg: historyOf(exId, s.sessions)[0]?.log.sets.find((x) => x.kg)?.kg };
  return Array.from({ length: n }, () => ({ done: false, ...(a.kg !== undefined ? { kg: a.kg } : {}), ...(a.band ? { band: a.band } : {}), [key]: a.target }));
};
const makeSlot = (r: ReadySlot): SlotLog => ({ slot: r.from, exercise: r.ex, lo: r.lo, hi: r.hi, rest: r.rest, ...(r.how ? { how: r.how } : {}), sets: blankSets(r.ex, r.sets, adviceFor(r.ex, r.lo, r.hi)) });

export function readyDay(place: Place, energy: 1 | 2 | 3, dayId?: string) {
  const s = state(), pl = plan(s.profile.plan);
  const day = pl.list.find((d) => d.id === dayId) ?? nextPlanDay(s.profile, s.sessions);
  return { day, slots: buildDay(day, place, energy, s.profile, today()) };
}
function open(place: Place, energy: 1 | 2 | 3, about: { plan: string; planDay: string; name: string }, slots: SlotLog[], length: 1 | 2 | 3 = energy) {
  wakeSound();
  const now = Date.now();
  put('checkin:' + today(), 'checkin', { day: today(), place, energy: length });
  put(uid(), 'session', { day: today(), start: now, status: 'active', light: !!state().profile.lighterUntil && state().profile.lighterUntil! > today(), ...about, place, energy, slots, lastTouch: now });
}
const light = (place: Place, ex: string) => { const e = exercise(ex); return isHome(place) && isLightKit(e) ? howFor(e) : undefined; };
/** A workout that isn't from a plan: empty, built for you, or one you've done before. */
export function startFree(place: Place, name: string, slots: PlanSlot[]): void {
  if (state().active) return;
  // Your own workout has no length, so today's choice stays whatever it was.
  const s = state();
  open(place, 2, { plan: '', planDay: '', name }, slots.map((x) => makeSlot({ ...x, from: x.ex, how: light(place, x.ex) })), s.get('checkin', 'checkin:' + today())?.energy ?? s.profile.length ?? 2);
}
/** Does an old workout again with the kit you've got now, whatever you had that day. Says what changed. */
export function repeatSession(s: Session, place: Place, name: string): string | null {
  const r = refit(s.slots.map((l) => ({ ex: l.exercise, sets: l.planned ?? l.sets.length, lo: l.lo, hi: l.hi, rest: l.rest })), place, state().profile, today());
  if (!r.slots.length) return null;
  startFree(place, name, r.slots);
  return r.swapped || r.dropped ? `${[r.swapped && `${r.swapped} swapped`, r.dropped && `${r.dropped} left out`].filter(Boolean).join(', ')} to fit your kit` : '';
}
export function startSession(place: Place, energy: 1 | 2 | 3, dayId?: string): void {
  const s = state();
  if (s.active) return;
  const { day, slots } = readyDay(place, energy, dayId);
  open(place, energy, { plan: plan(s.profile.plan).id, planDay: day.id, name: day.name }, slots.map(makeSlot));
}
function edit(f: (s: Session) => Session) {
  const a = state().active;
  if (!a) return;
  const { id, updatedAt: _u, ...data } = a as typeof a & { updatedAt: number };
  put(id, 'session', { ...f(data as Session), lastTouch: Date.now() });
}
const editSlot = (i: number, f: (l: SlotLog) => SlotLog) => edit((s) => ({ ...s, slots: s.slots.map((l, k) => (k === i ? f(l) : l)) }));

/** Changing a weight or band carries down to the sets you haven't done yet. */
export function changeSet(i: number, n: number, x: Partial<SetLog>) {
  editSlot(i, (l) => ({ ...l, sets: l.sets.map((s, k) => (k === n ? { ...s, ...x } : k > n && !s.done && ('kg' in x || 'band' in x) ? { ...s, ...('kg' in x ? { kg: x.kg } : {}), ...('band' in x ? { band: x.band } : {}) } : s)) }));
}
export function tickSet(i: number, n: number) {
  wakeSound();
  const a = state().active;
  const l = a?.slots[i], s = l?.sets[n];
  if (!a || !l || !s) return;
  const done = !s.done;
  changeSet(i, n, { done, at: done ? Date.now() : undefined, ...(done ? {} : { rir: undefined }) });
  if (!done) { stopRest(); return; }
  const after = state().active!;
  const more = l.sets.some((x, k) => k !== n && !x.done);
  const nextUp = more ? l : after.slots.find((x) => !x.skipped && x.sets.some((y) => !y.done));
  if (nextUp) startRest(l.rest, more ? `${exercise(l.exercise).name}, set ${l.sets.filter((x) => x.done).length + 2} of ${l.sets.length}` : `Next: ${exercise(nextUp.exercise).name}`);
  else stopRest();
}
export const addSet = (i: number) => editSlot(i, (l) => { const last = l.sets[l.sets.length - 1]; return { ...l, sets: [...l.sets, { ...last, done: false, rir: undefined, at: undefined }] }; });
export const removeSet = (i: number) => editSlot(i, (l) => (l.sets.length > 1 ? { ...l, sets: l.sets.slice(0, -1) } : l));
export const skipSlot = (i: number, skipped: boolean) => editSlot(i, (l) => ({ ...l, skipped }));

/** Uses the reps and rest from last time you did it, so adding a favourite needs no setting up. */
export function usualSlot(exId: string): PlanSlot {
  const base = defaultSlot(exercise(exId)), last = historyOf(exId, state().sessions)[0]?.log;
  return last ? { ex: exId, sets: Math.max(1, last.sets.length), lo: last.lo, hi: last.hi, rest: last.rest } : base;
}
export const addExercise = (exId: string) => edit((s) => ({ ...s, slots: [...s.slots, makeSlot({ ...usualSlot(exId), from: exId })] }));
export const moveSlot = (i: number, by: 1 | -1) => edit((s) => { const l = [...s.slots], j = i + by; if (j < 0 || j >= l.length) return s; [l[i], l[j]] = [l[j], l[i]]; return { ...s, slots: l }; });
/** Takes an exercise out, and hands back a way to undo it. */
export function dropSlot(i: number): () => void {
  const was = state().active?.slots[i];
  edit((s) => ({ ...s, slots: s.slots.filter((_, k) => k !== i) }));
  return () => { if (was) edit((s) => ({ ...s, slots: [...s.slots.slice(0, i), was, ...s.slots.slice(i)] })); };
}
export function setRange(i: number, x: Partial<Pick<SlotLog, 'lo' | 'hi' | 'rest'>>) {
  editSlot(i, (l) => {
    const n = { ...l, ...x };
    if (n.lo > n.hi) { if ('lo' in x) n.hi = n.lo; else n.lo = n.hi; }
    const a = adviceFor(l.exercise, n.lo, n.hi, state().active ?? undefined), key = counts(exercise(l.exercise)).key;
    return { ...n, sets: l.sets.map((s) => (s.done || !('lo' in x || 'hi' in x) ? s : { ...s, [key]: a.target })) };
  });
}
export const nameSession = (name: string) => edit((s) => ({ ...s, name }));

const rest2weeks = (id: string) => { const { avoid } = state().profile; setProfile({ avoid: { ...avoid, [id]: addDays(today(), 14) } }); };
/** It hurts, so leave it: out of this workout, and out of the ones you're given for two weeks. Returns a way to undo it. */
export function skipHurt(i: number): () => void {
  const a = state().active, l = a?.slots[i];
  if (!l) return () => {};
  const was = state().profile.avoid;
  stopRest(); skipSlot(i, true); rest2weeks(l.exercise);
  return () => { skipSlot(i, false); setProfile({ avoid: was }); };
}
export type Why = 'taken' | 'missing' | 'hurts' | 'fancy';
/** Swaps an exercise. Finished sets of the old one stay in your log. */
export function swapSlot(i: number, to: string, why: Why): string | undefined {
  const st = state(), a = st.active;
  if (!a) return;
  const l = a.slots[i], from = exercise(l.exercise), e = exercise(to);
  let { lo, hi, rest } = l;
  if (e.range) [lo, hi] = e.range;
  else if (e.kind === 'time' && from.kind !== 'time') { lo = 20; hi = 60; } else if (from.kind === 'time' && e.kind !== 'time') { lo = 10; hi = 15; }
  else if (isLightKit(e) && !(isPack(e) && isPack(from)) && lo < 10) { lo = 10; hi = 20; rest = Math.min(rest, 75); }
  const done = l.sets.filter((s) => s.done);
  const left = Math.max(1, l.sets.length - done.length);
  const fresh: SlotLog = { slot: l.slot, exercise: to, lo, hi, rest, reason: why, how: light(a.place, to), sets: blankSets(to, left, adviceFor(to, lo, hi)) };
  edit((s) => ({ ...s, slots: s.slots.flatMap((x, k) => (k !== i ? [x] : done.length ? [{ ...x, sets: done }, fresh] : [fresh])) }));
  if (why === 'hurts') rest2weeks(l.exercise);
  // "Not here" means this gym never has it, so remember. "Taken" is only today.
  if (why === 'missing') {
    const kit = a.place === 'gym' ? onlyNeeds(from) : null, g = st.profile.gym;
    setProfile({ swaps: { ...st.profile.swaps, [swapKey(a.place, l.slot)]: to }, ...(kit && !g.missing.includes(kit) ? { gym: { ...g, missing: [...g.missing, kit] } } : {}) });
    return kit ? ALL_EQUIPMENT.find((x) => x.id === kit)!.name : undefined;
  }
}
export const noteSlot = (i: number, note: string) => editSlot(i, (l) => ({ ...l, note: note || undefined }));
export function noteSession(id: string, note: string) { const s = state().get('session', id); if (s) put(id, 'session', { ...s, note: note || undefined }); }
export function setMood(which: 'moodBefore' | 'moodAfter', v: number, id?: string) {
  if (!id) return edit((s) => ({ ...s, [which]: v }));
  const s = state().get('session', id);
  if (s) put(id, 'session', { ...s, [which]: v });
}
/** Unfinished sets are dropped. Returns the finished session's id, or null if nothing was logged. */
export function finishSession(): string | null {
  const a = state().active;
  stopRest();
  if (!a) return null;
  const slots = a.slots.map((l) => { const done = l.sets.filter((s) => s.done); return { ...l, sets: done, ...(done.length < l.sets.length ? { planned: l.sets.length } : {}) }; }).filter((l) => l.sets.length);
  if (!slots.length) return null;
  const last = Math.max(...slots.flatMap((l) => l.sets.map((s) => s.at ?? 0)));
  // If it was left open for hours, end it at the last set rather than now.
  const end = last && Date.now() - last > 45 * 60_000 ? last : Date.now();
  edit((s) => ({ ...s, slots, status: 'done', end }));
  void syncNow();
  return a.id;
}

// ── Rest timer: kept outside the interface so it survives moving between screens and reloads.
export interface Rest { ends: number; total: number; next: string }
let rest: Rest | null = local.get<Rest | null>('rest', null);
if (rest && rest.ends < Date.now()) rest = null;
let tm: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();
export const onRest = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const getRest = () => rest;
function setRest(r: Rest | null) { rest = r; local.set('rest', r); subs.forEach((f) => f()); arm(); }
function arm() {
  clearTimeout(tm);
  if (!rest) return;
  tm = setTimeout(() => {
    const r = rest;
    if (!r) return;
    if (Date.now() < r.ends - 50) return arm();
    // Looking at the app: beep and drop the notification that's a second behind. Otherwise let it ring.
    if (looking()) { void restStop(); restDone(); } else restOver(r.next);
    setRest(null);
  }, Math.max(0, rest.ends - Date.now()));
}
arm();
export function startRest(secs: number, next: string) { const r = { ends: Date.now() + secs * 1000, total: secs, next }; setRest(r); void restStart(r.ends, next); }
export function addRest(secs: number) { if (rest) { const r = { ...rest, ends: rest.ends + secs * 1000, total: rest.total + secs }; setRest(r); void restStart(r.ends, r.next); } }
export function stopRest() { if (rest) { setRest(null); void restStop(); } }
