import { counts } from '../core/amount';
import { RefreshCw, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { buildWorkout, readiest, SPLITS } from '../core/build';
import { dayKey } from '../core/dates';
import { exercise } from '../core/exercises';
import { defaultSlot, estMinutes, type PlanSlot } from '../core/plans';
import { MUSCLES, type Muscle, type Place } from '../core/types';
import { startFree } from '../app/session';
import { useStore } from '../app/store';
import { Choice, Page, PlaceSelect } from './bits';
import { Thumb } from './Move';
import { SwapReady } from './Alternatives';
import { useRecovery } from './Recovery';

/** Pick muscles and a length, get a workout from your own gym's kit. */
export function Build({ query, go }: { query: URLSearchParams; go: (r: string) => void }) {
  const st = useStore(), rec = useRecovery(), today = dayKey();
  const asked = (query.get('m') ?? '').split(',').filter((m): m is Muscle => MUSCLES.some((x) => x.id === m));
  const [ms, setMs] = useState<Muscle[]>(asked.length ? asked : readiest(rec));
  const [mins, setMins] = useState(45); const [place, setPlace] = useState<Place>('gym'); const [turn, setTurn] = useState(0);
  const [mine, setMine] = useState<PlanSlot[] | null>(null); const [swap, setSwap] = useState<number | null>(null);
  const made = useMemo(() => buildWorkout(ms, mins, place, st.profile, st.sessions, today, turn), [ms, mins, place, turn, st.profile, st.sessions, today]);
  const slots = mine ?? made;
  const again = <T,>(f: (v: T) => void) => (v: T) => { f(v); setMine(null); };
  const split = SPLITS.find((s) => s.muscles.length === ms.length && s.muscles.every((m) => ms.includes(m)));
  const name = split?.name ?? (ms.length > 3 ? 'Mixed workout' : ms.map((m) => MUSCLES.find((x) => x.id === m)!.name).join(', ').replace(/, ([^,]+)$/, ' and $1').replace(/^(.)(.*)$/, (_, a: string, b: string) => a + b.toLowerCase()));
  const resting = ms.filter((m) => rec[m].state === 'tired').map((m) => MUSCLES.find((x) => x.id === m)!.name.toLowerCase());
  return (
    <Page title="Build a workout" aside={<button className="btn btn-sm" onClick={() => history.back()}>Back</button>}>
      <div className="grid pc:grid-cols-2 gap-x-10 gap-y-7 items-start">
        <div className="grid gap-5">
          <div><p className="font-medium mb-2">What do you fancy?</p><div className="flex flex-wrap gap-2">{SPLITS.map((s) => <button key={s.id} className="chip" aria-pressed={split?.id === s.id} onClick={() => again(setMs)(s.muscles)}>{s.name}</button>)}<button className="chip" onClick={() => again(setMs)(readiest(rec))}>Whatever’s rested</button></div></div>
          <details open={!split}><summary className="min-h-11 flex items-center text-link">Pick muscles one by one</summary><div className="flex flex-wrap gap-2">{MUSCLES.map((m) => <button key={m.id} className="chip" aria-pressed={ms.includes(m.id)} onClick={() => again(setMs)(ms.includes(m.id) ? ms.filter((x) => x !== m.id) : [...ms, m.id])}>{m.name}</button>)}</div></details>
          <div><p className="font-medium mb-2">How long have you got?</p><Choice label="Minutes" value={mins} onChange={again(setMins)} options={[20, 30, 45, 60, 75].map((n) => ({ id: n, name: `${n}` }))} /></div>
          <div><p className="font-medium mb-2">Where?</p><PlaceSelect label="Where" value={place} onChange={again(setPlace)} /></div>
        </div>
        <section>
          <div className="flex items-center justify-between gap-3"><h2 className="wide text-[1.5rem]">{slots.length ? name : 'Nothing yet'}</h2><button className="btn btn-sm shrink-0" disabled={!ms.length} onClick={() => { setTurn(turn + 1); setMine(null); }}><RefreshCw size={17} aria-hidden="true" />Different ones</button></div>
          {slots.length > 0 && <p className="text-soft mt-0.5">About {estMinutes(slots)} min, all with kit you have.</p>}
          {resting.length > 0 && <p className="mt-2">Your {resting.join(' and ')} may still be resting. Go easy, or pick something else.</p>}
          <ol className="rows border-y border-line my-3">{slots.map((s, i) => { const e = exercise(s.ex); return (
            <li key={s.ex} className="flex items-center gap-2 py-2"><Thumb e={e} size={56} /><span className="flex-1 min-w-0"><span className="block font-semibold">{e.name}</span><span className="block text-soft text-[0.9375rem]">{s.sets} × {s.lo}–{s.hi}{e.kind === 'time' ? ` ${counts(e).unit}` : ''}{e.sides ? ' each side' : ''}</span></span>
              <button className="icon-btn" aria-label={`Swap ${e.name}`} onClick={() => setSwap(i)}><RefreshCw size={19} /></button>
              <button className="icon-btn -ml-2" aria-label={`Leave out ${e.name}`} onClick={() => setMine(slots.filter((_, k) => k !== i))}><X size={20} /></button></li>); })}
            {!slots.length && <li className="py-3 text-soft">{ms.length ? 'Nothing fits that with your kit. Try another place or muscle.' : 'Pick at least one muscle.'}</li>}</ol>
          <button className="btn btn-go w-full" disabled={!slots.length || !!st.active} onClick={() => { startFree(place, name, slots); go('/session'); }}>Start this workout</button>
          {st.active && <p className="text-soft mt-2">Finish the workout you’ve got open first.</p>}
        </section>
      </div>
      {swap !== null && slots[swap] && <SwapReady id={slots[swap].ex} place={place} used={slots.map((x) => x.ex)} onClose={() => setSwap(null)} onPick={(to) => { setMine(slots.map((x, k) => (k === swap ? { ...defaultSlot(exercise(to)), sets: x.sets } : x))); setSwap(null); }} />}
    </Page>
  );
}
