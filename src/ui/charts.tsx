import { amount, counts } from '../core/amount';
import { useRef, useState } from 'react';
import { fromKey } from '../core/dates';
import { exercise } from '../core/exercises';
import { historyOf, working } from '../core/progress';
import { e1rm } from '../core/stats';
import { MUSCLES, type Muscle } from '../core/types';
import { useStore } from '../app/store';

export interface Pt { day: string; y: number; dot?: number }
const short = (d: string) => fromKey(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export function LineChart({ pts, unit, label, dots }: { pts: Pt[]; unit: string; label: string; dots?: string }) {
  const [at, setAt] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const W = 560, H = 210, L = 40, R = 14, T = 14, B = 28;
  const t = pts.map((p) => fromKey(p.day).getTime());
  const vals = pts.flatMap((p) => [p.y, p.dot ?? p.y]);
  const lo0 = Math.min(...vals), hi0 = Math.max(...vals), pad = Math.max((hi0 - lo0) * 0.15, hi0 * 0.01, 0.5);
  const raw = (hi0 - lo0 + 2 * pad) / 3, mag = 10 ** Math.floor(Math.log10(raw)), stepv = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= raw)!;
  const lo = Math.max(0, Math.floor((lo0 - pad) / stepv) * stepv), hi = Math.ceil((hi0 + pad) / stepv) * stepv;
  const x = (i: number) => L + (t.length < 2 || t[t.length - 1] === t[0] ? 0.5 : (t[i] - t[0]) / (t[t.length - 1] - t[0])) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const ticks: number[] = []; for (let v = lo; v <= hi + 1e-9; v += stepv) ticks.push(Math.round(v * 100) / 100);
  const move = (cx: number) => { const r = svg.current!.getBoundingClientRect(), px = ((cx - r.left) / r.width) * W; let b = 0; pts.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(b) - px)) b = i; }); setAt(b); };
  const s = at !== null && at < pts.length ? pts[at] : pts[pts.length - 1];
  return (
    <figure>
      <figcaption className="flex items-baseline justify-between gap-3 mb-1"><span className="font-medium">{label}</span><span aria-live="polite"><span className="num">{s.y} {unit}</span> <span className="text-soft">{short(s.day)}{s.dot !== undefined && s.dot !== s.y ? `, scales said ${s.dot}` : ''}</span></span></figcaption>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="w-full block touch-pan-y" role="img" aria-label={`${label}: ${pts[0].y} ${unit} on ${short(pts[0].day)}, ${pts[pts.length - 1].y} ${unit} on ${short(pts[pts.length - 1].day)}`} onPointerMove={(e) => move(e.clientX)} onPointerDown={(e) => move(e.clientX)} onPointerLeave={() => setAt(null)}>
        {ticks.map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={L - 7} y={y(v) + 4.5} textAnchor="end" fontSize="13" fill="var(--soft)">{v}</text></g>)}
        <text x={L} y={H - 7} fontSize="13" fill="var(--soft)">{short(pts[0].day)}</text>{pts.length > 1 && <text x={W - R} y={H - 7} fontSize="13" textAnchor="end" fill="var(--soft)">{short(pts[pts.length - 1].day)}</text>}
        {dots && pts.map((p, i) => p.dot !== undefined && <circle key={i} cx={x(i)} cy={y(p.dot)} r="3" fill="var(--soft)" opacity=".5" />)}
        <polyline points={pts.map((p, i) => `${x(i)},${y(p.y)}`).join(' ')} fill="none" stroke="var(--mark)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {at !== null && at < pts.length && <line x1={x(at)} x2={x(at)} y1={T} y2={H - B} stroke="var(--soft)" strokeWidth="1" />}
        <circle cx={x(at !== null && at < pts.length ? at : pts.length - 1)} cy={y(s.y)} r="5" fill="var(--mark)" stroke="var(--ground)" strokeWidth="2" />
      </svg>
      {dots && <p className="text-soft text-[0.9375rem]">{dots}</p>}
      <details><summary className="min-h-11 inline-flex items-center text-link">See the numbers</summary><table className="w-full max-w-sm"><tbody>{[...pts].reverse().slice(0, 40).map((p, i) => <tr key={i} className="border-t border-line"><th className="text-left font-normal py-1.5">{short(p.day)}</th><td className="text-right">{p.y} {unit}</td></tr>)}</tbody></table></details>
    </figure>
  );
}
export function ExerciseChart({ id }: { id: string }) {
  const { sessions } = useStore();
  const e = exercise(id);
  if (e.kind === 'band') return null; // band sets aren't comparable from one band to the next
  const w = e.kind !== 'bodyweight' && e.kind !== 'time';
  const pts = historyOf(id, sessions).reverse().map(({ day, log }) => { const v = Math.max(0, ...working(log).map((s) => (w ? e1rm(s.kg ?? 0, s.reps ?? 0) ?? 0 : amount(e, s)))); return { day, y: Math.round(v * 10) / 10 }; }).filter((p) => p.y > 0);
  if (pts.length < 2) return null;
  return <div className="mt-5"><LineChart pts={pts} unit={w ? 'kg' : counts(e).short.trim() || 'reps'} label={w ? 'Estimated one-rep best' : e.far ? 'Furthest' : e.kind === 'time' ? 'Longest' : 'Most reps'} /></div>;
}
export function MuscleBars({ sets }: { sets: Record<Muscle, number> }) {
  const max = Math.max(12, ...Object.values(sets));
  return (
    <div role="list" aria-label="Sets for each muscle this week" className="relative">
      {MUSCLES.map((m) => { const n = sets[m.id] ?? 0; return (
        <div key={m.id} role="listitem" className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-2 h-8" title={`${m.name}: ${n} sets`}>
          <span>{m.name}</span><span className="relative h-full"><span className="absolute inset-y-0 border-l border-dashed border-soft" style={{ left: `${(10 / max) * 100}%` }} /><span className="absolute left-0 top-1/2 -translate-y-1/2 h-3.5 rounded-r-[4px]" style={{ width: `${(n / max) * 100}%`, background: 'var(--mark)' }} /></span><span className="num text-right">{n % 1 ? n.toFixed(1) : n}</span>
        </div>); })}
    </div>
  );
}
