import { useState } from 'react';
import { readiest } from '../core/build';
import { dayKey, daysBetween, niceDay } from '../core/dates';
import { learn, recovery, type Feel, type Recovery } from '../core/recover';
import { MUSCLES, muscleName, type Muscle } from '../core/types';
import { put, useStore } from '../app/store';
import { BACK, BodySide, FRONT } from './BodyMap';
import { useNow } from './Session';

export function useRecovery(): Record<Muscle, Recovery> {
  const st = useStore(), now = useNow(60_000);
  return recovery(st.sessions, st.list('cardio'), st.list('sore'), now);
}
const LOOK: Record<Feel, { name: string; c: string }> = { tired: { name: 'Resting', c: '#d8473f' }, nearly: { name: 'Nearly there', c: '#f2b807' }, ready: { name: 'Ready', c: '#2f9d62' } };

const said = (d: string) => { const s = niceDay(d); return /^[A-Z][a-z]+$/.test(s) ? s.toLowerCase() : `on ${s}`; };
const whenReady = (t: number, now: number) => { const d = dayKey(t), n = daysBetween(dayKey(now), d), h = new Date(t).getHours(), part = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'; return n <= 0 ? (h < 17 ? `this ${part}` : 'tonight') : n === 1 ? `tomorrow ${part}` : said(d); };

/** Your answer beats the estimate, and teaches it: say you're still sore when it thought you'd be ready, and it leaves longer next time. */
export function sayFeel(r: Recovery, feel: 'sore' | 'fine') {
  const now = Date.now(), id = `sore:${r.muscle}`;
  if (r.said === feel) { put(id, 'sore', { muscle: r.muscle, feel, at: 0, ...(r.was !== undefined ? { pace: r.was } : r.pace !== 1 ? { pace: r.pace } : {}) }); return; }
  const from = r.said ? r.was ?? r.pace : r.pace; put(id, 'sore', { muscle: r.muscle, feel, at: now, pace: learn({ ...r, pace: from }, feel, now), was: from });
}
const range = ([a, b]: [number, number], now: number) => { const x = whenReady(a, now), y = whenReady(b, now); return x === y ? `Probably ready ${x}.` : `Probably ready between ${x} and ${y}.`; };
export function RecoveryTab({ go }: { go: (r: string) => void }) {
  const r = useRecovery(), st = useStore(), now = Date.now();
  const [pick, setPick] = useState<Muscle | null>(null);
  const cur = pick ? r[pick] : null;
  const rows: Feel[] = ['ready', 'nearly', 'tired'];
  const fresh = readiest(r), any = st.sessions.some((s) => s.status === 'done');
  return (
    <div className="grid pc:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] gap-x-10 gap-y-6 items-start">
      <div className="floor rounded-md p-3"><div className="flex gap-2">{(['front', 'back'] as const).map((s) => <BodySide key={s} side={s} parts={s === 'front' ? FRONT : BACK} fill={(m) => LOOK[r[m].state].c} hatch={(m) => r[m].state === 'tired'} name={(m) => `${muscleName(m)}: ${LOOK[r[m].state].name}`} pick={(m) => pick === m} onPick={setPick} label={`${s === 'front' ? 'Front' : 'Back'} of the body`} />)}</div>
        <ul className="flex justify-center flex-wrap gap-x-4 gap-y-1 mt-2 text-[0.9375rem]">{rows.map((f) => <li key={f} className="flex items-center gap-1.5"><span className="size-3.5 rounded-sm" style={{ background: f === 'tired' ? `repeating-linear-gradient(45deg, ${LOOK[f].c} 0 3px, #7f2a25 3px 5px)` : LOOK[f].c }} />{LOOK[f].name}</li>)}</ul></div>
      <div className="grid gap-6 min-w-0">
        <section aria-live="polite">{cur ? <>
          <h2 className="h-sec text-[1.375rem]">{muscleName(cur.muscle)}</h2>
          <p className="mt-1">{cur.said === 'sore' ? 'You said it’s still sore, so it’s resting.' : cur.said === 'fine' ? 'You said it feels fine, so it’s ready.' : cur.state === 'ready' ? (cur.last ? 'Rested and ready to train.' : 'Nothing’s worked it in the last week, so it’s ready.') : cur.state === 'nearly' ? 'Light work is fine now.' : 'Give this one a rest.'}{cur.between && cur.said !== 'sore' ? ` ${range(cur.between, now)}` : cur.readyAt ? ` We’ll ask again ${whenReady(cur.readyAt, now)}.` : ''}</p>
          {cur.last && <p className="text-soft">Last worked {said(dayKey(cur.last))}{cur.sets ? `, ${cur.sets} set${cur.sets === 1 ? '' : 's'}` : ' as a helper'}.</p>}
          {Math.abs(cur.pace - 1) >= 0.08 && <p className="text-soft">From what you’ve said before, this one takes you {cur.pace > 1 ? 'longer' : 'less time'} than most people.</p>}
          <p className="font-medium mt-3">How does it actually feel?</p><div className="flex flex-wrap gap-2 mt-2"><button className="chip" aria-pressed={cur.said === 'sore'} onClick={() => sayFeel(cur, 'sore')}>Still sore</button><button className="chip" aria-pressed={cur.said === 'fine'} onClick={() => sayFeel(cur, 'fine')}>Feels fine</button><button className="chip" onClick={() => go(`/build?m=${cur.muscle}`)}>Build a workout for it</button></div>
        </> : <><h2 className="h-sec text-[1.375rem]">{any ? 'What’s ready' : 'Everything’s fresh'}</h2><p className="mt-1">{any ? 'Tap a muscle to see when it’s ready, or to say how it feels.' : 'Do a workout and this fills in.'}</p></>}</section>
        <button className="btn btn-go" onClick={() => go(`/build?m=${fresh.join(',')}`)}>Build a workout from what’s ready</button>
        <div className="rows border-y border-line">{rows.map((f) => { const l = MUSCLES.filter((m) => r[m.id].state === f); return l.length ? <div key={f} className="py-3 grid grid-cols-[6.5rem_1fr] gap-2"><span className="font-semibold">{LOOK[f].name}</span><div className="flex flex-wrap gap-x-3">{l.map((m) => <button key={m.id} className="min-h-9 text-left underline decoration-line underline-offset-4" onClick={() => setPick(m.id)}>{m.name}{r[m.id].readyAt ? <span className="text-soft no-underline">, {whenReady(r[m.id].readyAt!, now)}</span> : null}</button>)}</div></div> : null; })}</div>
        <p className="text-soft text-[0.9375rem]">This is an estimate, not a measurement. It goes by how many hard sets you did and how long ago: about two days after three sets, longer after more. How you feel always beats it, and each time you say, its next guess for that muscle moves a little your way.</p>
      </div>
    </div>
  );
}
/** One line for the Today screen. */
export function ReadyLine({ go }: { go: (r: string) => void }) {
  const r = useRecovery();
  const main: Muscle[] = ['chest', 'upperback', 'lats', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes'];
  const tired = main.filter((m) => r[m].state === 'tired').map((m) => muscleName(m).toLowerCase()), nearly = main.filter((m) => r[m].state === 'nearly').length;
  // One muscle to ask about: worked hard in the last three days, and you haven't said.
  const ask = main.filter((m) => r[m].last && !r[m].said && r[m].sets > 0 && Date.now() - r[m].last! > 10 * 3_600_000 && Date.now() - r[m].last! < 72 * 3_600_000).sort((a, b) => r[b].sets - r[a].sets)[0];
  return <section><div className="flex items-center justify-between"><h2 className="h-sec">Recovery</h2><button className="btn btn-quiet btn-sm -mr-3" onClick={() => go('/train/recovery')}>See the map</button></div><p>{tired.length ? `Probably still resting: ${tired.slice(0, 4).join(', ')}${tired.length > 4 ? ` and ${tired.length - 4} more` : ''}.` : nearly ? 'Nearly everything should be ready.' : 'Everything should be ready to train.'}</p>{ask && <div className="flex flex-wrap items-center gap-2 mt-2"><span>How {/s$/.test(muscleName(ask)) ? 'are your' : 'is your'} {muscleName(ask).toLowerCase()}?</span><button className="chip" onClick={() => sayFeel(r[ask], 'sore')}>Still sore</button><button className="chip" onClick={() => sayFeel(r[ask], 'fine')}>Fine</button></div>}</section>;
}
