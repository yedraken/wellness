import type { SceneId } from '../core/sounds';

/**
 * The pictures behind the soundscapes, drawn a frame at a time from a few shapes, like the exercise figures. Nothing flashes:
 * lightning is a slow lift in the sky over a couple of seconds, a long way under what could trouble anyone.
 */
type C = CanvasRenderingContext2D;
export type Painter = (c: C, w: number, h: number, t: number) => void;
const rnd = (seed: number) => { let a = seed; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };
const many = <T>(n: number, seed: number, f: (r: () => number, i: number) => T): T[] => { const r = rnd(seed); return Array.from({ length: n }, (_, i) => f(r, i)); };
const sky = (c: C, w: number, h: number, stops: [number, string][]) => { const g = c.createLinearGradient(0, 0, 0, h); stops.forEach(([a, x]) => g.addColorStop(a, x)); c.fillStyle = g; c.fillRect(0, 0, w, h); };
const glow = (c: C, x: number, y: number, r: number, colour: string, a: number) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${colour},${a})`); g.addColorStop(1, `rgba(${colour},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
/** Drops running down glass: slow, stopping and starting. */
function glass(c: C, w: number, h: number, t: number, drops: { x: number; s: number; o: number; l: number }[], a = 0.35) {
  c.lineCap = 'round';
  for (const d of drops) { const y = ((t * d.s + d.o + 0.04 * Math.sin(t * 1.3 + d.o * 9)) % 1.25) - 0.12, x = (d.x + 0.004 * Math.sin(y * 22 + d.o * 6)) * w; c.strokeStyle = `rgba(210,225,240,${a * 0.5})`; c.lineWidth = 1 + d.l * 1.6; c.beginPath(); c.moveTo(x, (y - 0.03 - d.l * 0.06) * h); c.lineTo(x, y * h); c.stroke(); c.fillStyle = `rgba(230,240,250,${a})`; c.beginPath(); c.arc(x, y * h, 1.4 + d.l * 2.2, 0, 7); c.fill(); }
}

const lights = many(26, 7, (r) => ({ x: r(), y: 0.3 + r() * 0.4, r: 0.02 + r() * 0.05, c: ['242,184,7', '255,210,150', '200,80,70', '140,175,255'][Math.floor(r() * 4)], p: r() * 6 })), drops = many(46, 11, (r) => ({ x: r(), s: 0.03 + r() * 0.07, o: r() * 1.25, l: r() }));
const cafe: Painter = (c, w, h, t) => {
  sky(c, w, h, [[0, '#141a24'], [0.6, '#27303d'], [1, '#1b1613']]);
  for (const l of lights) glow(c, l.x * w, l.y * h, l.r * Math.max(w, h) * 1.4, l.c, 0.3 + 0.06 * Math.sin(t * 0.4 + l.p));
  glass(c, w, h * 0.78, t, drops);
  c.fillStyle = '#0f0d0c'; c.fillRect(w * 0.49, 0, Math.max(6, w * 0.012), h * 0.78); c.fillStyle = '#2b1f17'; c.fillRect(0, h * 0.78, w, h * 0.22); c.fillStyle = '#3a2a1e'; c.fillRect(0, h * 0.78, w, h * 0.018);
  const s = Math.min(w, h) * 0.13, x = w * 0.7, y = h * 0.86; glow(c, x, y - s * 0.4, s * 3.4, '255,190,110', 0.16);
  c.fillStyle = '#d9d4cb'; c.beginPath(); c.ellipse(x, y + s * 0.62, s * 1.15, s * 0.2, 0, 0, 7); c.fill(); c.fillStyle = '#f2eee6'; c.beginPath(); c.moveTo(x - s * 0.7, y - s * 0.4); c.quadraticCurveTo(x - s * 0.6, y + s * 0.62, x, y + s * 0.62); c.quadraticCurveTo(x + s * 0.6, y + s * 0.62, x + s * 0.7, y - s * 0.4); c.fill(); c.strokeStyle = '#f2eee6'; c.lineWidth = s * 0.13; c.beginPath(); c.arc(x + s * 0.72, y - s * 0.02, s * 0.25, -1.4, 1.5); c.stroke(); c.fillStyle = '#4a2d1b'; c.beginPath(); c.ellipse(x, y - s * 0.4, s * 0.66, s * 0.13, 0, 0, 7); c.fill();
  c.lineWidth = s * 0.09; for (let i = 0; i < 3; i++) { c.strokeStyle = `rgba(240,235,225,${0.1 + 0.05 * Math.sin(t * 0.7 + i)})`; c.beginPath(); for (let k = 0; k <= 12; k++) { const u = k / 12, px = x + (i - 1) * s * 0.3 + Math.sin(u * 5 + t * 0.8 + i * 2) * s * 0.16 * u, py = y - s * 0.55 - u * s * 1.7; if (k) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); }
};
const books = many(420, 23, (r) => ({ w: 0.5 + r() * 0.8, h: 0.68 + r() * 0.26, c: ['#5b2f2a', '#2c3f57', '#36503f', '#6a5530', '#43324f', '#4a4a48', '#7a4a2e'][Math.floor(r() * 7)], gilt: r() < 0.3 })), dust = many(34, 31, (r) => ({ x: r(), y: r(), s: 0.004 + r() * 0.01, p: r() * 6 }));
const library: Painter = (c, w, h, t) => {
  c.fillStyle = '#15110e'; c.fillRect(0, 0, w, h);
  const rows = 6, rh = (h * 0.9) / rows, bw = Math.max(9, w / 62); let n = 0;
  for (let i = 0; i < rows; i++) { let x = -bw; const base = (i + 1) * rh - rh * 0.08; while (x < w) { const b = books[n++ % books.length], width = bw * b.w; c.fillStyle = b.c; c.fillRect(x, base - rh * 0.86 * b.h, width - 1.5, rh * 0.86 * b.h); if (b.gilt) { c.fillStyle = 'rgba(222,184,110,.5)'; c.fillRect(x + 1, base - rh * 0.7 * b.h, width - 3.5, 2); } x += width; } c.fillStyle = '#2d2119'; c.fillRect(0, base, w, rh * 0.08); }
  const shade = c.createLinearGradient(0, 0, w, 0); shade.addColorStop(0, 'rgba(8,6,5,.82)'); shade.addColorStop(0.45, 'rgba(8,6,5,.35)'); shade.addColorStop(1, 'rgba(8,6,5,.78)'); c.fillStyle = shade; c.fillRect(0, 0, w, h);
  const lx = w * 0.42, ly = h * 0.72, s = Math.min(w, h); glow(c, lx, ly, s * 0.75, '255,196,110', 0.33 + 0.01 * Math.sin(t * 0.9)); c.fillStyle = '#241a13'; c.fillRect(0, h * 0.9, w, h * 0.1);
  c.fillStyle = '#b8892f'; c.fillRect(lx - s * 0.006, ly + s * 0.02, s * 0.012, h * 0.9 - ly - s * 0.02); c.beginPath(); c.ellipse(lx, h * 0.9, s * 0.055, s * 0.012, 0, 0, 7); c.fill(); c.fillStyle = '#2d6a4a'; c.beginPath(); c.moveTo(lx - s * 0.11, ly + s * 0.02); c.quadraticCurveTo(lx - s * 0.1, ly - s * 0.05, lx, ly - s * 0.055); c.quadraticCurveTo(lx + s * 0.1, ly - s * 0.05, lx + s * 0.11, ly + s * 0.02); c.fill();
  const cx = w * 0.82, cy = h * 0.2, cr = s * 0.085, now = new Date(); c.fillStyle = '#e8e0cf'; c.strokeStyle = '#6b4a26'; c.lineWidth = cr * 0.16; c.beginPath(); c.arc(cx, cy, cr, 0, 7); c.fill(); c.stroke();
  const hand = (turn: number, l: number, lw: number) => { c.strokeStyle = '#2a211a'; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(turn * Math.PI * 2) * cr * l, cy - Math.cos(turn * Math.PI * 2) * cr * l); c.stroke(); }; hand((now.getHours() % 12) / 12 + now.getMinutes() / 720, 0.48, cr * 0.09); hand(now.getMinutes() / 60, 0.72, cr * 0.06);
  for (const d of dust) { const x = ((d.x + t * d.s * 0.3) % 1) * w, y = ((d.y - t * d.s + 9) % 1) * h, near = Math.max(0, 1 - Math.hypot(x - lx, y - ly) / (s * 0.6)); c.fillStyle = `rgba(255,225,170,${0.45 * near})`; c.beginPath(); c.arc(x, y, 1.3, 0, 7); c.fill(); }
};
const trees = [0, 1, 2].map((d) => many(14 - d * 3, 41 + d, (r, i) => ({ x: (i + r() * 0.7) / (13 - d * 3), w: (0.012 + r() * 0.01) * (1 + d * 0.9), top: 0.02 + r() * 0.2, p: r() * 6 }))), fall = many(18, 57, (r) => ({ x: r(), o: r(), s: 0.018 + r() * 0.03, p: r() * 6, c: r() < 0.5 ? '190,170,80' : '120,150,80' }));
const forest: Painter = (c, w, h, t) => {
  sky(c, w, h, [[0, '#9fb7a0'], [0.45, '#7c9a7e'], [1, '#2f4434']]);
  for (let i = 0; i < 5; i++) { const x = w * (0.12 + i * 0.2 + 0.015 * Math.sin(t * 0.12 + i)), a = 0.1 + 0.05 * Math.sin(t * 0.2 + i * 1.7); c.fillStyle = `rgba(250,245,205,${a})`; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + w * 0.06, 0); c.lineTo(x - w * 0.02, h); c.lineTo(x - w * 0.2, h); c.fill(); }
  trees.forEach((l, d) => { const dark = ['#67846a', '#3e5a45', '#1e3126'][d]; for (const x of l) { const sway = Math.sin(t * 0.35 + x.p) * 0.004 * (d + 1) * w, tx = x.x * w; c.fillStyle = dark; c.beginPath(); c.moveTo(tx - x.w * w * 0.7, h); c.lineTo(tx - x.w * w * 0.32 + sway, 0); c.lineTo(tx + x.w * w * 0.32 + sway, 0); c.lineTo(tx + x.w * w * 0.7, h); c.fill(); for (let k = 0; k < 5; k++) { const y = h * (x.top + k * 0.085 * (1 + d * 0.15)), r = w * (0.035 + d * 0.016) * (0.7 + (k % 3) * 0.2); c.beginPath(); c.ellipse(tx + sway * (1.4 - k * 0.15) + Math.sin(k * 2.4 + x.p) * r * 0.9, y, r, r * 0.55, 0, 0, 7); c.fill(); } } });
  c.fillStyle = '#16251c'; c.beginPath(); c.moveTo(0, h * 0.86); c.quadraticCurveTo(w * 0.3, h * 0.8, w * 0.55, h * 0.87); c.quadraticCurveTo(w * 0.8, h * 0.93, w, h * 0.85); c.lineTo(w, h); c.lineTo(0, h); c.fill();
  c.lineWidth = 2; for (let i = 0; i < 9; i++) { c.strokeStyle = `rgba(190,215,210,${0.14 + 0.08 * Math.sin(t * 1.1 + i * 1.9)})`; const y = h * (0.915 + i * 0.009), x0 = w * (0.22 + ((i * 0.37 + t * 0.012) % 0.5)); c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo(x0 + w * 0.05, y - 3, x0 + w * 0.12, y); c.stroke(); }
  for (const f of fall) { const u = (f.o + t * f.s) % 1, x = (f.x + Math.sin(u * 9 + f.p) * 0.03) * w; c.save(); c.translate(x, u * h); c.rotate(Math.sin(t * 0.9 + f.p) * 1.2); c.fillStyle = `rgba(${f.c},.8)`; c.beginPath(); c.ellipse(0, 0, 5, 2.4, 0, 0, 7); c.fill(); c.restore(); }
};
const rain = many(150, 71, (r) => ({ x: r() * 1.2, o: r(), s: 0.9 + r() * 0.7, l: 0.025 + r() * 0.035 })), clouds = many(16, 83, (r) => ({ x: r() * 1.3, y: r() * 0.42, r: 0.12 + r() * 0.17, s: 0.002 + r() * 0.004 }));
const storm: Painter = (c, w, h, t) => {
  // Every 23 seconds or so, the clouds lift and fall over about three.
  const u = (t % 23) / 3.2, lift = u < 1 ? Math.sin(Math.PI * u) ** 2 * 0.16 : 0;
  sky(c, w, h, [[0, '#10141b'], [0.55, '#1f2833'], [1, '#141a20']]); const m = Math.max(w, h);
  for (const k of clouds) glow(c, (((k.x + t * k.s) % 1.4) - 0.2) * w, k.y * h, k.r * m, '96,110,130', 0.28 + lift);
  c.fillStyle = '#0a0e12'; c.beginPath(); c.moveTo(0, h * 0.84); for (let i = 0; i <= 14; i++) c.lineTo((i / 14) * w, h * (0.82 - 0.035 * Math.sin(i * 1.7) - 0.02 * Math.sin(i * 3.1))); c.lineTo(w, h); c.lineTo(0, h); c.fill();
  c.lineWidth = 1.2; c.strokeStyle = 'rgba(175,195,215,.26)'; c.beginPath(); for (const d of rain) { const y = ((d.o + t * d.s) % 1.1) - 0.06, x = (d.x - y * 0.13) * w; c.moveTo(x, y * h); c.lineTo(x - d.l * 0.13 * h, (y + d.l) * h); } c.stroke();
  glass(c, w, h, t, drops, 0.3); const f = Math.max(10, w * 0.018); c.fillStyle = '#05070a'; c.fillRect(0, 0, f, h); c.fillRect(w - f, 0, f, h); c.fillRect(0, 0, w, f); c.fillRect(0, h - f, w, f); c.fillRect(w / 2 - f / 2, 0, f, h); c.fillRect(0, h * 0.42, w, f * 0.8);
};
const stars = many(220, 97, (r) => ({ x: r(), y: r(), r: 0.4 + r() * 1.3, p: r() * 6, s: 0.3 + r() * 0.7 })), lamps = many(16, 103, (r) => ({ c: ['#6fd198', '#f2b807', '#8db2ff'][Math.floor(r() * 3)], p: r() * 6 }));
const space: Painter = (c, w, h, t) => {
  c.fillStyle = '#05070d'; c.fillRect(0, 0, w, h); const s = Math.min(w, h), m = Math.max(w, h);
  for (const x of stars) { c.fillStyle = `rgba(225,232,255,${0.45 + 0.25 * Math.sin(t * 0.5 * x.s + x.p)})`; c.beginPath(); c.arc(((x.x + t * 0.0012 * x.s) % 1) * w, x.y * h, x.r, 0, 7); c.fill(); }
  const px = w * 0.3, py = h * 1.18, pr = m * 0.62; const halo = c.createRadialGradient(px, py, pr * 0.97, px, py, pr * 1.12); halo.addColorStop(0, 'rgba(110,170,255,.55)'); halo.addColorStop(1, 'rgba(110,170,255,0)'); c.fillStyle = halo; c.beginPath(); c.arc(px, py, pr * 1.12, 0, 7); c.fill();
  const land = c.createLinearGradient(px, py - pr, px, py); land.addColorStop(0, '#3d6ea8'); land.addColorStop(0.35, '#1c3a63'); land.addColorStop(1, '#081222'); c.fillStyle = land; c.beginPath(); c.arc(px, py, pr, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(px, py, pr, 0, 7); c.clip(); for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(235,242,255,.13)'; c.beginPath(); c.ellipse(px + (((i * 0.23 + t * 0.0025) % 2) - 1) * pr, py - pr * (0.93 - i * 0.05), pr * 0.24, pr * 0.018, -0.05, 0, 7); c.fill(); } c.restore();
  const b = s * 0.055; c.strokeStyle = '#1b2229'; c.lineWidth = b * 2; c.strokeRect(b * 0.4, b * 0.4, w - b * 0.8, h - b * 0.8); c.strokeStyle = '#39444d'; c.lineWidth = 2; c.strokeRect(b * 1.45, b * 1.45, w - b * 2.9, h - b * 2.9);
  lamps.forEach((l, i) => { c.globalAlpha = 0.45 + 0.35 * Math.sin(t * 0.45 + l.p); c.fillStyle = l.c; c.fillRect(w * (0.08 + i * 0.054), h - b * 0.85, w * 0.02, b * 0.22); }); c.globalAlpha = 1;
};
const sparks = many(26, 113, (r) => ({ x: r() - 0.5, s: 0.1 + r() * 0.16, o: r(), p: r() * 6 }));
const fire: Painter = (c, w, h, t) => {
  c.fillStyle = '#17100d'; c.fillRect(0, 0, w, h); const s = Math.min(w, h * 0.9), cx = w / 2, base = h * 0.8, fw = s * 0.36, f = 0.94 + 0.04 * Math.sin(t * 2.1) + 0.03 * Math.sin(t * 3.7 + 1);
  const bh = Math.max(16, h / 22), bl = bh * 2.6; for (let y = 0, i = 0; y < h; y += bh, i++) for (let x = i % 2 ? -bl / 2 : 0; x < w; x += bl) { const k = ((i * 7 + Math.round(x / bl) * 13) % 5) / 5; c.fillStyle = `rgb(${58 + k * 14},${36 + k * 8},${29 + k * 6})`; c.fillRect(x + 1.5, y + 1.5, bl - 3, bh - 3); }
  c.fillStyle = '#0a0605'; c.beginPath(); c.moveTo(cx - fw * 1.35, base); c.lineTo(cx - fw * 1.35, base - s * 0.42); c.quadraticCurveTo(cx, base - s * 0.75, cx + fw * 1.35, base - s * 0.42); c.lineTo(cx + fw * 1.35, base); c.fill();
  glow(c, cx, base - s * 0.12, s * 0.95, '255,130,50', 0.42 * f); c.fillStyle = '#2c1c14'; c.fillRect(0, base, w, h - base); glow(c, cx, base + s * 0.05, s * 0.8, '255,140,60', 0.2 * f);
  c.save(); c.globalCompositeOperation = 'lighter';
  [['200,50,20', 1, 0.3], ['245,120,30', 0.74, 0.36], ['255,205,90', 0.45, 0.42]].forEach(([col, size, a], l) => { for (let i = 0; i < 7; i++) { const x = cx + (i - 3) * fw * 0.24 * (size as number), tall = s * 0.33 * (size as number) * (1 - Math.abs(i - 3) * 0.17) * (0.86 + 0.14 * Math.sin(t * (1.7 + i * 0.23) + i * 2 + l)), lean = Math.sin(t * 1.2 + i * 1.4 + l) * fw * 0.09, ww = fw * 0.17 * (size as number) + s * 0.01; const g = c.createLinearGradient(0, base, 0, base - tall); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(x - ww, base - s * 0.03); c.quadraticCurveTo(x - ww * 1.2 + lean * 0.4, base - tall * 0.5, x + lean, base - tall); c.quadraticCurveTo(x + ww * 1.2 + lean * 0.4, base - tall * 0.5, x + ww, base - s * 0.03); c.fill(); } });
  for (const k of sparks) { const u = (k.o + t * k.s) % 1; c.fillStyle = `rgba(255,190,90,${0.8 * (1 - u) * Math.min(1, u * 6)})`; c.beginPath(); c.arc(cx + (k.x * fw + Math.sin(u * 7 + k.p) * fw * 0.16) * (0.7 + u), base - s * 0.06 - u * s * 0.42, 1.6, 0, 7); c.fill(); } c.restore();
  const log = (x: number, y: number, l: number, turn: number) => { c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = '#3b2418'; c.beginPath(); c.roundRect(-l / 2, -s * 0.026, l, s * 0.052, s * 0.026); c.fill(); c.fillStyle = `rgba(255,110,40,${0.3 * f})`; c.fillRect(-l * 0.4, -s * 0.022, l * 0.8, s * 0.007); c.fillStyle = '#7a5434'; c.beginPath(); c.ellipse(l / 2 - s * 0.012, 0, s * 0.014, s * 0.024, 0, 0, 7); c.fill(); c.restore(); }; log(cx - fw * 0.2, base - s * 0.02, fw * 1.5, 0.05); log(cx + fw * 0.2, base - s * 0.05, fw * 1.35, -0.13);
};
export const PAINT: Record<SceneId, Painter> = { cafe, library, forest, storm, space, fire };
