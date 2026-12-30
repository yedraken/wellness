import { amount, counts } from '../core/amount';
import { useRef, useState } from 'react';
import type { Bucket } from '../core/calories';
import { dayKey, fromKey, niceDay } from '../core/dates';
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
/** A clean step for an axis from nothing up to `max`, in three or four lines. */
const stepFor = (max: number) => { const raw = max / 3, mag = 10 ** Math.floor(Math.log10(raw)); return [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= raw * 0.8)!; };
/** A bar for each day, week or month. Point, tap or use the arrow keys to read one. Hollow ones are still going or only half logged. */
export function BarChart({ data, label, by, say, target }: { data: Bucket[]; label: string; by: 'day' | 'week' | 'month'; say: (v: number) => string; target?: number }) {
  const last = data.reduce((a, d, i) => (d.v !== null ? i : a), data.length - 1), [at, setAt] = useState<number | null>(null), plot = useRef<HTMLDivElement>(null);
  const i = at !== null && at < data.length ? at : last, d = data[i], top = Math.max(1, target ?? 0, ...data.map((x) => x.v ?? 0)), step = stepFor(top), max = Math.ceil(top / step) * step;
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, k) => k * step), pc = (v: number) => `${(v / max) * 100}%`;
  const when = (b: Bucket, tight?: boolean) => (by === 'day' ? (tight ? short(b.from) : niceDay(b.from)) : by === 'week' ? `${tight ? '' : 'Week of '}${short(b.from)}` : fromKey(b.from).toLocaleDateString('en-GB', { month: 'short', ...(tight && data.length <= 12 ? {} : { year: 'numeric' }) }));
  const note = (b: Bucket) => (!b.part ? '' : by !== 'day' || b.to > dayKey() ? ', so far' : ', half logged');
  const move = (x: number) => { const r = plot.current!.getBoundingClientRect(); setAt(Math.min(data.length - 1, Math.max(0, Math.floor(((x - r.left) / r.width) * data.length)))); };
  const seen = data.filter((x) => x.v !== null);
  return (
    <figure>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 mb-3"><span className="font-medium">{label}</span><span aria-live="polite"><span className="num">{d.v === null ? 'Nothing logged' : say(d.v)}</span> <span className="text-soft">{when(d)}{note(d)}</span></span></figcaption>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
        <div className="relative h-44 text-soft text-[0.8125rem] leading-none" aria-hidden="true"><span className="invisible">{max.toLocaleString('en-GB')}</span>{ticks.map((t) => <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: pc(t) }}>{t.toLocaleString('en-GB')}</span>)}</div>
        <div ref={plot} className="relative h-44 touch-pan-y" tabIndex={0} role="img" aria-label={`${label}. ${seen.length ? `${when(seen[0])}: ${say(seen[0].v!)}. ${when(seen[seen.length - 1])}: ${say(seen[seen.length - 1].v!)}.` : 'Nothing logged.'} The numbers are in the table below.`}
          onPointerMove={(e) => move(e.clientX)} onPointerDown={(e) => move(e.clientX)} onPointerLeave={(e) => e.pointerType === 'mouse' && setAt(null)} onBlur={() => setAt(null)} onKeyDown={(e) => { const k = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (k) { e.preventDefault(); setAt(Math.min(data.length - 1, Math.max(0, i + k))); } }}>
          {ticks.map((t) => <span key={t} className="absolute inset-x-0 border-t border-line" style={{ bottom: pc(t) }} />)}
          <div className="absolute inset-0 flex items-end gap-[2px]">{data.map((x, k) => <span key={x.from} className="flex-1 min-w-0 h-full flex items-end justify-center">{x.v !== null && <span className="w-full max-w-6 rounded-t-[4px]" style={{ height: `max(2px, ${pc(x.v)})`, opacity: at === null || k === i ? 1 : 0.5, ...(x.part ? { border: '2px solid var(--mark)', borderBottom: 0 } : { background: 'var(--mark)' }) }} />}</span>)}</div>
          {target ? <span className="absolute inset-x-0 border-t-[1.5px] border-dashed border-soft pointer-events-none" style={{ bottom: pc(target) }} /> : null}
        </div>
        <span /><div className="flex justify-between text-soft text-[0.8125rem] mt-1.5"><span>{when(data[0], true)}</span><span>{by === 'day' ? 'Today' : by === 'week' ? 'This week' : 'This month'}</span></div>
      </div>
      {(target || seen.some((x) => x.part)) && <p className="flex flex-wrap gap-x-4 text-soft text-[0.875rem] mt-2">{target ? <span className="inline-flex items-center gap-1.5"><span className="w-5 border-t-[1.5px] border-dashed border-soft" aria-hidden="true" />Target, {say(target)}</span> : null}{seen.some((x) => x.part) && <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-[3px] border-2 border-[var(--mark)]" aria-hidden="true" />{by === 'day' ? 'Today so far, or half logged' : 'Still going'}</span>}</p>}
      <details><summary className="min-h-11 inline-flex items-center text-link">See the numbers</summary><table className="w-full max-w-sm"><tbody>{[...seen].reverse().map((x) => <tr key={x.from} className="border-t border-line"><th className="text-left font-normal py-1.5">{when(x)}{note(x)}</th><td className="text-right">{say(x.v!)}</td></tr>)}</tbody></table></details>
    </figure>
  );
}
