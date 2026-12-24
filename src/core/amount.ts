import { muscleName, type Exercise, type Muscle, type SetLog } from './types';

/** What a set of this counts: reps, seconds or metres. */
export interface Count { key: 'reps' | 'secs' | 'm'; unit: string; short: string; head: string; step: number }
const REPS: Count = { key: 'reps', unit: 'reps', short: '', head: 'Reps', step: 1 };
const SECS: Count = { key: 'secs', unit: 'seconds', short: ' s', head: 'Seconds', step: 5 };
const METRES: Count = { key: 'm', unit: 'metres', short: ' m', head: 'Metres', step: 5 };
export const counts = (e: Pick<Exercise, 'kind' | 'far'>): Count => (e.kind !== 'time' ? REPS : e.far ? METRES : SECS);
export const amount = (e: Pick<Exercise, 'kind' | 'far'>, s: SetLog): number => s[counts(e).key] ?? 0;
/** Something was logged, even if you've since changed what this exercise counts. */
export const logged = (s: SetLog): boolean => !!(s.reps || s.secs || s.m);
/** "Main: quads. Helping: calves." in words a sentence can hold. */
export const worksText = (e: Pick<Exercise, 'primary' | 'secondary'>): string => {
  const l = (x: Muscle[]) => x.map((m) => muscleName(m).toLowerCase()).join(', ');
  return e.primary.length ? `${l(e.primary)}${e.secondary.length ? `, helped by ${l(e.secondary)}` : ''}` : 'no muscles set';
};
