import { describe, expect, it } from 'vitest';
import { EXERCISES } from '../src/core/exercises';
import { frame, jointAt, misses, moveFor, MOVES } from '../src/core/moves';
import { coaching, FEEL, TECH } from '../src/core/technique';
import { STEP_IDS, steps } from '../src/core/steps';
import { MUSCLES } from '../src/core/types';

describe('moving pictures', () => {
  it('has a picture, something to watch and at least two mistakes for every exercise', () => {
    for (const e of EXERCISES) {
      expect(MOVES[moveFor(e)], e.id).toBeTruthy();
      const c = coaching(e);
      expect(TECH[c.id], c.id).toBeTruthy();
      expect(c.faults.length, c.id).toBeGreaterThanOrEqual(2);
      expect(c.faults.some((f) => f.not), `${c.id} has a mistake you can see`).toBe(true);
      expect(c.best.length).toBeGreaterThanOrEqual(2);
    }
    expect(Object.keys(MOVES).sort()).toEqual(Object.keys(TECH).sort());
    for (const m of MUSCLES) expect(FEEL[m.id]).toBeTruthy();
  });
  it('coaches every movement: a set-up, both halves of the rep, a tempo', () => {
    expect(STEP_IDS.slice().sort()).toEqual(Object.keys(MOVES).sort());
    for (const e of EXERCISES) { const s = steps(e); expect(s.set.length, e.id).toBe(3); expect(s.out.name.length).toBeGreaterThan(2); expect(s.out.cue.length, e.id).toBeGreaterThan(8); expect(s.out.secs).toBeGreaterThan(0); if (s.back) { expect(s.back.secs, e.id).toBeGreaterThan(0); expect(s.back.name.length).toBeGreaterThan(1); } }
  });
  it('never asks the figure to do something its limbs can’t reach', () => {
    const bad: string[] = [];
    for (const id of Object.keys(MOVES)) { if (misses(id) > 6) bad.push(`${id} ${misses(id).toFixed(0)}`); for (const f of TECH[id].faults) if (f.not && misses(id, f.not) > 9) bad.push(`${id} / ${f.t} ${misses(id, f.not).toFixed(0)}`); }
    expect(bad).toEqual([]);
  });
  it('says where the hands go the same way in every pose, so nothing gets left behind', () => {
    for (const [id, m] of Object.entries(MOVES)) for (const k of [m.k, ...TECH[id].faults.flatMap((f) => (f.not?.k ? [f.not.k] : []))]) if (!m.v) expect(new Set(k.map((p) => (p.a ? 'a' : p.r ? 'r' : ''))).size, `${id}: ${JSON.stringify(k)}`).toBe(1);
  });
  it('stays inside its frame and above the floor, right and wrong', () => {
    const bad = new Set<string>();
    for (const e of EXERCISES) for (const not of [undefined, ...coaching(e).faults.map((f) => f.not)]) for (const t of [0, 0.25, 0.5, 0.75, 1]) for (const s of frame(e, t, undefined, not)) {
      const pts = s.k === 'path' ? s.pts : s.k === 'line' ? [[s.x1, s.y1], [s.x2, s.y2]] : [[s.x, s.y]];
      for (const [x, y] of pts) { expect(Number.isFinite(x + y)).toBe(true); if (x < -2 || x > 202 || y < -26 || y > (not ? 159 : 157)) bad.add(`${moveFor(e)}${not ? ' wrong' : ''} ${Math.round(x)},${Math.round(y)}`); }
    }
    expect([...bad]).toEqual([]);
  }, 40_000);
  it('draws a mistake differently from the right way', () => {
    for (const [id, t] of Object.entries(TECH)) for (const f of t.faults) {
      if (!f.not || (f.not.secs && !f.not.k)) continue;
      const e = EXERCISES.find((x) => moveFor(x) === id) ?? EXERCISES[0];
      const gap = [0, 0.5, 1].map((k) => JSON.stringify(frame(e, k, id)) !== JSON.stringify(frame(e, k, id, f.not)));
      expect(gap.some(Boolean), `${id}: ${f.t}`).toBe(true);
      expect(jointAt(id, 1, f.at ?? t.watch, f.not).every(Number.isFinite)).toBe(true);
    }
  });
});
