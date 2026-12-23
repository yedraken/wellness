import { expect, it } from 'vitest';
import { next, POMODOROS, schedule, totalMins, type Rounds } from '../src/core/pomodoro';
const r: Rounds = { ...POMODOROS[0].r, auto: true };
it('goes focus, break, focus, break, and ends on the long break', () => {
  const s = schedule('focus', 1, 0, r).map((x) => `${x.into} ${x.round} ${x.mins} @${x.at / 60_000}`);
  expect(s).toEqual(['break 1 5 @0', 'focus 2 25 @5', 'break 2 5 @30', 'focus 3 25 @35', 'break 3 5 @60', 'focus 4 25 @65', 'break 4 15 @90', 'complete 4 0 @105']);
});
it('adds up', () => { expect(totalMins(r)).toBe(130); expect(schedule('focus', 1, 25, r).at(-1)!.at / 60_000 + 25).toBeCloseTo(130, 0); });
it('only plans the next change when you start each part yourself', () => expect(schedule('break', 2, 0, { ...r, auto: false })).toHaveLength(1));
it('copes with one round, and never runs away', () => { expect(next('focus', 1, { ...r, rounds: 1 })).toMatchObject({ phase: 'break', mins: 15 }); expect(next('break', 1, { ...r, rounds: 1 }).phase).toBe('complete'); expect(schedule('focus', 1, 0, { ...r, rounds: 12 }).length).toBeLessThanOrEqual(24); });
