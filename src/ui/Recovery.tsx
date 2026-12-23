import { useState } from 'react';
import { readiest } from '../core/build';
import { dayKey, daysBetween, niceDay } from '../core/dates';
import { recovery, type Feel, type Recovery } from '../core/recover';
import { MUSCLES, muscleName, type Muscle } from '../core/types';
import { put, remove, useStore } from '../app/store';
import { useNow } from './Session';

export function useRecovery(): Record<Muscle, Recovery> {
  const st = useStore(), now = useNow(60_000);
  return recovery(st.sessions, st.list('cardio'), st.list('sore'), now);
}
const LOOK: Record<Feel, { name: string; c: string }> = { tired: { name: 'Resting', c: '#d8473f' }, nearly: { name: 'Nearly there', c: '#f2b807' }, ready: { name: 'Ready', c: '#2f9d62' } };

// One half of each figure; the other half is the same shapes flipped.
const FRONT: [Muscle, string][] = [
  ['traps', 'M63 33 L78 41 Q70 43.5 62 43 Z'], ['shoulders', 'M80 42 Q92 42 94.5 54 Q94 62 90 65 Q83 58 80.5 50 Z'], ['chest', 'M61 45.5 L77 44.5 Q81 52 84 60 Q79 69 68 69 Q62 68 61 65 Z'],
  ['biceps', 'M85 64 Q90 67 94.5 64.5 Q98 75 96 86 Q91 90 87.5 85 Q84 75 85 64 Z'], ['forearms', 'M88.5 88.5 Q93 91 97 88 Q103 101 102 118 L95 119 Q88 104 88.5 88.5 Z'],
  ['abs', 'M61 71 L70 71.5 Q72 86 69.5 101 Q66 110 61 113 Z'], ['obliques', 'M72 71.5 L82 66 Q80 84 80.5 100 Q75 106 70.5 106 Q74.5 88 72 71.5 Z'],
  ['quads', 'M67 116 Q76 108 83 109 Q89 130 83.5 156 Q80 166 72 165 Q66 146 67 116 Z'], ['adductors', 'M61.5 116 L65.5 118 Q66 138 68.5 154 Q63 142 61.5 116 Z'], ['calves', 'M71 172 Q77 170 83 172 Q86 188 80.5 208 L74 208 Q69.5 190 71 172 Z'],
];
const BACK: [Muscle, string][] = [
  ['traps', 'M61 32 L78 41.5 Q70 47 67 54 L61 74 Z'], ['reardelts', 'M80 42 Q92 42 94.5 54 Q94 62 90 65 Q84 57 80 51 Z'], ['upperback', 'M69 53 Q74 47 79 52.5 L83.5 61 L78 68 L64 74 Z'],
  ['lats', 'M64 76 L79 70 L84.5 63 Q85 82 74.5 95 L63 90 Z'], ['triceps', 'M85 64 Q90 68 94.5 64.5 Q98 75 96 86 Q91 90 87.5 85 Q84 75 85 64 Z'], ['forearms', 'M88.5 88.5 Q93 91 97 88 Q103 101 102 118 L95 119 Q88 104 88.5 88.5 Z'],
  ['lowerback', 'M61 91 L74 97 Q73.5 104 76 108 L61 111 Z'], ['glutes', 'M61 113 Q78 107 84 113 Q88 127 79 134 Q67 137 61 131 Z'], ['hamstrings', 'M64 136 Q76 138 85 131 Q87 148 82 165 Q75 169 69 165 Q63 150 64 136 Z'], ['calves', 'M70 171 Q77 168 83.5 171 Q87 184 80.5 206 L74 206 Q68 186 70 171 Z'],
];
const SHELL = 'M60 7 Q70.5 7 70.5 19 Q70 27 66.5 29 L67 32.5 L80 39.5 Q95 40 97 55 Q101 72 99 86 Q106 100 104.5 120 Q106 130 100.5 131 Q95 131 94 121 Q86 104 86.5 88 L85 78 Q82.5 92 83.5 106 Q93 130 86 160 L86 172 Q89.5 188 83 209 L87 217 L72 217 L72 209 Q66 190 68.5 171 Q66 160 61 134 L60 134 Z';

function Body({ parts, r, pick, onPick, label }: { parts: [Muscle, string][]; r: Record<Muscle, Recovery>; pick: Muscle | null; onPick: (m: Muscle) => void; label: string }) {
  const half = (flip: boolean) => (
    <g transform={flip ? 'matrix(-1 0 0 1 120 0)' : undefined}>
      <path d={SHELL} fill="#4a555c" />
      {parts.map(([m, d]) => { const s = r[m].state; return (
        <g key={m} role={flip ? undefined : 'button'} tabIndex={flip ? undefined : 0} aria-label={flip ? undefined : `${muscleName(m)}: ${LOOK[s].name}`} aria-pressed={flip ? undefined : pick === m} aria-hidden={flip || undefined} className="cursor-pointer outline-none [&:focus-visible>path:first-child]:stroke-white [&:focus-visible>path:first-child]:[stroke-width:2.4]" onClick={() => onPick(m)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(m); } }}>
          <path d={d} fill={LOOK[s].c} stroke={pick === m ? '#fff' : '#1a1e21'} strokeWidth={pick === m ? 2 : 1.2} />{s === 'tired' && <path d={d} fill="url(#rest-lines)" pointerEvents="none" />}
        </g>); })}
    </g>);
  return <figure className="flex-1 min-w-0"><svg viewBox="14 2 92 218" className="w-full max-h-[26rem] block" role="group" aria-label={`${label} of the body`}><defs><pattern id="rest-lines" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V5" stroke="#1a1e21" strokeWidth="1.6" strokeOpacity=".5" /></pattern></defs>{half(true)}{half(false)}</svg><figcaption className="text-center text-soft">{label}</figcaption></figure>;
}
const said = (d: string) => { const s = niceDay(d); return /^[A-Z][a-z]+$/.test(s) ? s.toLowerCase() : `on ${s}`; };
const whenReady = (t: number, now: number) => { const d = dayKey(t), n = daysBetween(dayKey(now), d), h = new Date(t).getHours(), part = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'; return n <= 0 ? (h < 17 ? `this ${part}` : 'tonight') : n === 1 ? `tomorrow ${part}` : said(d); };

export function RecoveryTab({ go }: { go: (r: string) => void }) {
  const r = useRecovery(), st = useStore(), now = Date.now();
  const [pick, setPick] = useState<Muscle | null>(null);
  const cur = pick ? r[pick] : null;
  const say = (m: Muscle, feel: 'sore' | 'fine') => put(`sore:${m}`, 'sore', { muscle: m, feel, at: Date.now() });
  const rows: Feel[] = ['ready', 'nearly', 'tired'];
  const fresh = readiest(r), any = st.sessions.some((s) => s.status === 'done');
  return (
    <div className="grid pc:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] gap-x-10 gap-y-6 items-start">
      <div className="floor rounded-md p-3"><div className="flex gap-2">{<Body parts={FRONT} r={r} pick={pick} onPick={setPick} label="Front" />}{<Body parts={BACK} r={r} pick={pick} onPick={setPick} label="Back" />}</div>
        <ul className="flex justify-center flex-wrap gap-x-4 gap-y-1 mt-2 text-[0.9375rem]">{rows.map((f) => <li key={f} className="flex items-center gap-1.5"><span className="size-3.5 rounded-sm" style={{ background: f === 'tired' ? `repeating-linear-gradient(45deg, ${LOOK[f].c} 0 3px, #7f2a25 3px 5px)` : LOOK[f].c }} />{LOOK[f].name}</li>)}</ul></div>
      <div className="grid gap-6 min-w-0">
        <section aria-live="polite">{cur ? <>
          <h2 className="h-sec text-[1.375rem]">{muscleName(cur.muscle)}</h2>
          <p className="mt-1">{cur.said === 'sore' ? 'You said it’s still sore, so it’s resting.' : cur.said === 'fine' ? 'You said it feels fine, so it’s ready.' : cur.state === 'ready' ? (cur.last ? 'Rested and ready to train.' : 'Nothing’s worked it in the last week, so it’s ready.') : cur.state === 'nearly' ? 'Light work is fine now.' : 'Give this one a rest.'}{cur.readyAt ? ` Should be ready ${whenReady(cur.readyAt, now)}.` : ''}</p>
          {cur.last && <p className="text-soft">Last worked {said(dayKey(cur.last))}{cur.sets ? `, ${cur.sets} set${cur.sets === 1 ? '' : 's'}` : ' as a helper'}.</p>}
          <div className="flex flex-wrap gap-2 mt-3"><button className="chip" aria-pressed={cur.said === 'sore'} onClick={() => (cur.said === 'sore' ? remove(`sore:${cur.muscle}`) : say(cur.muscle, 'sore'))}>Still sore</button><button className="chip" aria-pressed={cur.said === 'fine'} onClick={() => (cur.said === 'fine' ? remove(`sore:${cur.muscle}`) : say(cur.muscle, 'fine'))}>Feels fine</button><button className="chip" onClick={() => go(`/build?m=${cur.muscle}`)}>Build a workout for it</button></div>
        </> : <><h2 className="h-sec text-[1.375rem]">{any ? 'What’s ready' : 'Everything’s fresh'}</h2><p className="mt-1">{any ? 'Tap a muscle to see when it’s ready, or to say how it feels.' : 'Do a workout and this fills in.'}</p></>}</section>
        <button className="btn btn-go" onClick={() => go(`/build?m=${fresh.join(',')}`)}>Build a workout from what’s ready</button>
        <div className="rows border-y border-line">{rows.map((f) => { const l = MUSCLES.filter((m) => r[m.id].state === f); return l.length ? <div key={f} className="py-3 grid grid-cols-[6.5rem_1fr] gap-2"><span className="font-semibold">{LOOK[f].name}</span><div className="flex flex-wrap gap-x-3">{l.map((m) => <button key={m.id} className="min-h-9 text-left underline decoration-line underline-offset-4" onClick={() => setPick(m.id)}>{m.name}{r[m.id].readyAt ? <span className="text-soft no-underline">, {whenReady(r[m.id].readyAt!, now)}</span> : null}</button>)}</div></div> : null; })}</div>
        <p className="text-soft text-[0.9375rem]">A rough guide from how many hard sets you did and how long ago: about two days after three sets, longer after more. How you feel always beats the map.</p>
      </div>
    </div>
  );
}
/** One line for the Today screen. */
export function ReadyLine({ go }: { go: (r: string) => void }) {
  const r = useRecovery();
  const main: Muscle[] = ['chest', 'upperback', 'lats', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes'];
  const tired = main.filter((m) => r[m].state === 'tired').map((m) => muscleName(m).toLowerCase()), nearly = main.filter((m) => r[m].state === 'nearly').length;
  return <section><div className="flex items-center justify-between"><h2 className="h-sec">Recovery</h2><button className="btn btn-quiet btn-sm -mr-3" onClick={() => go('/train/recovery')}>See the map</button></div><p>{tired.length ? `Still resting: ${tired.slice(0, 4).join(', ')}${tired.length > 4 ? ` and ${tired.length - 4} more` : ''}.` : nearly ? 'Nearly everything’s ready.' : 'Everything’s ready to train.'}</p></section>;
}
