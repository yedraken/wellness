import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { about, cardioBurn, weightOn } from '../core/burn';
import { activeMinutes, CARDIO_KINDS, cardioName, EFFORTS, pace } from '../core/cardio';
import { addDays, at, clock, dayKey, niceDay, weekStart } from '../core/dates';
import { guessFrom } from '../core/guess';
import { inGym } from '../core/swap';
import type { Cardio, Muscle } from '../core/types';
import { local } from '../app/platform';
import { put, remove, restore, setProfile, uid, useStore } from '../app/store';
import { Choice, NumField, Switch, toast } from './bits';
import { MusclePick } from './Muscles';
import { useNow } from './Session';

type Draft = Partial<Omit<Cardio, 'start'>> & { id?: string };
export function CardioTab() {
  const st = useStore(), today = dayKey(), { profile } = st;
  const list = st.list('cardio').sort((a, b) => b.start - a.start);
  const kinds = CARDIO_KINDS.filter((k) => !k.needs || inGym(k.needs, profile.gym));
  const [d, setD] = useState<Draft>(() => ({ day: today, what: list[0]?.what ?? 'run', main: list[0]?.main, help: list[0]?.help }));
  // Typing your own name for it. Without this, "running club" turns into Run three letters in.
  const [typing, setTyping] = useState(() => !!list[0] && !CARDIO_KINDS.some((k) => k.id === list[0].what));
  const [run, setRun] = useState(local.get<{ what: string; start: number; main?: Muscle[]; help?: Muscle[] } | null>('cardio.run', null));
  const [n, setN] = useState(10);
  const now = useNow(1000, !!run);
  const set = (x: Draft) => setD({ ...d, ...x });
  const kind = typing ? undefined : CARDIO_KINDS.find((k) => k.id === d.what), other = !kind;
  // Your own activities, newest first, with the muscles you gave them.
  const mine = [...new Map(list.filter((c) => !CARDIO_KINDS.some((k) => k.id === c.what)).reverse().map((c) => [c.what, c])).values()].reverse().slice(0, 6);
  const [touched, setTouched] = useState(() => !!list[0]?.main?.length);
  const own = (x: Pick<Draft, 'what' | 'main' | 'help'>) => !!x.what && !CARDIO_KINDS.some((k) => k.id === x.what);
  /** Fills the form in, keeping any muscles you've already chosen for it. */
  const load = (x: Draft) => { setTyping(own(x)); setTouched(!!x.main?.length); setD(x); };
  const name = (what: string) => { const g = touched ? null : guessFrom(what); set({ what, ...(touched ? {} : { main: g?.primary, help: g?.secondary }) }); };
  const kgOn = weightOn(st.list('body')), burnt = (c: Cardio) => { const v = profile.needsOff ? null : cardioBurn(c, kgOn(c.day)); return v ? `, ${c.kcal ? '' : 'about '}${c.kcal ?? about(v)} kcal` : ''; };
  const wk = activeMinutes(list, weekStart(today));
  const weeks = Array.from({ length: 6 }, (_, i) => addDays(weekStart(today), -7 * (5 - i))).map((w) => ({ w, m: activeMinutes(list, w) }));
  const save = () => {
    if (!d.mins) { toast('Add how many minutes'); return; }
    if (!d.what?.trim()) { toast('Say what it was'); return; }
    // Typing the name of something on the list is the same as picking it.
    const known = typing ? CARDIO_KINDS.find((k) => k.name.toLowerCase() === d.what!.trim().toLowerCase()) : undefined;
    const { id, ...x } = known ? { ...d, what: known.id, main: undefined, help: undefined } : d, old = id ? st.get('cardio', id) : undefined, day = x.day ?? today;
    put(id ?? uid(), 'cardio', { ...x, day, what: x.what!.trim(), mins: x.mins!, start: old && old.day === day ? old.start : day === today ? Math.max(at(today, '00:01').getTime(), Date.now() - x.mins! * 60_000) : at(day, '12:00').getTime() });
    toast(id ? 'Saved' : `${cardioName(x.what!)} added`);
    load({ day: today, what: x.what!.trim(), main: x.main, help: x.help });
  };
  const start = () => { if (!d.what?.trim()) { toast('Say what it was'); return; } const r = { what: d.what.trim(), start: Date.now(), main: d.main, help: d.help }; local.set('cardio.run', r); setRun(r); };
  const stop = () => { if (!run) return; load({ ...d, what: run.what, main: run.main, help: run.help, day: today, mins: Math.max(1, Math.round((Date.now() - run.start) / 60_000)) }); local.set('cardio.run', null); setRun(null); toast('Stopped. Check it and save'); };
  return (
    <div className="grid pc:grid-cols-2 gap-x-10 gap-y-8 items-start">
      <section>
        <h2 className="h-sec mb-3">{d.id ? 'Change this one' : 'Log some cardio'}</h2>
        {run ? <div className="floor rounded-md p-4 mb-4 flex items-center justify-between gap-3"><span><span className="wide text-[1.75rem] block">{clock(Math.floor((now - run.start) / 1000))}</span><span className="text-soft">{cardioName(run.what)}</span></span><button className="btn btn-go" onClick={stop}>Stop</button></div> : null}
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="What did you do?">{kinds.map((k) => <button key={k.id} type="button" className="chip" aria-pressed={!typing && d.what === k.id} onClick={() => load({ ...d, what: k.id, main: undefined, help: undefined })}>{k.name}</button>)}{mine.map((c) => <button key={c.what} type="button" className="chip" aria-pressed={d.what === c.what} onClick={() => load({ ...d, what: c.what, main: c.main, help: c.help })}>{c.what}</button>)}<button type="button" className="chip" aria-pressed={other && !mine.some((c) => c.what === d.what)} onClick={() => { load({ ...d, what: '', main: undefined, help: undefined }); setTyping(true); }}>Something else</button></div>
          {other && <label>What was it?<input className="field mt-1" value={d.what ?? ''} maxLength={40} onChange={(e) => name(e.target.value)} /></label>}
          {other && d.what?.trim() && <fieldset><legend className="font-medium">What did it work?</legend><MusclePick main={d.main ?? []} help={d.help ?? []} onChange={(x) => { setTouched(true); set(x); }} /></fieldset>}
          <div className="grid grid-cols-2 gap-3"><label>Minutes<NumField className="field mt-1 num" value={d.mins} max={1440} onChange={(mins) => set({ mins })} /></label>{(kind?.far || other) && <label>Distance (km)<NumField className="field mt-1 num" value={d.km} max={1000} placeholder="Optional" onChange={(km) => set({ km })} /></label>}</div>
          {d.mins && d.km ? <p className="text-soft -mt-2">That’s {pace({ what: d.what ?? '', mins: d.mins, km: d.km })}.</p> : null}
          <div><p className="mb-2">How hard was it?</p><Choice label="How hard was it?" value={d.effort} onChange={(effort) => set({ effort })} options={EFFORTS.map((e) => ({ id: e.id, name: e.name }))} />{d.effort && <p className="text-soft mt-1.5">{EFFORTS[d.effort - 1].hint}.</p>}</div>
          <details open={!!(d.id && (d.kcal || d.bpm || d.note))}><summary className="min-h-11 flex items-center text-link">Day, calories, heart rate and notes</summary><div className="grid grid-cols-2 gap-3"><label className="col-span-2">Day<input className="field mt-1" type="date" value={d.day} max={today} onChange={(e) => e.target.value && set({ day: e.target.value })} /></label><label>Calories<NumField className="field mt-1" value={d.kcal} max={10000} onChange={(kcal) => set({ kcal })} /></label><label>Average heart rate<NumField className="field mt-1" value={d.bpm} max={240} onChange={(bpm) => set({ bpm })} /></label><label className="col-span-2">Notes<input className="field mt-1" value={d.note ?? ''} maxLength={200} onChange={(e) => set({ note: e.target.value || undefined })} /></label></div></details>
          <div className="flex gap-2"><button className="btn btn-go flex-1" onClick={save}>{d.id ? 'Save changes' : 'Save'}</button>{d.id ? <button className="btn" onClick={() => load({ day: today, what: d.what, main: d.main, help: d.help })}>Cancel</button> : !run && <button className="btn" onClick={start}>Time it instead</button>}</div>
        </div>
      </section>
      <div className="grid gap-8 min-w-0">
        <section><h2 className="h-sec">This week</h2>
          <p className="mt-1"><span className="num text-[1.25rem]">{Math.round(wk)}</span> <span className="text-soft">of 150 active minutes</span></p>
          <div className="h-3 rounded-full bg-sunk mt-2 overflow-hidden" role="progressbar" aria-label="Active minutes this week" aria-valuenow={Math.round(wk)} aria-valuemin={0} aria-valuemax={150}><div className="h-full rounded-full bg-link" style={{ width: `${Math.min(100, (wk / 150) * 100)}%` }} /></div>
          <p className="text-soft text-[0.9375rem] mt-2">150 is what the NHS advises for adults. Hard minutes count double, easy ones don’t count towards it.</p>
          {list.length > 0 && <table className="w-full mt-3 max-w-sm"><caption className="text-left text-soft">Last six weeks</caption><tbody>{[...weeks].reverse().map((w, i) => <tr key={w.w} className="border-t border-line"><th className="font-normal text-left py-1.5">{i === 0 ? 'This week' : `Week of ${niceDay(w.w)}`}</th><td className="text-right">{Math.round(w.m)} min</td></tr>)}</tbody></table>}
          <label className="flex items-center justify-between gap-3 mt-4"><span>Count cardio towards my week<span className="block text-soft text-[0.9375rem]">20 minutes or more puts a plate on the bar</span></span><Switch label="Count cardio towards my week" on={!!profile.cardioCounts} onChange={(v) => setProfile({ cardioCounts: v })} /></label></section>
        <section><h2 className="h-sec mb-1">Your log</h2>
          {!list.length && <p className="text-soft">Anything you save shows up here.</p>}
          <ul className="rows">{list.slice(0, n).map((c) => <li key={c.id} className="flex items-center gap-1"><button className="flex-1 min-w-0 text-left py-2.5" onClick={() => { const { updatedAt: _u, start: _s, ...x } = c; load(x); window.scrollTo({ top: 0 }); }}><span className="block font-medium">{cardioName(c.what)}</span><span className="block text-soft text-[0.9375rem]">{niceDay(c.day)}, {c.mins} min{c.km ? `, ${c.km} km` : ''}{pace(c) ? `, ${pace(c)}` : ''}{burnt(c)}</span></button><button className="icon-btn" aria-label={`Delete ${cardioName(c.what)} on ${niceDay(c.day)}`} onClick={() => { remove(c.id); toast('Deleted', () => restore(c.id)); }}><Trash2 size={19} /></button></li>)}</ul>
          {list.length > n && <button className="btn mt-3" onClick={() => setN(n + 20)}>Show older</button>}</section>
      </div>
    </div>
  );
}
