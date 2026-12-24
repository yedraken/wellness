/** Turns joints into a body: tapered limbs, a shaped trunk, muscles with bellies. Pure geometry, so it can be tested. */
export type P = [number, number];
/** Stops along a limb: how far along, how thick on the front, how thick on the back. */
type Stops = [number, number, number][];
const r1 = (n: number) => Math.round(n * 10) / 10;

/** A smooth closed outline through some points. */
export function smooth(p: P[], tight = 0.5): string {
  const n = p.length; let d = `M${r1(p[0][0])} ${r1(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n], k = tight / 3;
    d += `C${r1(b[0] + (c[0] - a[0]) * k)} ${r1(b[1] + (c[1] - a[1]) * k)} ${r1(c[0] - (e[0] - b[0]) * k)} ${r1(c[1] - (e[1] - b[1]) * k)} ${r1(c[0])} ${r1(c[1])}`;
  }
  return `${d}Z`;
}
/** Outline round a line that may bend once (the back does). `front` is which side the first thickness goes on. */
export function outline(path: P[], stops: Stops, front: number, cap: [number, number] = [1, 1], grow = 0): P[] {
  const seg = path.slice(1).map((q, i) => Math.hypot(q[0] - path[i][0], q[1] - path[i][1])), total = seg.reduce((a, b) => a + b, 0) || 1;
  const on = (t: number): { p: P; u: P } => {
    let left = t * total, i = 0; while (i < seg.length - 1 && left > seg[i]) { left -= seg[i]; i++; }
    const a = path[i], b = path[i + 1], L = seg[i] || 1, u: P = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    // Blend the direction near a bend, so a rounded back curves instead of creasing.
    if (path.length > 2) { const c = path[0], e = path[path.length - 1], q = Math.hypot(e[0] - c[0], e[1] - c[1]) || 1, w = 0.45; const x = u[0] * (1 - w) + ((e[0] - c[0]) / q) * w, y = u[1] * (1 - w) + ((e[1] - c[1]) / q) * w, h = Math.hypot(x, y) || 1; return { p: [a[0] + u[0] * left, a[1] + u[1] * left], u: [x / h, y / h] }; }
    return { p: [a[0] + u[0] * left, a[1] + u[1] * left], u };
  };
  const A: P[] = [], B: P[] = [];
  for (const [t, f, b] of stops) { const { p, u } = on(t), nx = -u[1] * front, ny = u[0] * front; A.push([p[0] + nx * (f + grow), p[1] + ny * (f + grow)]); B.push([p[0] - nx * (b + grow), p[1] - ny * (b + grow)]); }
  const s = on(0), e = on(1), r0 = ((stops[0][1] + stops[0][2]) / 2) * cap[0] + grow, r9 = ((stops[stops.length - 1][1] + stops[stops.length - 1][2]) / 2) * cap[1] + grow;
  return [[s.p[0] - s.u[0] * r0, s.p[1] - s.u[1] * r0], ...A, [e.p[0] + e.u[0] * r9, e.p[1] + e.u[1] * r9], ...B.reverse()];
}
export const SHAPE = {
  thigh: [[0, 7.2, 7.6], [0.3, 7.6, 7], [0.7, 6, 5.4], [1, 4.8, 4.6]] as Stops, thighF: [[0, 7.6, 7], [0.3, 7.6, 6.4], [0.7, 6, 5.2], [1, 4.8, 4.6]] as Stops,
  shin: [[0, 4.5, 4.6], [0.27, 4.1, 6], [0.55, 3.5, 4.7], [0.88, 2.7, 2.8], [1, 2.7, 2.8]] as Stops, shinF: [[0, 4.7, 4.5], [0.28, 5.7, 5], [0.6, 4.4, 4], [0.9, 2.7, 2.7], [1, 2.8, 2.8]] as Stops,
  upper: [[0, 5, 5], [0.3, 5, 5.1], [0.75, 4.1, 4.2], [1, 3.7, 3.8]] as Stops, fore: [[0, 3.9, 4], [0.25, 4.4, 4.2], [0.8, 2.8, 2.8], [1, 2.4, 2.4]] as Stops,
  trunk: [[0, 6.4, 8.8], [0.14, 6.6, 8.2], [0.32, 6.2, 6], [0.55, 7.2, 6.6], [0.78, 9.2, 8.1], [0.95, 6.6, 7.2]] as Stops, neck: [[0, 4, 4.6], [1, 3.4, 3.8]] as Stops,
  shorts: [[0, 8, 8.6], [0.3, 8.4, 8], [0.52, 7.8, 7.2]] as Stops,
};
/** The belly of a muscle: thin at both ends, full in the middle. */
export function belly(a: P, b: P, wide: number, peak = 0.45): P[] {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, q = (t: number, w: number): P => [a[0] + dx * t + nx * w, a[1] + dy * t + ny * w], w = wide / 2;
  return [q(0, 0), q(peak * 0.45, w * 0.75), q(peak, w), q(peak + (1 - peak) * 0.55, w * 0.72), q(1, 0), q(peak + (1 - peak) * 0.55, -w * 0.72), q(peak, -w), q(peak * 0.45, -w * 0.75)];
}
/** A shoe: heel under the ankle, toe where the foot points. */
export function shoe(ankle: P, toe: P): P[] {
  const dx = toe[0] - ankle[0], dy = toe[1] - ankle[1], L = Math.hypot(dx, dy) || 1, u: P = [dx / L, dy / L], v: P = [-u[1], u[0]], s = v[1] >= -0.2 ? 1 : -1, q = (a: number, b: number): P => [ankle[0] + u[0] * a + v[0] * b * s, ankle[1] + u[1] * a + v[1] * b * s];
  return [q(-4.6, 0), q(-3.4, -2.8), q(2.6, -3), q(7.4, -0.9), q(11.4, 0.7), q(11.8, 3), q(5, 3.5), q(-3.6, 3.5)];
}
export function oval(c: P, rx: number, ry: number, tilt: number, n = 10): P[] { return Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI, x = Math.cos(a) * rx, y = Math.sin(a) * ry * (Math.sin(a) > 0 ? 0.96 : 1); return [c[0] + x * Math.cos(tilt) - y * Math.sin(tilt), c[1] + x * Math.sin(tilt) + y * Math.cos(tilt)] as P; }); }
