import type { Body, Cardio, Session } from './types';

/**
 * Rough calories for training, from the published averages in the 2024 Adult Compendium of Physical Activities
 * (pacompendium.com). One MET is sitting still, so only what's above 1 is counted: this is what the training added.
 * It can easily be out by a third for any one person, so it's always shown as "about" and never added to a food target.
 */
/** Easy, steady, hard. */
const METS: Record<string, [number, number, number]> = {
  run: [8, 9.3, 11], treadmill: [8, 9.3, 11], walk: [3, 3.8, 4.8], cycle: [5.8, 8, 10], bike: [4, 6.8, 8.8], airbike: [4.3, 6.8, 8.8], rower: [5, 7.3, 11], elliptical: [4, 5, 9], stairs: [6, 9.3, 9.3], skierg: [6, 8, 10.5],
  swim: [5, 5.8, 9.8], skipping: [9, 11, 11], class: [5, 7.3, 7.8], football: [6, 7, 9.5], boxing: [5.8, 7.8, 9.3], climb: [5, 5.8, 8], hike: [4.5, 6, 7.3], yoga: [2.3, 2.3, 4],
};
/** Something typed in by hand, that isn't on the list. */
const OTHER: [number, number, number] = [3, 5, 7];
/** "Resistance training, multiple exercises, 8-15 reps", and bodyweight or light-kit work. */
const LIFTING = 3.5, LIGHT = 3;
const LONGEST = 180;

const net = (met: number, kg: number, mins: number) => Math.max(0, met - 1) * kg * (mins / 60);
export const cardioBurn = (c: Pick<Cardio, 'what' | 'mins' | 'effort' | 'kcal'>, kg: number | null): number | null =>
  // A figure off the machine or a watch beats an estimate.
  c.kcal ? c.kcal : kg ? net((METS[c.what] ?? OTHER)[(c.effort ?? 2) - 1], kg, c.mins) : null;
export const sessionMins = (s: Pick<Session, 'start' | 'end'>) => Math.min(LONGEST, Math.max(0, ((s.end ?? s.start) - s.start) / 60_000));
export const sessionBurn = (s: Pick<Session, 'start' | 'end' | 'place'>, kg: number | null): number | null =>
  kg ? net(s.place === 'gym' || s.place === 'mix' ? LIFTING : LIGHT, kg, sessionMins(s)) : null;

/** What you weighed around a day: the last weigh-in up to it, or the first one after. Null if you've never weighed in. */
export function weightOn(body: Body[]): (day: string) => number | null {
  const w = body.filter((b) => b.kg).sort((a, b) => (a.day < b.day ? -1 : 1));
  return (day) => (w.filter((b) => b.day <= day).pop() ?? w[0])?.kg ?? null;
}
/** Training calories by day. Workouts and cardio together. */
export function burnByDay(sessions: Session[], cardio: Cardio[], body: Body[]): Map<string, number> {
  const out = new Map<string, number>(), kg = weightOn(body), add = (d: string, v: number | null) => { if (v) out.set(d, (out.get(d) ?? 0) + v); };
  for (const s of sessions) if (s.status === 'done') add(s.day, sessionBurn(s, kg(s.day)));
  for (const c of cardio) add(c.day, cardioBurn(c, kg(c.day)));
  return out;
}
/** To the nearest ten: anything finer would be pretending. */
export const about = (v: number) => Math.round(v / 10) * 10;
