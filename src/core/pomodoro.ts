/** Works out what comes next in a study session. Pure, so it can be tested without a clock. */
export interface Rounds { focus: number; short: number; long: number; rounds: number; auto: boolean }
export const POMODOROS: { name: string; r: Omit<Rounds, 'auto'> }[] = [
  { name: 'Classic', r: { focus: 25, short: 5, long: 15, rounds: 4 } },
  { name: 'Short bursts', r: { focus: 15, short: 3, long: 10, rounds: 4 } },
  { name: 'Long haul', r: { focus: 50, short: 10, long: 25, rounds: 3 } },
];
export type Phase = 'focus' | 'break' | 'over' | 'rested' | 'complete';
/** The last break is part of the set, so finishing means finishing rested. */
export function next(phase: 'focus' | 'break', round: number, r: Rounds): { phase: 'focus' | 'break' | 'complete'; round: number; mins: number } {
  if (phase === 'focus') return { phase: 'break', round, mins: round >= r.rounds ? r.long : r.short };
  return round >= r.rounds ? { phase: 'complete', round, mins: 0 } : { phase: 'focus', round: round + 1, mins: r.focus };
}
export const totalMins = (r: Omit<Rounds, 'auto'>) => r.rounds * r.focus + (r.rounds - 1) * r.short + r.long;
/** Every change still to come, so the phone can ring for each one even if it has put the app to sleep. */
export function schedule(phase: 'focus' | 'break', round: number, ends: number, r: Rounds): { at: number; into: 'focus' | 'break' | 'complete'; round: number; mins: number }[] {
  const out: ReturnType<typeof schedule> = [];
  let p: 'focus' | 'break' = phase, n = round, at = ends;
  for (let i = 0; i < 24; i++) {
    const x = next(p, n, r); out.push({ at, into: x.phase, round: x.round, mins: x.mins });
    if (x.phase === 'complete' || !r.auto) break;
    p = x.phase; n = x.round; at += x.mins * 60_000;
  }
  return out;
}
/** The bits of a study session that say when it's running. */
export interface Running { phase: Phase; since: number | null; ends: number | null; started: number; round: number; rounds: Rounds | null }
/** Every stretch of focus from now to the end of the set, so breaks open up and rounds close again with nobody watching. */
export function focusRounds(r: Running | null): [number, number][] {
  if (!r?.since || (r.phase !== 'focus' && r.phase !== 'break')) return [];
  const now: [number, number][] = r.phase === 'focus' ? [[r.since, r.ends ?? r.started + 3 * 3_600_000]] : []; // open-ended lets go after three hours, in case you forget
  return [...now, ...(r.rounds?.auto && r.ends ? schedule(r.phase, r.round, r.ends, r.rounds).filter((x) => x.into === 'focus').map((x): [number, number] => [x.at, x.at + x.mins * 60_000]) : [])];
}
/** The middle of each break still to come, for breaks long enough to have one. */
export function breakMiddles(r: Running | null): number[] {
  if (!r?.since || !r.ends || !r.rounds?.auto || (r.phase !== 'focus' && r.phase !== 'break')) return [];
  return schedule(r.phase, r.round, r.ends, r.rounds).filter((x) => x.into === 'break' && x.mins >= 3).map((x) => x.at + (x.mins * 60_000) / 2);
}
