import { expect, it } from 'vitest';
import { flyArm, project, type Point } from '../src/core/fly';

const length = (a: Point, b: Point) => Math.hypot(...a.map((n, i) => n - b[i]));
it('keeps the same elbow bend and reach across the sweep and all cameras', () => {
  for (const rear of [false, true]) for (const side of [-1, 1]) {
    const start = flyArm(0, rear, side);
    for (let i = 0; i <= 20; i++) {
      const { sh, el, hand } = flyArm(i / 20, rear, side);
      expect(length(sh, hand)).toBeCloseTo(length(start.sh, start.hand));
      expect(length(sh, el)).toBeCloseTo(length(start.sh, start.el));
      expect(length(el, hand)).toBeCloseTo(length(start.el, start.hand));
      for (const view of ['Front', 'Side', 'Above'] as const) for (const pt of [sh, el, hand]) {
        const [x, y] = project(view, pt);
        expect(x > 26 && x < 174 && y > 31 && y < 130).toBe(true);
      }
    }
  }
});
it('closes a chest fly and opens a rear delt fly', () => {
  const x = (t: number, rear: boolean) => flyArm(t, rear, 1).hand[0];
  expect(x(1, false)).toBeLessThan(x(0, false));
  expect(x(1, true)).toBeGreaterThan(x(0, true));
  expect(x(1, false)).toBeCloseTo(x(0, true));
});
