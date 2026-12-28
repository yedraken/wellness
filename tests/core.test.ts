import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, weekStart } from '../src/core/dates';
import { DEFAULT_BANDS, DEFAULT_GYM, GYM_PRESETS } from '../src/core/equipment';
import { EXERCISES, exercise } from '../src/core/exercises';
import { bandLadder, loadAtMost, nextLoad, platesFor, warmups } from '../src/core/loads';
import { merge, mergeDevices, parseDoc, scrub, settleSettings, toDoc } from '../src/core/merge';
import { lock, readLocked, unlock } from '../src/core/secret';
import { PLANS } from '../src/core/plans';
import { suggest, type Past } from '../src/core/progress';
import { nextPlanDay, prs, streak, weightTrend } from '../src/core/stats';
import { alternatives, buildDay, canDo, easierThan, gentler, refit } from '../src/core/swap';
import { MUSCLES, type Place, type Rec, type SetLog } from '../src/core/types';
import { phaseAt, BREATHS } from '../src/core/breath';
import { trainingCalendar } from '../src/core/ics';
import { profile, session, T } from './fixtures';

const past = (ago: number, ...sets: Partial<SetLog>[]): Past => ({ day: addDays(T, -ago), log: { slot: '', exercise: '', lo: 5, hi: 8, rest: 90, sets: sets.map((s) => ({ done: true, ...s })) } });
const x3 = (s: Partial<SetLog>) => [s, s, s];

describe('dates', () => {
  it('survives the clocks changing', () => {
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
    expect(weekStart('2026-12-27')).toBe('2026-12-21');
    expect(weekStart('2026-12-21')).toBe('2026-12-21');
  });
});

describe('exercise library', () => {
  it('has unique ids, known harder versions and at least one cue each', () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
    EXERCISES.forEach((e) => { if (e.harder) expect(exercise(e.harder).cues.length).toBeGreaterThan(0); expect(e.cues.length).toBeGreaterThan(0); });
  });
  it('covers every major muscle at the gym, with bands and lazy', () => {
    for (const place of ['gym', 'bands', 'lazy'] as Place[]) for (const m of MUSCLES)
      expect(EXERCISES.some((e) => e.primary.includes(m.id) && canDo(e, place, profile())), `${m.id} ${place}`).toBe(true);
  });
  it('covers every major muscle with bands and no anchor', () => {
    for (const m of MUSCLES) expect(EXERCISES.some((e) => e.kind === 'band' && e.lazy && !e.anchor && e.primary.includes(m.id)), m.id).toBe(true);
  });
  it('never puts an anchored move in lazy mode', () => expect(EXERCISES.filter((e) => e.lazy && e.anchor)).toEqual([]));
});

describe('building a session', () => {
  const places: Place[] = ['gym', 'bands', 'lazy'];
  it('fills every plan day everywhere, with no repeats and only kit you have', () => {
    for (const g of GYM_PRESETS.map((x) => x.missing)) for (const pl of PLANS) for (const d of pl.list) for (const pc of places) {
      const p = profile({ gym: { ...DEFAULT_GYM, missing: g }, hasAnchor: false });
      const r = buildDay(d, pc, 2, p, T);
      expect(r.length, `${pl.id} ${d.id} ${pc}`).toBeGreaterThanOrEqual(Math.min(4, d.slots.length));
      expect(new Set(r.map((x) => x.ex)).size).toBe(r.length);
      r.forEach((x) => expect(canDo(exercise(x.ex), pc, p)).toBe(true));
    }
  });
  it('keeps a swap working the same muscle', () => {
    for (const e of EXERCISES) for (const a of alternatives(e.id, 'gym', profile(), T)) expect(a.primary.some((m) => e.primary.includes(m))).toBe(true);
  });
  it('leaves out something that hurt until its date', () => {
    const p = profile({ avoid: { squat: addDays(T, 14) } });
    expect(buildDay(PLANS[0].list[0], 'gym', 2, p, T).some((x) => x.ex === 'squat')).toBe(false);
    expect(buildDay(PLANS[0].list[0], 'gym', 2, p, addDays(T, 14))[0].ex).toBe('squat');
  });
  it('trims for quick and lazy days', () => {
    expect(buildDay(PLANS[0].list[0], 'gym', 1, profile(), T).map((x) => x.sets)).toEqual([3, 2, 2, 2, 2]);
    const l = buildDay(PLANS[1].list[0], 'lazy', 2, profile(), T);
    expect(l.length).toBeLessThanOrEqual(5);
    expect(l.every((x) => x.sets === 2)).toBe(true);
  });
  it('offers something gentler after pain', () => {
    const l = gentler('squat', 'gym', profile(), T);
    expect(l.every((e) => e.kind !== 'barbell' && e.pattern !== 'power')).toBe(true);
    expect(l.map((e) => e.id)).toContain('legpress');
  });
  it('treats pain differently from a busy machine, everywhere', () => {
    const ids = (l: { id: string }[]) => l.map((e) => e.id);
    // The one that was reported: a rucksack squat that hurt offered pistol and shrimp squats.
    const busy = ids(alternatives('packsquat', 'none', profile(), T).slice(0, 7)), hurts = ids(gentler('packsquat', 'none', profile(), T));
    expect(busy).toContain('shrimpsquat'); expect(hurts).not.toEqual(busy.slice(0, hurts.length)); for (const x of ['pistol', 'shrimpsquat', 'jumpsquat', 'packlunge']) expect(hurts).not.toContain(x);
    for (const pl of ['gym', 'mix', 'bands', 'none', 'body', 'lazy'] as Place[]) for (const e of EXERCISES) {
      const g = gentler(e.id, pl, profile(), T), down = easierThan(e.id); expect(g.length).toBeLessThanOrEqual(4);
      for (const x of g) if (!down.includes(x.id)) { expect(x.kind, `${e.id} to ${x.id}`).not.toBe('barbell'); expect(easierThan(x.id), `${x.id} is a harder version of something`).toEqual([]); if (x.pattern === e.pattern) expect(x.kind).toBe('machine'); }
    }
  });
  it('fills every plan with only your body: no bands, rucksack or furniture', () => {
    for (const pl of PLANS) for (const d of pl.list) { const r = buildDay(d, 'body', 2, profile(), T); expect(r.length, `${pl.id} ${d.id}`).toBeGreaterThanOrEqual(Math.min(3, d.slots.length)); for (const x of r) expect(exercise(x.ex).needs.some((n) => !n.length), x.ex).toBe(true); }
  });
  it('repeats a workout with the kit you have now', () => {
    const old = ['chestpress', 'dbcurl', 'cablerow', 'plank'].map((ex) => ({ ex, sets: 3, lo: 8, hi: 12, rest: 90 }));
    expect(refit(old, 'gym', profile(), T)).toEqual({ slots: old, swapped: 0, dropped: 0 });
    for (const pl of ['none', 'body', 'bands', 'lazy'] as Place[]) { const r = refit(old, pl, profile(), T); expect(r.slots.length + r.dropped).toBe(4); expect(r.swapped).toBeGreaterThan(0); r.slots.forEach((x) => expect(canDo(exercise(x.ex), pl, profile()), `${x.ex} ${pl}`).toBe(true)); expect(new Set(r.slots.map((x) => x.ex)).size).toBe(r.slots.length); }
    expect(refit(old, 'gym', profile({ avoid: { chestpress: addDays(T, 5) } }), T).slots[0].ex).not.toBe('chestpress');
  });
  it('prefers weights to bands at the gym', () => expect(alternatives('bench', 'gym', profile(), T)[0].kind).not.toBe('band'));
});

describe('loads', () => {
  const b = exercise('bench'), d = exercise('dbcurl');
  it('works out plates', () => {
    expect(platesFor(100, 20, DEFAULT_GYM.plates)).toEqual([25, 15]);
    expect(platesFor(22.5, 20, DEFAULT_GYM.plates)).toEqual([1.25]);
    expect(platesFor(21, 20, DEFAULT_GYM.plates)).toBeNull();
  });
  it('only offers weights that exist', () => {
    expect(nextLoad(60, b, DEFAULT_GYM)).toBe(62.5);
    expect(nextLoad(60, b, { ...DEFAULT_GYM, plates: [20, 10, 5] })).toBe(70);
    expect(nextLoad(50, d, DEFAULT_GYM)).toBe(50);
    expect(nextLoad(12, d, DEFAULT_GYM)).toBe(14);
    expect(loadAtMost(54, b, DEFAULT_GYM)).toBe(52.5);
    expect(loadAtMost(5, b, DEFAULT_GYM)).toBe(20);
  });
  it('ramps up warm-ups below the working weight', () => {
    expect(warmups(100, exercise('squat'), DEFAULT_GYM)).toEqual([{ kg: 20, reps: 10 }, { kg: 50, reps: 6 }, { kg: 75, reps: 3 }]);
    expect(warmups(25, exercise('bench'), DEFAULT_GYM)).toEqual([]);
  });
  it('ladders bands lightest to heaviest', () => {
    const l = bandLadder(DEFAULT_BANDS);
    expect(l[0]).toEqual({ bands: ['b1'] });
    expect(l[1]).toEqual({ bands: ['b1'], slow: true });
    expect(l[8]).toEqual({ bands: ['b4', 'b1'] });
  });
});

describe('progression', () => {
  const s = (ex: string, p: Past[], pr = profile()) => suggest(ex, 5, 8, p, pr, T);
  it('starts by asking you to find a weight', () => expect(s('bench', []).move).toBe('first'));
  it('goes up only when every set reaches the top', () => {
    expect(s('bench', [past(3, ...x3({ kg: 60, reps: 8, rir: 1 }))])).toMatchObject({ kg: 62.5, target: 5, move: 'up' });
    expect(s('bench', [past(3, { kg: 60, reps: 8 }, { kg: 60, reps: 8 }, { kg: 60, reps: 7 })])).toMatchObject({ kg: 60, target: 8, move: 'hold' });
  });
  it('holds if you got there with nothing left', () => expect(s('bench', [past(3, ...x3({ kg: 60, reps: 8, rir: 0 }))]).move).toBe('hold'));
  it('takes 5 kg jumps on big lower-body lifts', () => expect(s('squat', [past(3, ...x3({ kg: 100, reps: 8, rir: 1 }))]).kg).toBe(105));
  it('asks for extra reps before a big dumbbell jump', () => {
    expect(s('dbcurl', [past(3, ...x3({ kg: 8, reps: 8 }))])).toMatchObject({ kg: 8, target: 10, move: 'hold' });
    expect(s('dbcurl', [past(3, ...x3({ kg: 8, reps: 10, rir: 1 }))])).toMatchObject({ kg: 10, move: 'up' });
  });
  it('waits when it doesn’t know how hard it was, but only once', () => {
    const top = past(3, ...x3({ kg: 60, reps: 8 })), r = s('bench', [top]);
    expect(r).toMatchObject({ kg: 60, move: 'hold' }); expect(r.why).toMatch(/didn’t say how much was left/);
    expect(s('bench', [top, past(6, ...x3({ kg: 60, reps: 8 }))])).toMatchObject({ kg: 62.5, move: 'up' }); // twice running is an answer
    expect(s('bench', [past(3, { kg: 60, reps: 8 }, { kg: 60, reps: 8 }, { kg: 60, reps: 8, rir: 1 })]).move).toBe('up'); // the last set is the one that says
    expect(s('bandrow', [past(3, ...x3({ band: { bands: ['b2'] }, reps: 8 }))]).move).toBe('hold');
  });
  it('doesn’t go up on the strength of one set out of three', () => {
    const one = past(3, { kg: 60, reps: 8, rir: 2 }); one.log.planned = 3;
    expect(s('bench', [one])).toMatchObject({ kg: 60, move: 'hold' }); expect(s('bench', [one]).why).toMatch(/1 of 3 sets/);
  });
  it('goes up early if it was easy', () => expect(s('bench', [past(3, ...x3({ kg: 60, reps: 6, rir: 3 }))]).move).toBe('up'));
  it('backs off after two misses, not one', () => {
    const miss = x3({ kg: 60, reps: 4 });
    expect(s('bench', [past(3, ...miss)]).move).toBe('hold');
    expect(s('bench', [past(3, ...miss), past(6, ...miss)])).toMatchObject({ kg: 52.5, move: 'down' });
  });
  it('eases you back after time off', () => {
    expect(s('bench', [past(16, ...x3({ kg: 100, reps: 8 }))])).toMatchObject({ kg: 90, move: 'back' });
    expect(s('bench', [past(40, ...x3({ kg: 100, reps: 8 }))])).toMatchObject({ kg: 80, move: 'back' });
  });
  it('doesn’t cut your weights because of one lazy week', () => {
    expect(suggest('bench', 5, 8, [past(16, ...x3({ kg: 100, reps: 8, rir: 2 }))], profile(), T, addDays(T, -2)).move).toBe('up');
    expect(suggest('bench', 5, 8, [past(23, ...x3({ kg: 100, reps: 8 }))], profile(), T, addDays(T, -2)).move).toBe('back');
  });
  it('climbs the band ladder: slow first, then the next band', () => {
    expect(s('bandrow', [past(3, ...x3({ band: { bands: ['b2'] }, reps: 8, rir: 1 }))]).band).toEqual({ bands: ['b2'], slow: true });
    expect(s('bandrow', [past(3, ...x3({ band: { bands: ['b2'], slow: true }, reps: 8, rir: 1 }))]).band).toEqual({ bands: ['b3'] });
  });
  it('copes with a band that was deleted or no bands at all', () => {
    expect(s('bandrow', [past(3, ...x3({ band: { bands: ['gone'] }, reps: 8 }))]).move).toBe('first');
    expect(s('bandrow', [past(3, ...x3({ band: { bands: ['b1'] }, reps: 8 }))], profile({ bands: [] })).move).toBe('hold');
  });
  it('moves push-ups on to a harder version', () => expect(s('pushup', [past(3, ...x3({ reps: 8 }))]).tryInstead).toBe('feetuppushup'));
  it('lightens a lighter week', () => expect(s('bench', [past(3, ...x3({ kg: 100, reps: 8 }))], profile({ lighterUntil: addDays(T, 3) }))).toMatchObject({ kg: 90, move: 'light' }));
});

describe('stats', () => {
  const ok: SetLog[] = [{ done: true, kg: 60, reps: 8 }];
  const weeks = (...n: number[]) => n.flatMap((c, i) => Array.from({ length: c }, (_, k) => session(addDays(addDays(weekStart(T), -7 * (n.length - 1 - i)), k), 'bench', ok)));
  it('counts good weeks and forgives one', () => {
    expect(streak(weeks(3, 3, 3, 1), 3, T).weeks).toBe(3);
    expect(streak(weeks(3, 0, 3, 3), 3, T)).toMatchObject({ weeks: 3, spare: 0 });
    expect(streak(weeks(3, 0, 0, 3), 3, T).weeks).toBe(1);
  });
  it('moves to the next plan day', () => {
    expect(nextPlanDay(profile(), []).id).toBe('a');
    expect(nextPlanDay(profile(), [session(T, 'squat', ok, { planDay: 'c' })]).id).toBe('a');
    expect(nextPlanDay(profile(), [session(T, 'squat', ok)]).id).toBe('b');
  });
  it('spots new bests but not a first try', () => {
    const a = session('2026-12-20', 'bench', ok), b = session(T, 'bench', [{ done: true, kg: 62.5, reps: 5 }]);
    expect(prs(a, [a, b])).toEqual([]);
    expect(prs(b, [a, b])[0].text).toContain('62.5');
    const c = session(T, 'bench', [{ done: true, kg: 65, reps: 5, warmup: true }]);
    expect(prs(c, [a, c])).toEqual([]);
  });
  it('smooths weight', () => { const t = weightTrend([{ day: '2026-12-01', kg: 80 }, { day: '2026-12-02', kg: 82 }]); expect(t[1].trend).toBeCloseTo(80.3, 1); });
});

describe('two devices meeting for the first time', () => {
  const rec = (id: string, kind: string, at: number, x = {}) => ({ id, kind, updatedAt: at, data: { x: id + at, ...x } }) as never;
  const phone = [rec('profile', 'profile', 100), rec('notify', 'notify', 90), rec('s1', 'session', 50), rec('s2', 'session', 60)];
  const pc = [rec('profile', 'profile', 900), rec('notify', 'notify', 901), rec('w1', 'water', 902)];
  const meet = (mine: never[], theirs: never[]) => merge(merge(mine, theirs), settleSettings(mine, theirs));
  it('keeps the settings of the one with more logged, whichever joins, and loses nothing', () => {
    for (const m of [meet(phone, pc), meet(pc, phone)]) {
      expect(m.map((r) => r.id)).toEqual(['notify', 'profile', 's1', 's2', 'w1']);
      expect((m.find((r) => r.id === 'profile')!.data as unknown as { x: string }).x).toBe('profile100'); expect((m.find((r) => r.id === 'notify')!.data as unknown as { x: string }).x).toBe('notify90');
    }
    // Both sides stamp it the same, so they agree without another round.
    expect(meet(phone, pc)).toEqual(meet(pc, phone));
  });
  it('leaves it at newest wins when they’ve met before, or when there’s nothing to choose between them', () => {
    expect(settleSettings(phone, [...pc, rec('s1', 'session', 50)] as never)).toEqual([]);
    expect(settleSettings([phone[0]], [pc[0]])).toEqual([]);
    expect(settleSettings([], pc)).toEqual([]); // a new device just takes what's there
    expect(settleSettings(phone.slice(1), pc)).toHaveLength(1);
  });
  it('remembers which devices use the file, and shrugs off a strange list', () => {
    const d = parseDoc(JSON.stringify(toDoc([], 5, { a: { name: 'Phone', at: 5 } }))).devices!;
    expect(mergeDevices(d, { a: { name: 'Phone', at: 3 }, b: { name: 'PC', at: 9 } })).toEqual({ a: { name: 'Phone', at: 5 }, b: { name: 'PC', at: 9 } });
    expect(parseDoc('{"app":"wellness","version":1,"records":[],"devices":{"a":null,"b":{"name":4},"c":7}}').devices).toEqual({});
    expect(parseDoc('{"app":"wellness","version":1,"records":[]}').devices).toEqual({});
  });
});
describe('merge', () => {
  const r = (id: string, u: number, ml: number, x = {}): Rec => ({ id, kind: 'water', updatedAt: u, data: { day: T, ml }, ...x });
  it('keeps entries from both devices and the newest edit of each', () => {
    const m = merge([r('a', 1, 100), r('b', 5, 1)], [r('a', 2, 200), r('c', 1, 3)]);
    expect(m.map((x) => [x.id, (x.data as { ml: number }).ml])).toEqual([['a', 200], ['b', 1], ['c', 3]]);
  });
  it('gives the same answer whichever way round, and doesn’t bring back deletions', () => {
    const a = [r('a', 3, 1, { deleted: true }), r('t', 4, 1)], b = [r('a', 2, 9), r('t', 4, 2)];
    expect(merge(a, b)).toEqual(merge(b, a));
    expect(merge(a, b)[0].deleted).toBe(true);
    expect(merge(merge(a, b), b)).toEqual(merge(a, b));
  });
  it('throws away what was in anything deleted, however it arrives', () => {
    const j = (id: string, x = {}): Rec => ({ id, kind: 'thought', updatedAt: 5, data: { day: T, text: 'a secret' }, ...x }) as Rec;
    const m = merge([j('a', { deleted: true })], [j('b')]); expect(m[0].data).toEqual({}); expect(m[1].data).toMatchObject({ text: 'a secret' });
    const text = JSON.stringify(toDoc([j('a', { deleted: true })], 6)); expect(text).not.toContain('secret'); expect(parseDoc(text).records).toHaveLength(1);
    // A device on an older version sends the contents back: both ways round still settle on the empty one.
    const old = [j('a', { deleted: true })], now = [scrub(old[0])]; expect(merge(old, now)).toEqual(merge(now, old)); expect(merge(old, now)[0].data).toEqual({});
    expect(JSON.stringify(now[0]) >= JSON.stringify(old[0])).toBe(true); // and an older version picks it too
    // Your own exercise keeps what past workouts need, and nothing you typed about it.
    const ex = scrub({ id: 'e', kind: 'exercise', updatedAt: 1, deleted: true, data: { name: 'Sled drag', primary: ['quads'], secondary: [], needs: [[]], kind: 'time', pattern: 'carry', cues: ['my physio said so'], also: 'my bad knee', own: true } } as never);
    expect(ex.data).toMatchObject({ name: 'Sled drag', primary: ['quads'], cues: [] }); expect(JSON.stringify(ex)).not.toMatch(/physio|bad knee/); expect(scrub(ex)).toBe(ex);
  });
  it('locks a backup so only the password opens it', async () => {
    const doc = toDoc([r('a', 1, 777)], 2), text = await lock(doc, 'correct horse'); expect(text).not.toContain('777'); expect(readLocked(JSON.stringify(doc))).toBe(null);
    const l = readLocked(text)!; expect(parseDoc(await unlock(l, 'correct horse')).records).toEqual(doc.records);
    await expect(unlock(l, 'wrong horse')).rejects.toThrow('didn’t open it'); await expect(unlock({ ...l, data: l.data.slice(0, 40) + (l.data[40] === 'A' ? 'B' : 'A') + l.data.slice(41) }, 'correct horse')).rejects.toThrow();
    expect(await lock(doc, 'correct horse')).not.toBe(text);
  });
  it('round-trips and rejects other files', () => {
    expect(parseDoc(JSON.stringify(toDoc([r('a', 1, 1)]))).records).toHaveLength(1);
    expect(() => parseDoc('{"a":1}')).toThrow(/isn’t a Wellness backup/);
    expect(() => parseDoc('nope')).toThrow(/isn’t readable/);
  });
});

it('breathes smoothly round the cycle', () => {
  const box = BREATHS.find((b) => b.id === 'box')!;
  expect(phaseAt(box, 0)).toMatchObject({ i: 0, open: 0 });
  expect(phaseAt(box, 5).open).toBe(1);
  expect(phaseAt(box, 16.01).cycle).toBe(1);
});
it('exports training days', () => {
  const ics = trainingCalendar(profile(), '17:00', 60, 'Full body', new Date(`${T}T10:00:00`).getTime());
  expect(ics).toContain('DTSTART:20261223T170000');
  expect(ics).toContain('BYDAY=MO,WE,FR');
});
