import { Choice } from './bits';
import { Fly } from './Fly';
import type { FlyView } from '../core/fly';
import { MuscleThumb } from './Muscles';
import { Check, ChevronDown, ExternalLink, Pause, Play, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { alternateView, frame, jointAt, moveFor, noPicture, movePeriod, type Ink, type Joint, type Move, type Shape } from '../core/moves';
import { steps, tempoText, type Steps } from '../core/steps';
import { coaching, type Fault } from '../core/technique';
import type { Exercise } from '../core/types';
import { Worked } from './BodyMap';

const INK: Record<Ink, string> = { edge: '#1a1e21', body: '#e8c9ae', cloth: '#8fa0ad', shoe: '#eef2f4', hair: '#3a2d27', shade: '#12161a', hot: '#f2b807', kit: '#5d6a72', steel: '#a9b3b9', plate: '#d8473f', band: '#3fae74', floor: '#465057' };
const FAR: Partial<Record<Ink, string>> = { body: '#a08d7e', cloth: '#5f6d78', shoe: '#a3adb4' };
const draw = (s: Shape, i: number) => {
  const c = s.far ? FAR[s.c] ?? '#7d8990' : INK[s.c];
  if (s.k === 'path') return <path key={i} d={s.d} fill={c} />;
  if (s.k === 'line') return <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={c} strokeWidth={s.w} strokeLinecap="round" />;
  return s.ring ? <g key={i}><circle cx={s.x} cy={s.y} r={s.r - s.ring} fill={c} opacity=".3" /><circle cx={s.x} cy={s.y} r={s.r - s.ring / 2} fill="none" stroke={c} strokeWidth={s.ring} /></g> : <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={c} />;
};
/** Crops to where the action is, so a floor exercise isn't a tiny figure under an empty sky. */
function crop(all: Shape[], pad: number, ratio?: number): string {
  let a = 200, b = 0, c = 200;
  const d = 151;
  for (const s of all) {
    if (s.c === 'floor' || s.c === 'shade') continue;
    const q = s.k === 'path' ? s.pts.map((z) => [z[0], z[1], 0]) : s.k === 'line' ? [[s.x1, s.y1, s.w / 2], [s.x2, s.y2, s.w / 2]] : [[s.x, s.y, s.r]];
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
type ThumbProps = { /** As wide as the space it's in. */ fill?: boolean; e: Exercise; not?: Partial<Move>; size?: number; /** Rings the joint that’s going wrong. */ bad?: Joint };
export function Thumb(p: ThumbProps) {
  return noPicture(p.e) ? <MuscleThumb main={p.e.primary} help={p.e.secondary} size={p.size} fill={p.fill} /> : <Drawn {...p} />;
}
function Drawn({ e, not, size = 60, bad, fill }: ThumbProps) {
  const m = moveFor(e);
  // Shows the moment where the mistake is, whether that's the end, the start or part way.
  const t = not?.k ? [1, 0, 0.5].find((x) => JSON.stringify(frame(e, x, m)) !== JSON.stringify(frame(e, x, m, not))) ?? 1 : 1;
  const pic = frame(e, t, m, not), q = bad ? jointAt(m, t, bad, not) : null;
  return <svg viewBox={crop(pic, 6, 200 / 176)} {...(fill ? {} : { width: size, height: (size * 176) / 200 })} className={`${fill ? 'w-full' : 'shrink-0'} rounded-md bg-[#1a1e21]`} aria-hidden="true">{pic.map(draw)}{q && <circle cx={q[0]} cy={q[1]} r="13" fill="none" stroke="#ff6b5e" strokeWidth="3.4" />}</svg>;
}

/** The moving picture. `bad` marks the joint in red, otherwise it's the thing to watch. */
export function Stage({ e, not: mistake, camera, beside, at, bad, on = true, label, t: held, flip, tall }: { camera?: Partial<Move>; /** Leaves room for the controls under it on a phone. */ tall?: boolean; /** Mirrored, for the other side. */ flip?: boolean; /** Shows this moment instead of playing by itself. */ t?: number; e: Exercise; not?: Partial<Move>; /** What it's shown next to, so both are drawn to the same scale. */ beside?: Partial<Move>[]; at?: Joint; bad?: boolean; on?: boolean; label: string }) {
  const override = camera ?? mistake;
  const m = moveFor(e), own = useRep(override?.secs ?? movePeriod(m), held === undefined && on && !still()), t = held ?? own;
  const box = useMemo(() => crop(span(e, m, [override, ...(beside ?? [])]), 12), [e, m, override, beside]);
  const p = at ? jointAt(m, t, at, override) : null;
  const trail = at && !bad ? Array.from({ length: 9 }, (_, i) => jointAt(m, i / 8, at, override)) : [];
  const far = trail.length ? Math.max(...trail.map((q) => Math.hypot(q[0] - trail[0][0], q[1] - trail[0][1]))) : 0;
  return (
    <svg viewBox={box} className={`w-full block rounded-md bg-[#1a1e21] ${flip ? '-scale-x-100' : ''} ${tall ? 'max-h-[33dvh] pc:max-h-[60dvh]' : ''}`} role="img" aria-label={label}>
      {frame(e, t, m, override).map(draw)}
      {far > 14 && <polyline points={trail.map((q) => q.join(',')).join(' ')} fill="none" stroke="#8db2ff" strokeWidth="1.8" strokeDasharray="1 5" strokeLinecap="round" />}
      {p && <circle cx={p[0]} cy={p[1]} r="12.5" fill="none" stroke={bad ? '#ff6b5e' : '#8db2ff'} strokeWidth="2.6" />}
    </svg>
  );
}


/** One rep, split into its real parts: out, a pause, back, and a breath before the next. `at` runs 0 to 1 over all of it. */
function parts(s: Steps, period: number) {
  // Quick things (jumps, punches) run at their own speed; a slow count would teach the wrong thing.
  if (!s.back) return [{ name: s.out.name, secs: Math.max(4, period), from: 0, to: 1, cue: s.out.cue, breathe: null }];
  const quick = period < 2.3, k = quick ? period / (s.out.secs + s.back.secs) : 1;
  return [
    { ...s.out, secs: s.out.secs * k, from: 0, to: 1 },
    ...(s.pause && !quick ? [{ name: 'Hold', cue: s.out.cue, secs: s.pause, breathe: null, from: 1, to: 1 }] : []),
    { ...s.back, secs: s.back.secs * k, from: 1, to: 0 },
    ...(quick ? [] : [{ name: '', cue: s.back.cue, secs: 0.5, breathe: null, from: 0, to: 0 }]),
  ];
}

/**
 * The exercise as a coach would show it: at the speed you should do it, saying what to do at each point and
 * when to breathe. Drag through it, slow it down or stop it anywhere.
 */
export function Trainer(p: { e: Exercise; swipe?: (by: 1 | -1) => void }) {
  return noPicture(p.e) ? <div className="floor rounded-md border border-line p-4"><div className="max-w-sm mx-auto"><MuscleThumb main={p.e.primary} help={p.e.secondary} fill /></div></div> : <Moving {...p} />;
}
function Moving({ e, swipe }: { e: Exercise; swipe?: (by: 1 | -1) => void }) {
  const id = moveFor(e), s = steps(e), c = coaching(e), rep = useMemo(() => parts(s, movePeriod(id)), [s, id]);
  const [view, setView] = useState<FlyView>('Front');
  const alternate = useMemo(() => alternateView(e.id), [e.id]);
  const [across, setAcross] = useState(false);
  const dual = id === 'pecdeck' || id === 'revpec';
  const label = `${e.name}, done well. ${c.see}.`;
  const total = rep.reduce((a, p) => a + p.secs, 0);
  const [on, setOn] = useState(!still()), [slow, setSlow] = useState(false), [x, setX] = useState(0);
  const pos = useRef(0);
  useEffect(() => {
    if (!on) return;
    let id = 0, last = performance.now();
    const tick = (now: number) => { id = requestAnimationFrame(tick); if (now - last < 30) return; pos.current = (pos.current + (Math.min(0.2, (now - last) / 1000) * (slow ? 0.5 : 1)) / total) % 1; last = now; setX(pos.current); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [on, slow, total]);
  let left = x * total, i = 0; while (i < rep.length - 1 && left >= rep[i].secs) { left -= rep[i].secs; i++; }
  const p = rep[i], u = Math.min(1, left / p.secs), ease = u * u * (3 - 2 * u), hold = !s.back;
  const t = hold ? 0.5 - Math.cos(x * 2 * Math.PI) / 2 : p.from + (p.to - p.from) * ease;
  const say = p.name || (s.back?.name ?? ''), breath = p.breathe === 'in' ? 'Breathe in' : p.breathe === 'out' ? 'Breathe out' : hold ? 'Keep breathing' : '';
  const start = useRef<[number, number] | null>(null);
  return (
    <div className="floor rounded-md overflow-hidden border border-line" onTouchStart={(ev) => { start.current = (ev.target as HTMLElement).closest('input') ? null : [ev.touches[0].clientX, ev.touches[0].clientY]; }} onTouchEnd={(ev) => { const a = start.current, b = ev.changedTouches[0]; start.current = null; if (a && swipe && Math.abs(b.clientX - a[0]) > 60 && Math.abs(b.clientY - a[1]) < 50) swipe(b.clientX < a[0] ? 1 : -1); }}>
      {dual ? <>
        <div className="p-2"><Choice<FlyView> label="Viewing angle" value={view} onChange={setView}
          options={[{ id: 'Front', name: 'Front' }, { id: 'Side', name: 'Side' }, { id: 'Above', name: 'Above' }]} /></div>
        <Fly view={view} rear={id === 'revpec'} t={t} label={label} />
      </> : alternate?.camera ? <>
        <div className="p-2"><Choice label="Viewing angle" value={across ? 1 : 0} onChange={(v) => setAcross(v === 1)}
          options={[{ id: 0, name: 'Side' }, { id: 1, name: alternate.camera.name }]} /></div>
        <div className="aspect-[200/172] flex items-center bg-[#1a1e21] [&>svg]:h-full">
          <Stage e={e} at={c.watch} t={t} camera={across ? alternate : undefined}
            label={label + ' ' + (across ? alternate.camera.name : 'Side') + ' view.'} />
        </div>
      </> : <Stage e={e} at={c.watch} t={t} label={label} />}
      <div className="px-4 pt-2.5 pb-3">
        <div className="flex items-baseline justify-between gap-3" aria-hidden="true"><span className="wide text-[1.5rem]">{say}</span>{breath && <span className="text-soft shrink-0">{breath}</span>}</div>
        <p className="min-h-[2.9em] leading-snug" aria-hidden="true">{p.cue}</p>
        {!hold && <div className="flex gap-1 mt-2 text-[0.875rem] text-soft leading-tight" aria-hidden="true">{rep.map((q, k) => (q.name ? <span key={k} style={{ flexGrow: q.secs, flexBasis: 0 }} className={`min-w-fit ${k === i ? 'text-ink font-semibold' : ''}`}>{q.name === 'Hold' ? '' : q.name}{movePeriod(id) >= 2.3 && <span className="whitespace-nowrap">{q.name === 'Hold' ? '' : ' '}{q.secs} s</span>}</span> : <span key={k} style={{ flexGrow: q.secs, flexBasis: 0 }} />))}</div>}
        {!hold && <input type="range" className="slider" min={0} max={1000} value={Math.round(x * 1000)} style={{ ['--v' as string]: `${x * 100}%` }} aria-label="Move through one rep" aria-valuetext={say} onChange={(ev) => { setOn(false); pos.current = Math.min(0.999, Number(ev.target.value) / 1000); setX(pos.current); }} />}
        <div className="flex flex-wrap items-center gap-2 mt-1"><button type="button" className="btn btn-sm" onClick={() => setOn(!on)}>{on ? <><Pause size={17} aria-hidden="true" />Pause</> : <><Play size={17} aria-hidden="true" />Play</>}</button>{!hold && <button type="button" className="chip" aria-pressed={slow} onClick={() => setSlow(!slow)}>Half speed</button>}
          <span className="flex items-center gap-2 text-[0.9375rem] basis-52 grow"><span className="size-3 rounded-full border-[2.5px] border-link shrink-0" aria-hidden="true" /><span><b>Watch:</b> {c.see}.</span></span></div>
      </div>
    </div>
  );
}
export const Section = ({ title, children, className = 'mt-7' }: { title: string; children: ReactNode; className?: string }) => <section className={className}><h2 className="h-sec mb-1.5">{title}</h2>{children}</section>;

/** Set-up, then the two halves of the movement, numbered because the order matters. */
export function HowTo({ e }: { e: Exercise }) {
  if (noPicture(e)) return e.cues.length ? <Section title="How to do it"><ul className="list-disc pl-6 grid gap-1">{e.cues.map((x) => <li key={x} className="pl-1">{x}</li>)}</ul></Section> : null;
  const s = steps(e), words = (x: string) => x.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  // Leaves out a reminder that only repeats one of the steps.
  const said = [...s.set, s.out.cue, s.back?.cue ?? ''].map((x) => new Set(words(x)));
  const cues = e.own ? e.cues : e.cues.filter((c) => { const w = words(c); return !w.length || !said.some((q) => w.filter((y) => q.has(y)).length / w.length > 0.55); });
  return (
    <Section title="How to do it">
      <ol className="grid gap-2 list-decimal pl-6 marker:font-bold">{s.set.map((x) => <li key={x} className="pl-1">{x}.</li>)}{[s.out, s.back].map((p) => p && <li key={p.name} className="pl-1"><b>{p.name}.</b> {p.cue}.{p.breathe ? ` Breathe ${p.breathe}.` : ''}</li>)}</ol>
      {cues.length > 0 && <><p className="font-semibold mt-3">{e.own ? 'Your cues' : 'Remember'}</p><ul className="list-disc pl-6 grid gap-1">{cues.map((x) => <li key={x} className="pl-1">{x}</li>)}</ul></>}
    </Section>
  );
}
export function FeelIt({ e }: { e: Exercise }) {
  const c = coaching(e);
  return (
    <Section title="Where you should feel it">
      <div className="flex gap-4 items-start"><Worked main={e.primary} help={e.secondary} />
        <div className="min-w-0">{c.feel && <><p>{c.feel.where.charAt(0).toUpperCase() + c.feel.where.slice(1)}.</p><p className="mt-2 text-soft"><b className="text-ink">Can’t feel it there?</b> {c.feel.lost}</p></>}{e.also && <p className="mt-2">You also said: {e.also}.</p>}</div></div>
      <ul className="list-disc pl-6 grid gap-1.5 mt-4">{(noPicture(e) ? [] : [...(c.tip ? [c.tip] : []), ...c.best]).map((x) => <li key={x} className="pl-1">{x}</li>)}</ul>
    </Section>
  );
}
/** Each mistake opens in place: right on the left, wrong on the right, both moving, from the same angle. */
export function Mistakes({ e, faults }: { e: Exercise; faults?: Fault[] }) {
  const c = { faults: faults ?? (noPicture(e) ? [] : coaching(e).faults) }, [open, setOpen] = useState<number | null>(null);
  if (!c.faults.length) return null;
  return (
    <Section title="Common mistakes">
      <ul className="rows border-y border-line">{c.faults.map((f, i) => {
        const words = <span className="min-w-0 flex-1"><span className="flex items-start gap-1.5 font-semibold"><X size={18} className="text-bad shrink-0 mt-0.5" aria-hidden="true" />{f.t}</span><span className="flex items-start gap-1.5"><Check size={18} className="text-good shrink-0 mt-0.5" aria-hidden="true" />{f.fix}</span></span>;
        if (!f.not) return <li key={f.t} className="py-3 flex">{words}</li>;
        const pair = [f.not, f.ok ?? {}], is = open === i;
        return (
          <li key={f.t}>
            <button type="button" className="w-full text-left py-3 flex gap-3 items-center" aria-expanded={is} onClick={() => setOpen(is ? null : i)}>{!is && <Thumb e={e} not={f.not} bad={f.at} size={92} />}{words}<ChevronDown size={20} className={`shrink-0 text-soft ${is ? 'rotate-180' : ''}`} aria-hidden="true" /></button>
            {is && <div className="grid grid-cols-2 gap-2 pb-4">
              <div><Stage e={e} not={f.ok} beside={pair} at={f.at} label={`Right: ${f.fix}`} /><p className="flex items-center gap-1.5 mt-1 font-semibold text-good"><Check size={18} aria-hidden="true" />Do this</p></div>
              <div><Stage e={e} not={f.not} beside={pair} at={f.at} bad label={`Wrong: ${f.t}`} /><p className="flex items-center gap-1.5 mt-1 font-semibold text-bad"><X size={18} aria-hidden="true" />{f.not.secs && !f.not.k ? 'Too fast' : 'Not this'}</p></div>
            </div>}
          </li>); })}</ul>
    </Section>
  );
}
export const videoLink = (name: string) => <a className="inline-flex items-center gap-1.5 min-h-11 mt-2" target="_blank" rel="noreferrer" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} how to form`)}`}>Find a video on YouTube<ExternalLink size={16} aria-hidden="true" /></a>;

/** All of it in one column, for the sheet you open mid-workout. */
export function Technique({ e }: { e: Exercise }) {
  return <div><Trainer e={e} /><p className="mt-3 text-soft">{tempoText(steps(e))}</p><HowTo e={e} /><FeelIt e={e} /><Mistakes e={e} />{videoLink(e.name)}</div>;
}
