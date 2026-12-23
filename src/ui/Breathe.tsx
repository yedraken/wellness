import { useEffect, useRef, useState } from 'react';
import { BREATHS, MEDITATIONS, phaseAt, type Breath, type Meditation } from '../core/breath';
import { clock, dayKey } from '../core/dates';
import { bell, buzz, keepAwake, setSound, soundOn, tick, wakeSound } from '../app/sound';
import { put, uid, useStore } from '../app/store';
import { local } from '../app/platform';
import { BreathLoop } from './art';
import { Page, Switch } from './bits';
import { Mood } from './Session';
import { ambient, play, stop, useAmbient } from '../app/ambient';
import { MindTabs, SoundPicker, Volume } from './Sounds';

export function Breathe({ id, go }: { id?: string; go: (r: string) => void }) {
  const { list } = useStore();
  const b = BREATHS.find((x) => x.id === id), m = MEDITATIONS.find((x) => x.id === id);
  if (b || m) return <Player key={id} b={b} m={m} go={go} />;
  const mind = list('mind'), wk = mind.filter((x) => x.day > dayKey(Date.now() - 7 * 86_400_000));
  const row = (x: { id: string; name: string; when: string }, len: string) => <button key={x.id} className="w-full text-left py-3 min-h-16 flex justify-between gap-4" onClick={() => go(`/breathe/${x.id}`)}><span><span className="h-sec block">{x.name}</span><span className="text-soft">{x.when}</span></span><span className="text-soft shrink-0 pt-0.5">{len}</span></button>;
  return (
    <Page title="Mind">
      <MindTabs cur="breathe" go={go} />
      <p className="mb-5 max-w-[60ch]">{wk.length ? `${Math.round(wk.reduce((a, x) => a + x.secs, 0) / 60)} minutes over the last seven days.` : 'Pick one and follow the loop. Three minutes is plenty.'}</p>
      <div className="grid pc:grid-cols-2 gap-x-10 gap-y-7">
        <section><h2 className="wide text-[1.375rem] mb-1">Breathing</h2><div className="rows border-y border-line">{BREATHS.map((x) => row(x, `${x.mins} min`))}</div></section>
        <section><h2 className="wide text-[1.375rem] mb-1">Meditation</h2><div className="rows border-y border-line">{MEDITATIONS.map((x) => row(x, `${x.mins[0]} to ${x.mins[x.mins.length - 1]} min`))}</div></section>
      </div>
      <p className="text-soft mt-5 max-w-[65ch]">Sit or lie down for these, and never do them in water or while driving. Go back to normal breathing if you feel dizzy. If you’re pregnant or have a heart or lung condition, skip the long holds.</p>
    </Page>
  );
}
const ambientHere = () => { const a = ambient(); return a.on && a.slot === 'calm'; };
function speak(t: string) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; u.rate = 0.85; speechSynthesis.speak(u); } catch { /* no voice */ } }

function Player({ b, m, go }: { b?: Breath; m?: Meditation; go: (r: string) => void }) {
  const lens = b ? [1, 2, 3, 5, 10].concat(b.mins).filter((x, i, a) => a.indexOf(x) === i).sort((x, y) => x - y) : m!.mins;
  const [mins, setMins] = useState(b ? b.mins : m!.mins[Math.min(1, m!.mins.length - 1)]);
  const [run, setRun] = useState<'ready' | 'on' | 'paused' | 'done'>('ready');
  const [t, setT] = useState(0);
  const [sound, setS] = useState(soundOn()); const [voice, setVoice] = useState(local.get('voice', false));
  const [before, setBefore] = useState<number>(); const [after, setAfter] = useState<number>();
  const am = useAmbient(), music = Object.keys(am.mixes.calm).length > 0;
  // Leaving this screen part-way through stops the sound it started.
  useEffect(() => () => { if (ambientHere()) stop(2); }, []);
  const base = useRef({ from: 0, at: 0 }); const said = useRef(''); const rec = useRef<string | null>(null);
  const total = mins * 60, x = b || m!;
  const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    if (run !== 'on') return;
    base.current.at = performance.now();
    let f = 0; let alive = true;
    const step = () => { if (!alive) return; setT(base.current.from + (performance.now() - base.current.at) / 1000); f = requestAnimationFrame(step); };
    step(); keepAwake(true);
    return () => { alive = false; cancelAnimationFrame(f); base.current.from += (performance.now() - base.current.at) / 1000; keepAwake(false); try { speechSynthesis.cancel(); } catch { /* none */ } };
  }, [run]);
  const ph = b ? phaseAt(b, t) : null;
  const line = m ? Math.min(m.lines.length - 1, Math.floor((t / total) * m.lines.length)) : 0;
  // Finish a breathing cycle rather than stopping halfway through a breath.
  const cyc = b ? b.phases.reduce((a, p) => a + p.secs, 0) : 1, end = b ? Math.ceil(total / cyc) * cyc : total;
  useEffect(() => {
    if (run !== 'on') return;
    if (t >= end) { finish(end); return; }
    const k = b ? `${ph!.cycle}:${ph!.i}` : `${line}`;
    if (k !== said.current) { said.current = k; if (b) { tick(); buzz(ph!.i === 0 ? 40 : 18); if (voice) speak(b.phases[ph!.i].say); } else if (voice) speak(m!.lines[line]); else if (line) tick(); }
  });
  function finish(secs: number) { bell(); if (ambientHere()) stop(6); buzz([80, 80, 80]); setRun('done'); if (secs >= 20) { rec.current = uid(); put(rec.current, 'mind', { day: dayKey(), what: x.id, secs: Math.round(secs), before, after }); } }
  const mood = (v: number) => { setAfter(v); if (rec.current) put(rec.current, 'mind', { day: dayKey(), what: x.id, secs: Math.round(Math.min(t, end)), before, after: v }); };
  return (
    <div className="floor min-h-full"><div className="max-w-xl mx-auto px-4 py-6">
      <h1 className="h-page">{x.name}</h1><p className="text-soft mt-1">{x.when}.</p>
      {run === 'done' ? <div className="mt-8 grid gap-5"><p className="wide text-[1.5rem]">{clock(Math.min(t, end))} done</p>{rec.current ? <div><p className="mb-2">How do you feel now?</p><Mood value={after} onChange={mood} /></div> : <p className="text-soft">That was under 20 seconds, so it isn’t saved.</p>}<div className="grid gap-2"><button className="btn btn-go" onClick={() => go('/')}>Done</button><button className="btn" onClick={() => go('/breathe')}>Another one</button></div></div>
        : <>
          {b ? <div className="my-4"><BreathLoop open={run === 'ready' ? 0.15 : calm ? 0.6 : ph!.open} label={run === 'ready' ? 'Ready' : b.phases[ph!.i].say} count={run === 'ready' ? undefined : Math.max(1, Math.ceil(ph!.left))} /></div>
            : <div className="min-h-56 grid place-items-center text-center py-6"><p className="text-[1.5rem] leading-snug font-medium max-w-[24ch]">{run === 'ready' ? 'Find somewhere comfortable. The lines change slowly; you can close your eyes between them.' : m!.lines[line]}</p></div>}
          <p className="sr-only" aria-live="polite">{run === 'on' && b ? b.phases[ph!.i].say : ''}</p>
          {run === 'ready' ? <div className="grid gap-5">
            <div className="flex flex-wrap gap-2 justify-center" role="group" aria-label="Length">{lens.map((n) => <button key={n} className="chip" aria-pressed={n === mins} onClick={() => setMins(n)}>{n} min</button>)}</div>
            {b?.care && <p className="text-center text-soft">{b.care}</p>}
            <button className="btn btn-go" onClick={() => { wakeSound(); bell(); if (music) play('calm', 4); setRun('on'); }}>Start</button>
            <SoundPicker slot="calm" title="Background sound" />
            <div className="rows border-y border-line"><label className="flex items-center justify-between py-3">{b ? 'Tick on each breath' : 'Bells and ticks'}<Switch label={b ? 'Tick on each breath' : 'Bells and ticks'} on={sound} onChange={(v) => { setS(v); setSound(v); }} /></label><label className="flex items-center justify-between py-3">Read aloud<Switch label="Read aloud" on={voice} onChange={(v) => { setVoice(v); local.set('voice', v); }} /></label></div>
            <div><p className="mb-2 text-soft">How do you feel? Optional.</p><Mood value={before} onChange={setBefore} /></div>
          </div> : <div className="grid gap-3"><p className="text-center num text-[1.25rem]">{clock(Math.ceil(end - t))} left</p><div className="grid grid-cols-2 gap-2"><button className="btn" onClick={() => { if (run === 'on') { if (ambientHere()) stop(1); setRun('paused'); } else { if (music) play('calm', 2); setRun('on'); } }}>{run === 'on' ? 'Pause' : 'Carry on'}</button><button className="btn" onClick={() => finish(t)}>End here</button></div>{music && <Volume />}</div>}
        </>}
    </div></div>
  );
}
