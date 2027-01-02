import { expect, it } from 'vitest';
import { alternateView, frame, jointAt, moveFor } from '../src/core/moves';
import { exercise } from '../src/core/exercises';

it('preserves the rep phase between side and alternate views with the same height for each moving load', () => {
  for (const id of ['squat', 'frontsquat', 'bench', 'dbbench', 'pulldown', 'underpull', 'neutralpull', 'widepulldown', 'closepulldown']) {
    const e = exercise(id), m = moveFor(e), camera = alternateView(id)!;
    const joint = camera.camera!.name === 'Front' ? 'hip' : 'hand';
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      expect(jointAt(m, t, joint, camera)[1], id).toBeCloseTo(jointAt(m, t, joint)[1]);
      const shapes = frame(e, t, m, camera);
      expect(shapes, id).not.toEqual(frame(e, t));
      for (const shape of shapes) {
        const pts = shape.k === 'path' ? shape.pts : shape.k === 'line' ? [[shape.x1, shape.y1], [shape.x2, shape.y2]] : [[shape.x, shape.y]];
        if (pts.some(([x, y]) => !(x >= -2 && x <= 202 && y >= -26 && y <= 157))) throw Error(id + ' clipped at ' + t);
      }
    }
  }
});

it('distinguishes grips and keeps the barbell grip fixed while dumbbells converge', () => {
  const hand = (id: string, t: number) => jointAt(moveFor(exercise(id)), t, 'hand', alternateView(id))[0];
  expect(hand('closepulldown', 1)).toBeLessThan(hand('pulldown', 1));
  expect(hand('widepulldown', 1)).toBeGreaterThan(hand('pulldown', 1));
  expect(hand('bench', 0)).toEqual(hand('bench', 1));
  expect(hand('dbbench', 0)).toBeLessThan(hand('dbbench', 1));
  expect(alternateView('onearmpulldown')).toBeUndefined();
});
