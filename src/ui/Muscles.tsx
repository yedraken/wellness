import { X } from 'lucide-react';
import { setsPerMuscle } from '../core/stats';
import { MUSCLES, muscleName, type Muscle, type Session } from '../core/types';
import { BACK, BodySide, FRONT } from './BodyMap';

const MAIN = '#f2b807', HELP = '#8f7a2f';
type Both = { main: Muscle[]; help: Muscle[] };
/** Tap a muscle on the body, or its name: once for main, again for helping, again to take it off. */
export function MusclePick({ main, help, onChange }: Both & { onChange: (x: Both) => void }) {
  const is = (m: Muscle) => (main.includes(m) ? 'main' : help.includes(m) ? 'helping' : '');
  const tap = (m: Muscle) => { const s = is(m), rest = { main: main.filter((x) => x !== m), help: help.filter((x) => x !== m) }; onChange(!s ? { ...rest, main: [...rest.main, m] } : s === 'main' ? { ...rest, help: [...rest.help, m] } : rest); };
  const label = (m: Muscle) => `${muscleName(m)}${is(m) ? `: ${is(m)}` : ''}`;
  return (
    <div>
      <p className="text-soft mb-2">Tap once if it did most of the work, twice if it helped.</p>
      <div className="floor rounded-md p-3 flex gap-2 max-w-sm">{(['front', 'back'] as const).map((s) => <BodySide key={s} side={s} parts={s === 'front' ? FRONT : BACK} fill={(m) => (main.includes(m) ? MAIN : help.includes(m) ? HELP : null)} name={(m) => `${label(m)}, on the body`} pick={(m) => main.includes(m)} onPick={tap} label={s === 'front' ? 'Front of the body' : 'Back of the body'} className="max-h-60" />)}</div>
      <div className="flex flex-wrap gap-2 mt-3">{MUSCLES.map((m) => { const s = is(m.id); return <button key={m.id} type="button" className="chip" aria-pressed={!!s} aria-label={label(m.id)} onClick={() => tap(m.id)}>{m.name}{s === 'helping' && <span className="font-normal">helps</span>}{s === 'helping' && <X size={15} aria-hidden="true" />}</button>; })}</div>
    </div>
  );
}
const count = (n: number) => (n < 1 ? '½' : `${Math.floor(n)}${n % 1 ? '½' : ''}`);
/** What a whole workout trained: brighter for more sets, with the numbers beside it. */
export function WorkoutMuscles({ s }: { s: Pick<Session, 'slots'> }) {
  const n = setsPerMuscle([s as Session]), list = MUSCLES.filter((m) => n[m.id]).sort((a, b) => n[b.id] - n[a.id]);
  if (!list.length) return null;
  const fill = (m: Muscle) => (!n[m] ? null : n[m] >= 4 ? MAIN : n[m] >= 2 ? '#c29a1b' : HELP);
  return (
    <div className="flex gap-4 items-start">
      <div className="floor rounded-md p-3 flex gap-1 w-40 shrink-0" aria-hidden="true"><BodySide side="front" parts={FRONT} fill={fill} name={muscleName} label="Front" caption={false} className="" /><BodySide side="back" parts={BACK} fill={fill} name={muscleName} label="Back" caption={false} className="" /></div>
      <div className="min-w-0 flex-1"><ul className="grid pc:grid-cols-2 gap-x-6">{list.map((m) => <li key={m.id} className="flex justify-between gap-3 border-b border-line py-1"><span>{m.name}</span><span className="num">{count(n[m.id])}</span></li>)}</ul><p className="text-soft text-[0.9375rem] mt-2">Sets each. Helping counts as half.</p></div>
    </div>
  );
}
/** The chosen muscles in place of a picture, for things that don't look like any of the drawings. */
export function MuscleThumb({ main, help, size = 60, fill }: Both & { size?: number; fill?: boolean }) {
  const f = (m: Muscle) => (main.includes(m) ? MAIN : help.includes(m) ? HELP : null);
  return <span className={`${fill ? 'w-full aspect-[200/176]' : 'shrink-0'} rounded-md bg-[#1a1e21] flex items-center justify-center p-1`} style={fill ? undefined : { width: size, height: (size * 176) / 200 }} aria-hidden="true">
    <BodySide side="front" parts={FRONT} fill={f} name={muscleName} label="" caption={false} className="max-h-full" /><BodySide side="back" parts={BACK} fill={f} name={muscleName} label="" caption={false} className="max-h-full" /></span>;
}
