import { describe, expect, it } from 'vitest';
import { addDays, weekStart } from '../src/core/dates';
import { focus, nextStep } from '../src/core/focus';
import { analyse, setsCsv, versus } from '../src/core/overload';
import { historyOf, suggest } from '../src/core/progress';
import { sampleRecords } from '../src/core/sample';
import type { Session, SetLog, Study } from '../src/core/types';
import { profile, session, T } from './fixtures';

const x3 = (s: Partial<SetLog>): SetLog[] => Array.from({ length: 3 }, () => ({ done: true, rir: 2, ...s }));
/** One session every `gap` days, ending the day before T, from a list of [kg, reps]. */
const run = (ex: string, l: [number, number][], x: Partial<Session> = {}, gap = 4, end = 1) => l.map(([kg, reps], i) => session(addDays(T, -end - (l.length - 1 - i) * gap), ex, x3({ kg, reps }), x));
const of = (s: Session[], id: string, p = profile()) => analyse(s, p, T).lifts.find((l) => l.id === id)!;

describe('is each lift going up?', () => {
  it('counts more weight, and more reps at the same weight', () => {
    expect(of(run('squat', [[60, 5], [62.5, 5], [65, 5], [67.5, 5]]), 'squat').state).toBe('up');
    expect(of(run('squat', [[60, 5], [60, 6], [60, 7], [60, 8]]), 'squat').state).toBe('up');
    expect(of(run('squat', [[60, 8], [62.5, 6], [62.5, 7], [62.5, 8]]), 'squat').state).toBe('up'); // fewer reps after going up is normal
  });
  it('counts going up in weight even while the reps catch up', () => {
    const l = [[45, 6], [45, 8], [45, 10], [47.5, 6]] as [number, number][]; expect(of(run('bench', l), 'bench').state).toBe('up'); expect(of(run('bench', [...l, [47.5, 6], [47.5, 6], [47.5, 6]], {}, 5), 'bench').state).toBe('stalled');
    expect(of(run('bench', [[45, 10], [45, 12], [47.5, 5], [47.5, 5]]), 'bench').state).not.toBe('down');
  });
  it('spots a stall, but not too soon', () => {
    expect(of(run('squat', [[60, 5], [60, 8], [60, 8], [60, 7]]), 'squat').state).toBe('steady');
    const l = of(run('squat', [[60, 5], [60, 8], [60, 8], [60, 7], [60, 8], [60, 7]]), 'squat');
    expect(l).toMatchObject({ state: 'stalled', since: 4 }); expect(l.fixes.length).toBeGreaterThan(0);
  });
  it('needs two bad sessions, not one, to call it slipping', () => {
    expect(of(run('squat', [[80, 5], [80, 6], [80, 7], [70, 5]]), 'squat').state).not.toBe('down');
    expect(of(run('squat', [[80, 5], [80, 7], [70, 6], [70, 5]]), 'squat').state).toBe('down');
  });
  it('knows a break, a new exercise and one you’ve dropped', () => {
    expect(of(run('squat', [[80, 5], [80, 6]]), 'squat').state).toBe('new');
    expect(of(run('squat', [[80, 5], [80, 6], [80, 7]], {}, 4, 30), 'squat').state).toBe('away');
    expect(of([...run('squat', [[80, 5], [80, 6], [80, 7]], {}, 4, 25), ...run('squat', [[65, 5], [70, 5]])], 'squat').state).toBe('back');
  });
  it('doesn’t call one missed week a break', () => { expect(of([...run('squat', [[80, 5], [80, 6], [80, 7]], {}, 7, 15), session(addDays(T, -8), 'bench', x3({ kg: 50, reps: 5 })), ...run('squat', [[80, 6]])], 'squat').state).toBe('up'); });
  it('never mistakes a lighter week for slipping', () => {
    const s = [...run('squat', [[80, 5], [80, 6], [80, 7]], {}, 4, 9), ...run('squat', [[70, 5], [70, 5]], { light: true }, 3)];
    expect(of(s, 'squat').state).toBe('up');
  });
  it('works for bands, bodyweight and holds', () => {
    const go = (ex: string, l: SetLog[][]) => of(l.map((x, i) => session(addDays(T, -1 - (l.length - 1 - i) * 4), ex, x)), ex);
    expect(go('pushup', [8, 9, 10, 11].map((reps) => x3({ reps }))).state).toBe('up'); expect(go('plank', [30, 35, 40].map((secs) => x3({ secs }))).state).toBe('up');
    expect(go('bandrow', [['b1', 12], ['b1', 15], ['b2', 10]].map(([b, reps]) => x3({ band: { bands: [b as string] }, reps: reps as number })))?.state ?? 'up').toBe('up');
  });
  it('says something useful about a stall, from how it was done', () => {
    const l = [[60, 5], [60, 8], [60, 8], [60, 7], [60, 8], [60, 7]] as [number, number][], w = (rir: number) => run('squat', l).map((s) => ({ ...s, slots: s.slots.map((x) => ({ ...x, sets: x.sets.map((q) => ({ ...q, rir })) })) }));
    expect(of(w(3), 'squat').fixes[0]).toMatch(/closer/); expect(of(w(0), 'squat').fixes[0]).toMatch(/one rep short/);
  });
});
describe('pushing on or backing off', () => {
  const four = ['squat', 'bench', 'rdl', 'dbohp'], all = (l: [number, number][]) => four.flatMap((e) => run(e, l));
  it('says keep going when it’s working', () => { const a = analyse(all([[60, 5], [60, 6], [60, 7], [60, 8]]), profile(), T); expect(a.verdict.kind).toBe('push'); expect(a).toMatchObject({ up: 4, stuck: 0, judged: 4 }); });
  it('suggests a lighter week when several slip or stop together, and says why', () => {
    expect(analyse(all([[80, 5], [80, 7], [70, 6], [70, 5]]), profile(), T).verdict).toMatchObject({ kind: 'deload', reasons: [expect.stringMatching(/4 of your 4 .*slipped/)] });
    expect(analyse(all([[60, 5], [60, 8], [60, 8], [60, 7], [60, 8], [60, 7]]), profile(), T).verdict.reasons[0]).toMatch(/stopped moving/);
  });
  it('suggests one after six full weeks, once, and not straight after you’ve had one', () => {
    const mon = weekStart(T), s = [1, 2, 3, 4, 5, 6, 7].flatMap((w) => [0, 2, 4].map((d, i) => session(addDays(mon, -7 * w + d), 'squat', x3({ kg: 60 + (7 - w) * 2.5 + i * 0.1, reps: 5 }))));
    expect(analyse(s, profile(), T).verdict).toMatchObject({ kind: 'deload', reasons: ['You’ve trained 7 full weeks in a row.'] });
    expect(analyse(s, profile({ lighterUntil: addDays(T, -2) }), T).verdict.kind).not.toBe('deload'); expect(analyse(s, profile({ lighterUntil: addDays(T, 3) }), T).verdict.kind).toBe('light');
  });
  it('admits when there isn’t enough to go on', () => { expect(analyse(run('squat', [[60, 5]]), profile(), T).verdict.kind).toBe('early'); expect(analyse([], profile(), T).lifts).toEqual([]); });
  it('adds up each week, and compares the last full one with your usual', () => {
    const mon = weekStart(T), s = [1, 2, 3, 4].map((w) => session(addDays(mon, -7 * w), 'squat', x3({ kg: w === 1 ? 120 : 100, reps: 5 }))), a = analyse(s, profile(), T);
    expect(a.weeks).toHaveLength(12); expect(a.weeks[10]).toMatchObject({ kg: 1800, sets: 3 }); expect(a.usual).toEqual({ kg: 20, sets: 0 });
  });
});
describe('the weights you’re given', () => {
  const go = (s: Session[], p = profile()) => suggest('bench', 5, 8, historyOf('bench', s), p, T);
  it('go back to normal after a lighter week, not up from the light ones', () => {
    const s = [...run('bench', [[80, 7]], {}, 1, 9), ...run('bench', [[70, 5], [70, 5]], { light: true }, 3)];
    expect(go(s)).toMatchObject({ kg: 80, target: 8 }); expect(go(s).why).toMatch(/^Lighter week’s over/);
    expect(go(s, profile({ lighterUntil: addDays(T, 2) }))).toMatchObject({ kg: 70, move: "light" }); // and don't shrink again within it
  });
  it('stay put while you’re holding', () => {
    const s = run('bench', [[80, 8]]); expect(go(s).kg).toBeGreaterThan(80); expect(go(s, profile({ holding: true }))).toMatchObject({ kg: 80, target: 8, move: 'hold' });
  });
});
describe('after a workout, and to take away', () => {
  it('compares with the last proper time', () => {
    const old = [...run('bench', [[80, 6]], {}, 1, 9), ...run('bench', [[70, 5]], { light: true }, 1, 4)], now = session(T, 'bench', x3({ kg: 80, reps: 7 }));
    expect(versus(now, [...old, now], profile())).toMatchObject([{ id: 'bench', dir: 'up', was: { kg: 80, reps: 6 } }]);
    expect(versus(now, [now], profile())[0].dir).toBe('first'); expect(versus(session(T, 'bench', x3({ kg: 80, reps: 6 })), old, profile())[0].dir).toBe('same');
  });
  it('writes every set to a file a spreadsheet can’t be tricked by', () => {
    const c = setsCsv([session(T, 'bench', x3({ kg: 62.5, reps: 8 }), { name: '=HYPERLINK("x")' })], profile()).split('\r\n');
    expect(c).toHaveLength(4); expect(c[1]).toContain(`${T},"'=HYPERLINK(""x"")"`); expect(c[1]).toContain('62.5,8'); expect(c[1]).toContain(',500,');
  });
});
describe('studying', () => {
  const b = (ago: number, x: Partial<Study> = {}, h = 10): Study => ({ day: addDays(T, -ago), start: new Date(`${addDays(T, -ago)}T${String(h).padStart(2, '0')}:00:00`).getTime(), secs: 1500, mins: 25, ...x });
  it('suggests longer once it’s comfortable and shorter when it isn’t', () => {
    expect(nextStep([1, 2, 3, 4].map((d) => b(d)), 25, T)).toMatchObject({ to: 50 }); expect(nextStep([1, 2, 3].map((d) => b(d)), 25, T)).toBeNull();
    expect(nextStep([1, 2, 3, 4].map((d) => b(d, { early: d < 4, secs: 600 })), 25, T)).toMatchObject({ to: 15 });
    expect(nextStep([1, 2, 3, 4].map((d) => b(d, { deep: true, strays: 3 })), 25, T)).toBeNull(); expect(nextStep([1, 2, 3, 4].map((d) => b(d, { mins: 50 })), 50, T)).toBeNull();
    expect(nextStep([1, 2, 3, 4].map((d) => b(d + 30)), 25, T)).toBeNull();
  });
  it('adds up the time, and finds when you’re at your best', () => {
    const l = [...[1, 2, 3, 4, 5].map((d) => b(d)), ...[1, 2, 3, 4].map((d) => b(d, { early: true, secs: 600 }, 20))], f = focus(l, T);
    expect(f).toMatchObject({ blocks: 9, mins: 165, longest: 25, seen: { done: 5, of: 9 }, best: { name: 'mornings', done: 5, of: 5 } }); expect(f.weeks.reduce((a, w) => a + w.mins, 0)).toBe(165);
    expect(focus([], T)).toMatchObject({ blocks: 0, next: null, most: null }); expect(focus([{ day: T, start: 0, secs: 600 }], T).seen.of).toBe(0); // blocks from before lengths were kept
  });
});
it('the sample has something to say on both', () => {
  const r = sampleRecords(new Date(`${T}T12:00:00`).getTime()), of = (k: string) => r.filter((x) => x.kind === k).map((x) => ({ ...(x.data as object), id: x.id })) as never[];
  expect(new Set(r.map((x) => x.id)).size).toBe(r.length);
  const a = analyse(of('session'), of('profile')[0], T); expect(a.up).toBeGreaterThan(2); expect(a.stuck).toBeGreaterThan(0); expect(focus(of('study'), T).seen.of).toBeGreaterThan(5);
});
