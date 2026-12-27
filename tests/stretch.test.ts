import { describe, expect, it } from 'vitest';
import { exercise, EXERCISES } from '../src/core/exercises';
import { EXTRA, frame, misses, MOVES } from '../src/core/moves';
import { HOUSE } from '../src/core/equipment';
import { PLANS } from '../src/core/plans';
import { POSES } from '../src/core/poses';
import { AREAS, areaTime, areasWorked, asPicture, buildRoutine, minutesOf, mirrored, neediest, routineSecs, ROUTINES, stepsOf, STRETCHES, stretch, TESTS, weekly, type Area } from '../src/core/stretch';
import { alternatives, buildDay, canDo } from '../src/core/swap';
import { session, profile } from './fixtures';

const every = AREAS.map((a) => a.id);
describe('stretches', () => {
  it('has a picture, clear steps and mistakes for every one', () => {
    expect(STRETCHES.length).toBeGreaterThan(50);
    expect(new Set(STRETCHES.map((s) => s.id)).size).toBe(STRETCHES.length);
    for (const s of STRETCHES) {
      expect(EXTRA[s.pose] ?? MOVES[s.pose], s.id).toBeTruthy();
      expect(s.how.length, s.id).toBe(3); expect(s.slips.length, s.id).toBeGreaterThan(0); expect(s.slips.every((x) => x.t && x.fix), s.id).toBe(true);
      expect(s.feel && s.easier && s.deeper, s.id).toBeTruthy(); expect(s.areas.every((a) => every.includes(a)), s.id).toBe(true); expect(s.secs, s.id).toBeGreaterThanOrEqual(20);
    }
    for (const a of every) expect(STRETCHES.filter((s) => s.areas[0] === a).length, a).toBeGreaterThan(0);
    // Every pose drawn is used somewhere.
    const used = new Set([...STRETCHES.map((s) => s.pose), ...TESTS.map((t) => t.pose)]);
    expect(Object.keys(POSES).filter((p) => !used.has(`y:${p}`))).toEqual([]);
  });
  it('draws them within reach, inside the frame and above the floor', () => {
    expect(Object.keys(EXTRA).filter((p) => misses(p) > 5).map((p) => `${p} ${misses(p).toFixed(1)}`)).toEqual([]);
    const bad: string[] = [];
    for (const s of STRETCHES) for (const not of [undefined, ...s.slips.map((x) => x.not).filter(Boolean)]) for (let i = 0; i <= 10; i++) for (const q of frame(asPicture(s), i / 10, s.pose, not)) {
      if (q.c === 'floor' || q.c === 'shade' || q.k === 'line' || q.k === 'dot') continue;
      for (const [x, y] of q.pts) if (!(x > -2 && x < 202 && y > -26 && y < (not ? 160 : 157))) bad.push(`${s.id}${not ? ' wrong' : ''} ${q.c} ${Math.round(x)},${Math.round(y)}`);
    }
    expect([...new Set(bad)].slice(0, 40)).toEqual([]);
  }, 40_000);
  it('counts both sides, and time to get into place', () => {
    const st = stepsOf([{ id: 'pigeon', secs: 60 }, { id: 'child', secs: 45 }]);
    expect(st.map((s) => [s.id, s.side, s.secs])).toEqual([['pigeon', 'left', 60], ['pigeon', 'right', 60], ['child', null, 45]]);
    expect(routineSecs([{ id: 'child', secs: 45 }])).toBe(53);
    expect(mirrored('pigeon', 'left')).toBe(true); expect(mirrored('pigeon', 'right')).toBe(false); expect(mirrored('necktilt', 'left')).toBe(false); expect(mirrored('child', null)).toBe(false);
  });
  it('only has real stretches in its routines, and they take about as long as they should', () => {
    for (const r of ROUTINES) { expect(r.items.every((x) => stretch(x.id).id === x.id), r.id).toBe(true); expect(minutesOf(r.items), r.id).toBeGreaterThan(3); expect(minutesOf(r.items), r.id).toBeLessThan(21); }
    // The one before lifting keeps moving, and the desk one keeps you off the floor.
    expect(ROUTINES.find((r) => r.id === 'warmup')!.items.every((x) => stretch(x.id).sort === 'move')).toBe(true);
    expect(ROUTINES.find((r) => r.id === 'desk')!.items.every((x) => stretch(x.id).level === 0)).toBe(true);
  });
  it('builds a routine that fits the time, covers the first areas and saves lying down for last', () => {
    for (const mins of [3, 5, 10, 15, 20, 30]) for (const areas of [['hamstrings'], ['hipflexors', 'hamstrings', 'calves'], every] as Area[][]) for (const turn of [0, 1, 2]) {
      const r = buildRoutine(areas, mins, turn), ids = r.map((x) => x.id);
      expect(r.length).toBeGreaterThan(0); expect(new Set(ids).size).toBe(ids.length);
      if (r.length > 1) expect(routineSecs(r)).toBeLessThanOrEqual(mins * 60 + 20);
      expect(r.map((x) => stretch(x.id).level)).toEqual(r.map((x) => stretch(x.id).level).sort());
      if (mins >= 10 && areas.length === 3) for (const a of areas) expect(r.some((x) => stretch(x.id).areas.includes(a)), `${mins} ${a}`).toBe(true);
    }
    expect(buildRoutine([], 10)).toEqual([]);
    expect(buildRoutine(['hamstrings'], 5, 1)).not.toEqual(buildRoutine(['hamstrings'], 5, 0));
  });
  it('stretches what a workout used, hardest worked first', () => {
    const done = (n: number) => Array.from({ length: n }, () => ({ done: true, kg: 20, reps: 8 })), one = session('2026-03-02', 'squat', done(3));
    const s = { ...one, slots: [...one.slots, ...session('2026-03-02', 'dbcurl', done(1)).slots] };
    const a = areasWorked(s, exercise);
    expect(a.slice(0, 2)).toEqual(['quads', 'glutes']); expect(a).toContain('hipflexors'); expect(a.at(-1)).toBe('biceps');
    expect(areasWorked({ slots: [] }, exercise)).toEqual([]);
  });
  it('adds up the week and puts the most neglected spot first', () => {
    const l = [{ day: '2026-03-01', start: 0, secs: 0, name: '', items: [{ id: 'hamstrap', secs: 60 }] }, { day: '2026-03-04', start: 0, secs: 0, name: '', items: [{ id: 'calfwall', secs: 90 }, { id: 'rollquad', secs: 60 }] }];
    expect(weekly(l, '2026-02-20')).toEqual({ hamstrings: 60, calves: 90 }); expect(weekly(l, '2026-03-02')).toEqual({ calves: 90 });
    expect(neediest(['calves', 'hamstrings', 'chest'], { calves: 90, hamstrings: 60 })).toEqual(['chest', 'calves', 'hamstrings']);
    expect(areaTime([{ id: 'gone', secs: 30 }])).toBeTruthy();
  });
});
describe('no kit', () => {
  const p = profile();
  it('has something for every big muscle, and never asks for a band or a bar', () => {
    const l = EXERCISES.filter((e) => canDo(e, 'none', p));
    expect(l.length).toBeGreaterThan(50); expect(l.every((e) => e.kind !== 'band' && e.needs.some((n) => n.every((x) => HOUSE.some((h) => h.id === x))))).toBe(true);
    for (const m of ['chest', 'lats', 'upperback', 'shoulders', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'abs', 'obliques', 'lowerback', 'reardelts'] as const) expect(l.some((e) => e.primary.includes(m)), m).toBe(true);
  });
  it('turns any plan into a full no-kit workout, and its own plan needs no swapping', () => {
    for (const pl of PLANS) for (const d of pl.list) { const r = buildDay(d, 'none', 2, p, '2026-03-02'); expect(r.length, `${pl.id} ${d.id}`).toBeGreaterThanOrEqual(Math.min(3, d.slots.length)); for (const s of r) expect(canDo(exercise(s.ex), 'none', p), s.ex).toBe(true); }
    const own = PLANS.find((x) => x.id === 'body3')!;
    for (const d of own.list) for (const s of d.slots) { expect(exercise(s.ex).id, s.ex).toBe(s.ex); expect(canDo(exercise(s.ex), 'none', p), s.ex).toBe(true); expect(alternatives(s.ex, 'none', p, '2026-03-02').length, s.ex).toBeGreaterThan(0); }
  });
  it('has ladders that go somewhere and never loop', () => {
    for (const e of EXERCISES) { const seen = [e.id]; let n = e.harder; while (n) { expect(EXERCISES.some((x) => x.id === n), `${e.id} to ${n}`).toBe(true); expect(seen, e.id).not.toContain(n); seen.push(n); n = exercise(n).harder; } }
    for (const e of EXERCISES) if (e.range) expect(e.range[0]).toBeLessThan(e.range[1]);
  });
});
