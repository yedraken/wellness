import { addDays } from './dates';
import type { Cardio, Muscle } from './types';

/** Kinds of cardio, the kit they need, and which muscles they leave tired (0 to 1 for each half hour). */
export interface CardioKind { id: string; name: string; needs?: string; far?: boolean; tires: Partial<Record<Muscle, number>> }
export const CARDIO_KINDS: CardioKind[] = [
  { id: 'run', name: 'Run', far: true, tires: { quads: 1, hamstrings: 0.7, calves: 1, glutes: 0.5 } },
  { id: 'treadmill', name: 'Treadmill', needs: 'treadmill', far: true, tires: { quads: 0.8, hamstrings: 0.5, calves: 0.9, glutes: 0.4 } },
  { id: 'walk', name: 'Walk', far: true, tires: {} },
  { id: 'cycle', name: 'Bike ride', far: true, tires: { quads: 0.8, glutes: 0.4 } },
  { id: 'bike', name: 'Exercise bike', needs: 'bike', far: true, tires: { quads: 0.8, glutes: 0.4 } },
  { id: 'airbike', name: 'Air bike', needs: 'airbike', tires: { quads: 0.9, shoulders: 0.5 } },
  { id: 'rower', name: 'Rowing machine', needs: 'rower', far: true, tires: { upperback: 0.8, lats: 0.7, quads: 0.7, lowerback: 0.5 } },
  { id: 'elliptical', name: 'Cross-trainer', needs: 'elliptical', far: true, tires: { quads: 0.4, glutes: 0.3 } },
  { id: 'stairs', name: 'Stair climber', needs: 'stairs', tires: { quads: 0.9, glutes: 0.8, calves: 0.6 } },
  { id: 'skierg', name: 'Ski machine', needs: 'skierg', far: true, tires: { lats: 0.8, triceps: 0.5, abs: 0.5 } },
  { id: 'swim', name: 'Swim', far: true, tires: { lats: 0.8, shoulders: 0.8, upperback: 0.5 } },
  { id: 'skipping', name: 'Skipping', tires: { calves: 1.2, forearms: 0.3 } },
  { id: 'class', name: 'Class', tires: { quads: 0.5, glutes: 0.5, shoulders: 0.4, abs: 0.5 } },
  { id: 'football', name: 'Football or another sport', far: true, tires: { quads: 0.8, hamstrings: 0.8, calves: 0.7, adductors: 0.6 } },
  { id: 'boxing', name: 'Boxing', tires: { shoulders: 1, triceps: 0.5, obliques: 0.6, calves: 0.4 } },
  { id: 'climb', name: 'Climbing', tires: { lats: 1, forearms: 1.3, biceps: 0.7, upperback: 0.6 } },
  { id: 'hike', name: 'Hike', far: true, tires: { quads: 0.5, glutes: 0.5, calves: 0.5 } },
  { id: 'yoga', name: 'Yoga or stretching', tires: {} },
];
/** What it leaves tired: what you said it worked, or else the usual for that kind. */
export const tiresOf = (c: Pick<Cardio, 'what' | 'main' | 'help'>): Partial<Record<Muscle, number>> =>
  c.main?.length || c.help?.length ? Object.fromEntries([...(c.help ?? []).map((m) => [m, 0.4]), ...(c.main ?? []).map((m) => [m, 1])]) : CARDIO_KINDS.find((k) => k.id === c.what)?.tires ?? {};
/** Anything typed in by hand is kept under its own name. */
export const cardioName = (what: string): string => CARDIO_KINDS.find((c) => c.id === what)?.name ?? what;
export const EFFORTS: { id: 1 | 2 | 3; name: string; hint: string }[] = [
  { id: 1, name: 'Easy', hint: 'You could sing' }, { id: 2, name: 'Steady', hint: 'You could talk, but not sing' }, { id: 3, name: 'Hard', hint: 'A few words at a time' },
];
/**
 * Minutes that count towards the 150 a week adults are advised to get (WHO, NHS). Hard minutes count
 * double, easy ones don't count. If you didn't say how hard it was, it's taken as steady.
 */
export const activeMinutes = (list: Cardio[], from: string): number => {
  const to = addDays(from, 7);
  return list.filter((c) => c.day >= from && c.day < to).reduce((a, c) => a + c.mins * (c.effort === 3 ? 2 : c.effort === 1 ? 0 : 1), 0);
};
export function pace(c: Pick<Cardio, 'mins' | 'km' | 'what'>): string | null {
  if (!c.km || !c.mins) return null;
  if (['cycle', 'bike'].includes(c.what)) return `${((c.km / c.mins) * 60).toFixed(1)} km/h`;
  const s = Math.round((c.mins * 60) / c.km / (['rower', 'skierg'].includes(c.what) ? 2 : c.what === 'swim' ? 10 : 1));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} per ${['rower', 'skierg'].includes(c.what) ? '500 m' : c.what === 'swim' ? '100 m' : 'km'}`;
}
