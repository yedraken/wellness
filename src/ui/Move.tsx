import { Check, ExternalLink, Pause, Play, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { frame, jointAt, moveFor, movePeriod, type Ink, type Joint, type Move, type Shape } from '../core/moves';
import { coaching, type Fault } from '../core/technique';
import type { Exercise } from '../core/types';

const INK: Record<Ink, string> = { edge: '#1a1e21', body: '#dfe5e8', hot: '#f2b807', kit: '#5d6a72', steel: '#a9b3b9', plate: '#d8473f', band: '#3fae74', floor: '#465057' };
const draw = (s: Shape, i: number) => {
  const c = s.far ? '#7d8990' : INK[s.c];
  if (s.k === 'line') return <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={c} strokeWidth={s.w} strokeLinecap="round" />;
  return s.ring ? <g key={i}><circle cx={s.x} cy={s.y} r={s.r - s.ring} fill={c} opacity=".3" /><circle cx={s.x} cy={s.y} r={s.r - s.ring / 2} fill="none" stroke={c} strokeWidth={s.ring} /></g> : <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={c} />;
};
/** Crops to where the action is, so a floor exercise isn't a tiny figure under an empty sky. */
function crop(all: Shape[], pad: number, ratio?: number): string {
  let a = 200, b = 0, c = 200;
  const d = 151;
  for (const s of all) {
    if (s.c === 'floor') continue;
    const q = s.k === 'line' ? [[s.x1, s.y1, s.w / 2], [s.x2, s.y2, s.w / 2]] : [[s.x, s.y, s.r]];
    for (const [x, y, r] of q) { a = Math.min(a, x - r); b = Math.max(b, x + r); c = Math.min(c, y - r); }
  }
  a = Math.max(0, a - pad); b = Math.min(200, b + pad); c = Math.max(-22, c - pad);
  let w = b - a, h = d - c + 3;
  // Never closer than this, or little movements look huge; and keep the shape the space expects.
  const want = ratio ?? Math.min(1.75, Math.max(1.136, w / h));
  if (w < 104) w = 104; if (w / h < want) w = h * want; else h = w / want;
  if (w > 200) { w = 200; h = w / want; }
  const x = Math.min(200 - w, Math.max(0, (a + b) / 2 - w / 2));
  return `${x} ${d + 3 - h} ${w} ${h}`;
}
const span = (e: Exercise, m: string, nots: (Partial<Move> | undefined)[]) => nots.flatMap((n) => [0, 0.5, 1].flatMap((t) => frame(e, t, m, n)));
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 0 to 1 and back, pausing for a moment at each end the way a good rep does. */
function useRep(secs: number, on: boolean) {
  const [t, setT] = useState(on ? 0 : 1);
  useEffect(() => {
    if (!on) return;
    let id = 0, last = 0;
    const from = performance.now();
    const tick = (now: number) => { id = requestAnimationFrame(tick); if (now - last < 30) return; last = now; const p = ((now - from) / 1000 / secs) % 1, w = p < 0.5 ? p * 2 : 2 - p * 2, x = Math.min(1, Math.max(0, w * 1.16 - 0.08)); setT(x * x * (3 - 2 * x)); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [secs, on]);
  return t;
}

/** A small still, for lists. */
export function Thumb({ e, not, size = 60 }: { e: Exercise; not?: Partial<Move>; size?: number }) {
  const m = moveFor(e);
  // Shows the moment where the mistake is, whether that's the end, the start or part way.
  const t = not?.k ? [1, 0, 0.5].find((x) => JSON.stringify(frame(e, x, m)) !== JSON.stringify(frame(e, x, m, not))) ?? 1 : 1;
  const pic = frame(e, t, m, not);
  return <svg viewBox={crop(pic, 6, 200 / 176)} width={size} height={(size * 176) / 200} className="shrink-0 rounded-md bg-[#1a1e21]" aria-hidden="true">{pic.map(draw)}</svg>;
}

/** The moving picture. `bad` marks the joint in red, otherwise it's the thing to watch. */
export function Stage({ e, not, beside, at, bad, on = true, label }: { e: Exercise; not?: Partial<Move>; /** What it's shown next to, so both are drawn to the same scale. */ beside?: Partial<Move>[]; at?: Joint; bad?: boolean; on?: boolean; label: string }) {
  const m = moveFor(e), t = useRep(not?.secs ?? movePeriod(m), on && !still());
  const box = useMemo(() => crop(span(e, m, [not, ...(beside ?? [])]), 12), [e, m, not, beside]);
  const p = at ? jointAt(m, t, at, not) : null;
  const trail = at && !bad ? Array.from({ length: 9 }, (_, i) => jointAt(m, i / 8, at, not)) : [];
  const far = trail.length ? Math.max(...trail.map((q) => Math.hypot(q[0] - trail[0][0], q[1] - trail[0][1]))) : 0;
  return (
    <svg viewBox={box} className="w-full block rounded-md bg-[#1a1e21]" role="img" aria-label={label}>
      {frame(e, t, m, not).map(draw)}
      {far > 14 && <polyline points={trail.map((q) => q.join(',')).join(' ')} fill="none" stroke="#8db2ff" strokeWidth="1.8" strokeDasharray="1 5" strokeLinecap="round" />}
      {p && <circle cx={p[0]} cy={p[1]} r="12.5" fill="none" stroke={bad ? '#ff6b5e' : '#8db2ff'} strokeWidth="2.6" />}
    </svg>
  );
}

/** What to do, where to feel it, and what goes wrong, each one shown. */
export function Technique({ e }: { e: Exercise }) {
  const c = coaching(e);
  const [pick, setPick] = useState<number | null>(null);
  const [on, setOn] = useState(!still());
  const top = useRef<HTMLDivElement>(null);
  const f: Fault | null = pick === null ? null : c.faults[pick];
  const pair = useMemo(() => (f?.not ? [f.not, f.ok ?? {}] : undefined), [f]);
  const show = (i: number | null) => { setPick(i); top.current?.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' }); };
  const fast = f?.not?.secs && !f.not.k;
  return (
    <div>
      <div ref={top} className="scroll-mt-16">
        {!f?.not ? (
          <figure><Stage e={e} at={c.watch} on={on} label={`${e.name}, done well. ${c.see}.`} /><figcaption className="mt-2 flex items-start gap-2"><span className="mt-1.5 size-3 rounded-full border-[2.5px] border-link shrink-0" aria-hidden="true" /><span><b>Watch:</b> {c.see}.</span></figcaption></figure>
        ) : (
          <figure>
            <div className="grid grid-cols-2 gap-2">
              <div><Stage e={e} not={f.ok} beside={pair} at={f.at} on={on} label={`Right: ${f.fix}`} /><p className="flex items-center gap-1.5 mt-1 font-semibold text-good"><Check size={18} aria-hidden="true" />Do this</p></div>
              <div><Stage e={e} not={f.not} beside={pair} at={f.at} bad on={on} label={`Wrong: ${f.t}`} /><p className="flex items-center gap-1.5 mt-1 font-semibold text-bad"><X size={18} aria-hidden="true" />Not this</p></div>
            </div>
            <figcaption className="mt-1" aria-live="polite"><b>{f.t}{fast ? ' (too fast)' : ''}.</b> {f.fix}</figcaption>
          </figure>
        )}
        <div className="flex flex-wrap gap-2 mt-2">
          <button type="button" className="btn btn-sm" onClick={() => setOn(!on)}>{on ? <><Pause size={17} aria-hidden="true" />Pause</> : <><Play size={17} aria-hidden="true" />Play</>}</button>
          {pick !== null && <button type="button" className="btn btn-sm" onClick={() => show(null)}>Back to the right way</button>}
        </div>
      </div>
      {c.feel && <section className="mt-5"><h3 className="h-sec mb-1">Where you should feel it</h3><p>{c.feel.where.charAt(0).toUpperCase() + c.feel.where.slice(1)}. It’s lit up yellow in the picture.</p><p className="mt-1.5 text-soft"><b className="text-ink">Can’t feel it there?</b> {c.feel.lost}</p></section>}
      {e.cues.length > 0 && <section className="mt-5"><h3 className="h-sec mb-1">How to do it</h3><ul className="list-disc pl-5 grid gap-1.5">{e.cues.map((x) => <li key={x}>{x}</li>)}</ul></section>}
      <section className="mt-5"><h3 className="h-sec mb-1">Getting the most from it</h3><ul className="list-disc pl-5 grid gap-1.5">{[...(c.tip ? [c.tip] : []), ...c.best].map((x) => <li key={x}>{x}</li>)}</ul></section>
      <section className="mt-5"><h3 className="h-sec mb-1">Common mistakes</h3>
        <ul className="rows border-y border-line">{c.faults.map((x, i) => (
          <li key={x.t}>{x.not
            ? <button type="button" className="w-full text-left py-2.5 flex gap-3 items-center" aria-pressed={pick === i} onClick={() => show(i)}><Thumb e={e} not={x.not} size={84} /><span className="min-w-0"><span className="flex items-center gap-1.5 font-semibold"><X size={17} className="text-bad shrink-0" aria-hidden="true" />{x.t}</span><span className="block text-soft">{x.fix}</span><span className="block text-link text-[0.9375rem] font-medium mt-0.5">See it side by side</span></span></button>
            : <div className="py-2.5"><span className="flex items-center gap-1.5 font-semibold"><X size={17} className="text-bad shrink-0" aria-hidden="true" />{x.t}</span><span className="block text-soft">{x.fix}</span></div>}</li>))}</ul>
      </section>
      <a className="inline-flex items-center gap-1.5 min-h-11 mt-2" target="_blank" rel="noreferrer" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${e.name} how to form`)}`}>Find a video on YouTube<ExternalLink size={16} aria-hidden="true" /></a>
    </div>
  );
}
