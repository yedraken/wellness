export type FlyView = 'Front' | 'Side' | 'Above';
export type Point = [number, number, number];
export type Screen = [number, number];

/** Coordinates are lateral, height down the figure, distance forwards. Both stations share
 * one arc. Reverse fly starts with the arms closed. Segment lengths and elbow bend stay fixed.
 */
export function flyArm(t: number, rear: boolean, side: number) {
  const angle = (6 + 98 * (rear ? 1 - t : t)) * Math.PI / 180;
  const sh: Point = [side * 15, 67, 0];
  const el: Point = [sh[0] + side * 22 * Math.cos(angle - 0.16), 70, 22 * Math.sin(angle - 0.16)];
  const hand: Point = [el[0] + side * 21 * Math.cos(angle + 0.16), rear ? 67 : 72, el[2] + 21 * Math.sin(angle + 0.16)];
  return { sh, el, hand };
}
export function project(view: FlyView, [x, y, z]: Point): Screen {
  if (view === 'Above') return [100 + x, 95 - z];
  if (view === 'Side') return [91 + z, y];
  return [100 + x, y + 0.09 * z];
}
