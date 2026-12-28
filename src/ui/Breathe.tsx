import { Check, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BREATHS, guided, LIMITS, linesFor, mindName, MEDITATIONS, OFTEN, ownBreath, perMinute, phaseAt, PROGRAMMES, THEMES, TIMER, type Breath, type Meditation, type Often, type Theme } from '../core/breath';
import { addDays, clock, dayKey } from '../core/dates';
import { programmeNow, startProgramme } from '../app/mind';
import { quietly } from '../app/rewards';
import { bell, buzz, keepAwake, tick, wakeSound } from '../app/sound';
import { put, remove, restore, setProfile, uid, useStore } from '../app/store';
import { hush, setVoiceLevel, speak, voiceLevel } from '../app/voice';
import { isAndroid, local } from '../app/platform';
import { BreathLoop } from './art';
import { Choice, Page, Sheet, Stepper, Switch, toast } from './bits';
import { Back } from './Plan';
import { Mood } from './Session';
import { ambient, play, stop, useAmbient } from '../app/ambient';
import { SoundPicker, Volume } from './Sounds';

type Go = (r: string) => void;
const minutesLine = (l: { day: string; secs: number }[]) => { const m = Math.round(l.filter((x) => x.day > addDays(dayKey(), -7)).reduce((a, x) => a + x.secs, 0) / 60); return m ? `${m} minute${m === 1 ? '' : 's'} over the last seven days.` : null; };
const Row = ({ name, about, side, on }: { name: string; about: string; side: string; on: () => void }) => <button className="w-full text-left py-3 min-h-16 flex justify-between gap-4" onClick={on}><span className="min-w-0"><span className="h-sec block">{name}</span><span className="text-soft">{about}</span></span><span className="text-soft shrink-0 pt-0.5">{side}</span></button>;
const Care = () => <p className="text-soft mt-6 max-w-[65ch]">Sit or lie down for these, and never do them in water or while driving. Go back to normal breathing if you feel dizzy. If you’re pregnant or have a heart or lung condition, skip the long holds.</p>;
const span = (m: Meditation) => (m.mins.length > 1 ? `${m.mins[0]} to ${m.mins[m.mins.length - 1]} min` : `${m.mins[0]} min`);

/** One session at `/breathe/:id`, or the list of breathing patterns. */
export function Breathe({ id, query, go }: { id?: string; query?: URLSearchParams; go: Go }) {
  const st = useStore(), own = id ? st.get('breath', id) : undefined;
  const b = BREATHS.find((x) => x.id === id) ?? (own ? ownBreath(id!, own.name, own.secs, own.mins) : undefined), m = MEDITATIONS.find((x) => x.id === id);
  if (b || m || id === TIMER) return <Player key={id} b={b} m={m} go={go} prog={query?.get('prog') ?? undefined} first={Number(query?.get('mins')) || undefined} />;
  return <Patterns go={go} />;
}
function Patterns({ go }: { go: Go }) {
  const st = useStore(), mine = st.list('breath').sort((a, b) => a.made - b.made), [edit, setEdit] = useState<string | null>(null);
  return (
    <Page title="Breathe" back={<Back to="/mind" name="Mind" go={go} />}>
      <p className="mb-5 max-w-[60ch]">{minutesLine(st.list('mind')) ?? 'Pick one and follow the loop. Three minutes is plenty.'}</p>
      <div className="grid pc:grid-cols-2 gap-x-10 gap-y-8 items-start">
        <section><h2 className="wide text-[1.375rem] mb-1">Patterns</h2><div className="rows border-y border-line">{BREATHS.map((x) => <Row key={x.id} name={x.name} about={x.when} side={`${x.mins} min`} on={() => go(`/breathe/${x.id}`)} />)}</div></section>
        <section><h2 className="wide text-[1.375rem] mb-1">Yours</h2>{mine.length > 0 && <ul className="rows border-y border-line">{mine.map((x) => { const p = ownBreath(x.id, x.name, x.secs, x.mins); return <li key={x.id} className="flex items-center gap-1"><span className="flex-1 min-w-0"><Row name={x.name} about={p.when} side={`${x.mins} min`} on={() => go(`/breathe/${x.id}`)} /></span><button className="btn btn-quiet btn-sm" aria-label={`Change ${x.name}`} onClick={() => setEdit(x.id)}>Change</button></li>; })}</ul>}
          <p className="text-soft my-3">Set your own seconds for breathing in, holding, and breathing out.</p><button className="btn" onClick={() => setEdit('new')}><Plus size={18} aria-hidden="true" />Make a pattern</button></section>
      </div>
      <Care />
      {edit && <Builder id={edit} onClose={() => setEdit(null)} go={go} />}
    </Page>
  );
}
function Builder({ id, onClose, go }: { id: string; onClose: () => void; go: Go }) {
  const st = useStore(), was = st.get('breath', id), [name, setName] = useState(was?.name ?? ''), [s, setS] = useState<[number, number, number, number]>(was?.secs ?? [4, 0, 6, 0]), [mins, setMins] = useState(was?.mins ?? 3);
  const b = ownBreath('x', name, s, mins), lim = [LIMITS.in, LIMITS.hold, LIMITS.out, LIMITS.hold], fit = (i: number, v: number) => Math.min(lim[i][1], Math.max(lim[i][0], Math.round(v * 2) / 2)), set = (i: number, v: number) => setS((x) => x.map((y, k) => (k === i ? fit(i, v) : y)) as typeof s);
  const keep = () => { const k = was ? id : uid(); put(k, 'breath', { name: name.trim() || 'My breathing', secs: s, mins, made: was?.made ?? Date.now() }); return k; };
  return <Sheet title={was ? 'Change your pattern' : 'Make a pattern'} onClose={onClose}><div className="grid gap-4">
    <label>Name<input className="field mt-1" value={name} maxLength={40} placeholder="My breathing" onChange={(e) => setName(e.target.value)} /></label>
    {['Breathe in', 'Hold', 'Breathe out', 'Hold again'].map((n, i) => <div key={n} className="grid grid-cols-[1fr_10rem] items-center gap-3"><span>{n}<span className="block text-soft text-[0.9375rem]">seconds</span></span><Stepper label={n} value={s[i]} onChange={(v) => v !== undefined && set(i, v)} down={() => set(i, s[i] - 0.5)} up={() => set(i, s[i] + 0.5)} /></div>)}
    <Choice label="Minutes" value={mins} onChange={setMins} options={[1, 2, 3, 5, 10].map((n) => ({ id: n, name: `${n} min` }))} />
    <p className="text-soft">{perMinute(b)} breaths a minute. {perMinute(b) < 4 ? 'That’s very slow. Shorten it if you feel short of air.' : s[2] >= s[0] ? 'Breathing out for longer than in is the calming way round.' : 'Breathing in for longer than out tends to wake you up.'}{b.care ? ` ${b.care}` : ''}</p>
    <div className="grid gap-2"><button className="btn btn-go" onClick={() => { const k = keep(); onClose(); go(`/breathe/${k}`); }}>Save and try it</button><button className="btn" onClick={() => { keep(); onClose(); toast('Saved'); }}>Save</button>{was && <button className="btn btn-bad" onClick={() => { remove(id); onClose(); toast(`${was.name} deleted`, () => restore(id)); }}><Trash2 size={18} aria-hidden="true" />Delete</button>}</div></div></Sheet>;
}

/** Meditations by the moment they're for. */
export function Meditate({ go, theme }: { go: Go; theme?: string }) {
  const st = useStore(), p = programmeNow(), [t, setT] = useState<Theme | 'all'>(THEMES.some((x) => x.id === theme) ? (theme as Theme) : 'all'), next = p && !p.today ? p.p.days[p.done] : null;
  const list = MEDITATIONS.filter((m) => t === 'all' || m.theme === t);
  return (
    <Page title="Meditate" back={<Back to="/mind" name="Mind" go={go} />}>
      <div className="grid pc:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-x-12 gap-y-8 items-start">
        <section className="min-w-0"><p className="mb-4">{minutesLine(st.list('mind')) ?? 'Somebody to talk you through it, for as long as you’ve got.'}</p>
          <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="What for">{[{ id: 'all' as const, name: 'All' }, ...THEMES].map((x) => <button key={x.id} className="chip" aria-pressed={t === x.id} onClick={() => setT(x.id)}>{x.name}</button>)}</div>
          <div className="rows border-y border-line">{list.map((m) => <Row key={m.id} name={m.name} about={m.when} side={span(m)} on={() => go(`/breathe/${m.id}`)} />)}</div></section>
        <div className="grid gap-8 min-w-0">
          <section className="panel"><h2 className="h-sec">{p ? p.p.name : 'A few minutes a day'}</h2>{p ? <><p className="mt-1 mb-3">{p.done >= p.p.days.length ? 'You’ve done every day of it.' : p.today ? `Day ${p.done} of ${p.p.days.length} is done. Back tomorrow.` : `Day ${p.done + 1} of ${p.p.days.length}: ${mindName(next!.id).toLowerCase()}, ${next!.mins} min.`}</p>{next && <button className="btn btn-go w-full" onClick={() => go(`/breathe/${next.id}?mins=${next.mins}&prog=${p.p.id}`)}>Do today’s</button>}<button className="btn btn-quiet w-full" onClick={() => go('/mind/programme')}>See the whole thing</button></> : <><p className="mt-1 mb-3">Seven days to find out what you like, or thirty to make it a habit.</p><button className="btn w-full" onClick={() => go('/mind/programme')}>Look at the programmes</button></>}</section>
          <section><h2 className="h-sec">Just a timer</h2><p className="text-soft mt-1 mb-3">No voice. A bell now and then if you’d like one.</p><button className="btn w-full" onClick={() => go(`/breathe/${TIMER}`)}>Open the quiet timer</button></section>
          <button className="text-left panel flex items-center gap-3" onClick={() => go('/breathe')}><span className="flex-1"><span className="h-sec block">Rather just breathe?</span><span className="text-soft">Follow the loop, no talking.</span></span><ChevronRight aria-hidden="true" /></button>
        </div>
      </div>
      <Care />
    </Page>
  );
}
export function ProgrammePage({ go }: { go: Go }) {
  const st = useStore(), p = programmeNow();
  return (
    <Page title="Programmes" back={<Back to="/meditate" name="Meditate" go={go} />}>
      <div className="grid pc:grid-cols-2 gap-x-12 gap-y-9 items-start">{PROGRAMMES.map((x) => { const on = p?.p.id === x.id, done = on ? p.done : 0; return (
        <section key={x.id} className="min-w-0"><h2 className="wide text-[1.375rem]">{x.name}</h2><p className="text-soft mt-1 mb-3">{x.about}</p>
          {on ? <div className="flex flex-wrap items-center gap-2 mb-3"><span><b>{done}</b> of {x.days.length} done.{p.today ? ' Today’s is done.' : ''}</span><button className="btn btn-quiet btn-sm" onClick={() => { const was = st.profile.programme; startProgramme(); toast('Stopped. What you’ve done is kept', () => setProfile({ programme: was })); }}>Stop</button></div> : <button className="btn mb-3" onClick={() => { const was = st.profile.programme; startProgramme(x.id); toast(`${x.name} started`, () => setProfile({ programme: was })); }}>Start this one</button>}
          <ol className="rows border-y border-line">{x.days.map((d, i) => { const now = on && i === done && !p.today, was = i < done; return <li key={i} className="py-2.5 flex items-center gap-3"><span className={`grid place-items-center size-8 rounded-full shrink-0 num ${was ? 'bg-[#1e8a4c] text-white' : 'border-2 border-[var(--control)]'}`}>{was ? <Check size={17} aria-label="Done" /> : i + 1}</span><span className="flex-1 min-w-0"><span className="font-medium">{mindName(d.id)}</span> <span className="text-soft">{d.mins} min</span>{d.note && <span className="block text-soft text-[0.9375rem]">{d.note}</span>}</span>{now && <button className="btn btn-sm btn-go shrink-0" onClick={() => go(`/breathe/${d.id}?mins=${d.mins}&prog=${x.id}`)}>Start</button>}</li>; })}</ol></section>); })}</div>
    </Page>
  );
}

const ambientHere = () => { const a = ambient(); return a.on && a.slot === 'calm'; };
/** How it tells you what to do. Vibration on its own means exactly that: no bells, no ticks, no voice. */
type Guide = 'tick' | 'voice' | 'feel' | 'see';
const FEEL: Record<string, number | number[]> = { In: [30, 40, 45, 40, 70], 'Top up': 60, Hold: 18, Out: 260, 'Long out': 340 };
const BELLS = [0, 1, 2, 5, 10];
const canFeel = () => isAndroid || (typeof navigator.vibrate === 'function' && matchMedia('(pointer: coarse)').matches);

/** Runs any of them. In a routine it starts straight away and hands over when it's done. */
export function Player({ b, m, go, prog, first, routine }: { b?: Breath; m?: Meditation; go: Go; prog?: string; first?: number; routine?: { mins: number; onDone: () => void } }) {
  const x = b ?? m ?? { id: TIMER, name: 'Quiet timer', when: 'Sit however you like. It’ll tell you when the time’s up', mins: [5], quiet: false };
  const lens = (b ? [1, 2, 3, 5, 10].concat(b.mins) : m ? m.mins : [3, 5, 10, 15, 20, 30]).concat(first ?? []).filter((v, i, a) => a.indexOf(v) === i).sort((p, q) => p - q);
  const [mins, setMins] = useState(routine?.mins ?? first ?? (b ? b.mins : m ? m.mins[Math.min(1, m.mins.length - 1)] : local.get('timer.mins', 10)));
  const [run, setRun] = useState<'ready' | 'on' | 'paused' | 'done'>(routine ? 'on' : 'ready');
  const [t, setT] = useState(0);
  const [guide, setG] = useState<Guide>(() => (m?.story ? 'voice' : local.get<Guide>('guide', local.get('voice', false) ? 'voice' : 'tick'))), [often, setO] = useState<Often>(local.get<Often>('guide.often', 'often'));
  const [shut, setShut] = useState(local.get('guide.shut', false)), [endQuiet, setEndQuiet] = useState(x.quiet || local.get('guide.quiet', false)), [every, setEvery] = useState<number>(local.get('timer.every', 0)), [level, setLevel] = useState(voiceLevel());
  const [before, setBefore] = useState<number>(); const [after, setAfter] = useState<number>(); const [peek, setPeek] = useState(false);
  const am = useAmbient(), music = Object.keys(am.mixes.calm).length > 0;
  const voice = guide === 'voice' || (shut && guide !== 'feel'), sounds = guide === 'tick' || guide === 'voice';
  // Leaving this screen part-way through stops the sound it started.
  useEffect(() => () => { if (ambientHere()) stop(2); }, []);
  const base = useRef({ from: 0, at: 0 }); const said = useRef(''); const rec = useRef<string | null>(null);
  const total = mins * 60, lines = m ? linesFor(m, often) : [];
  const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    if (run !== 'on') return;
    base.current.at = performance.now();
    let f = 0; let alive = true;
    const step = () => { if (!alive) return; setT(base.current.from + (performance.now() - base.current.at) / 1000); f = requestAnimationFrame(step); };
    step(); keepAwake(true);
    return () => { alive = false; cancelAnimationFrame(f); base.current.from += (performance.now() - base.current.at) / 1000; keepAwake(false); hush(); };
  }, [run]);
  const ph = b ? phaseAt(b, t) : null;
  const line = m ? Math.min(lines.length - 1, Math.floor((t / total) * lines.length)) : 0;
  // Finish a breathing cycle rather than stopping halfway through a breath.
  const cyc = b ? b.phases.reduce((a, p) => a + p.secs, 0) : 1, end = b ? Math.ceil(total / cyc) * cyc : total;
  const ring = every && !b && !m ? Math.floor(t / (every * 60)) : 0;
  useEffect(() => {
    if (run !== 'on') return;
    if (t >= end) { finish(end); return; }
    const k = b ? `${ph!.cycle}:${ph!.i}` : m ? `${line}` : `b${ring}`;
    if (k === said.current) return;
    const start = said.current === ''; said.current = k;
    if (b) {
      if (!guided(ph!.cycle, often)) return;
      const say = b.phases[ph!.i].say;
      if (guide === 'feel') buzz(FEEL[say] ?? 30); else if (sounds) { if (!voice) tick(); buzz(ph!.i === 0 ? 40 : 18); }
      if (voice) speak(say === 'In' || say === 'Out' ? `Breathe ${say.toLowerCase()}` : say, 0.85);
    } else if (m) { if (voice) speak(lines[line], m.quiet ? 0.78 : 0.85); else if (line && guide === 'tick' && !m.quiet) tick(); else if (guide === 'feel') buzz(40); }
    else if (!start) { if (guide === 'feel') buzz([90, 60, 90]); else bell(); }
  });
  function finish(secs: number) {
    hush();
    const save = () => { if (secs >= 20) { rec.current = uid(); put(rec.current, 'mind', { day: dayKey(), what: x.id, secs: Math.round(secs), before, after, ...(prog ? { prog } : {}) }); } };
    // Quiet means quiet: no bell, no buzz, no chime for what it earned, and any sound fades right away over half a minute.
    if (endQuiet) { if (ambientHere()) stop(30); quietly(save); }
    else { if (sounds) bell(); if (guide !== 'see') buzz([80, 80, 80]); if (ambientHere()) stop(6); save(); }
    setPeek(false); setRun('done'); routine?.onDone();
  }
  const mood = (v: number) => { setAfter(v); if (rec.current) put(rec.current, 'mind', { day: dayKey(), what: x.id, secs: Math.round(Math.min(t, end)), before, after: v, ...(prog ? { prog } : {}) }); };
  const begin = () => { wakeSound(); if (!endQuiet && sounds) bell(); if (music) play('calm', 4); if (!b && !m) local.set('timer.mins', mins); setRun('on'); };
  const Line = ({ name, about, on, set }: { name: string; about?: string; on: boolean; set: (v: boolean) => void }) => <label className="flex items-center justify-between gap-4 py-3"><span>{name}{about && <span className="block text-soft text-[0.9375rem]">{about}</span>}</span><Switch label={name} on={on} onChange={set} /></label>;
  // Eyes closed, or drifting off: a black screen that only comes back if you touch it.
  const dark = (run === 'on' && shut && !peek) || (run === 'done' && endQuiet && !!x.quiet && !peek);
  if (run === 'done' && routine) return null;
  return (
    <div className="floor min-h-full">{dark && <button className="fixed inset-0 z-40 bg-black text-[#4a5157] grid place-items-end pb-16 justify-items-center w-full" onClick={() => setPeek(true)}><span>Tap to see the screen</span></button>}<div className="max-w-xl mx-auto px-4 py-6">
      <h1 className="h-page">{x.name}</h1><p className="text-soft mt-1">{x.when}.</p>
      {run === 'done' ? <div className="mt-8 grid gap-5"><p className="wide text-[1.5rem]">{clock(Math.min(t, end))} done</p>{rec.current ? <div><p className="mb-2">How do you feel now?</p><Mood value={after} onChange={mood} /></div> : <p className="text-soft">That was under 20 seconds, so it isn’t saved.</p>}<div className="grid gap-2"><button className="btn btn-go" onClick={() => go(prog ? '/mind/programme' : '/mind')}>Done</button><button className="btn" onClick={() => go(b ? '/breathe' : '/meditate')}>Another one</button></div></div>
        : <>
          {b ? <div className="my-4"><BreathLoop open={run === 'ready' ? 0.15 : calm ? 0.6 : ph!.open} label={run === 'ready' ? 'Ready' : b.phases[ph!.i].say} count={run === 'ready' ? undefined : Math.max(1, Math.ceil(ph!.left))} /></div>
            : <div className="min-h-56 grid place-items-center text-center py-6"><p className="text-[1.5rem] leading-snug font-medium max-w-[26ch]">{m ? (run === 'ready' ? (m.story ? 'Get into bed first. It reads itself to you, and there’s nothing to follow.' : 'Find somewhere comfortable. The lines change slowly; you can close your eyes between them.') : lines[line]) : run === 'ready' ? 'Nothing to follow. Notice your breath, or whatever turns up.' : <span className="wide text-[3rem]">{clock(Math.ceil(end - t))}</span>}</p></div>}
          <p className="sr-only" aria-live="polite">{run === 'on' && b && !voice ? b.phases[ph!.i].say : ''}</p>
          {run === 'ready' ? <div className="grid gap-5">
            <div className="flex flex-wrap gap-2 justify-center" role="group" aria-label="Length">{lens.map((n) => <button key={n} className="chip" aria-pressed={n === mins} onClick={() => setMins(n)}>{n} min</button>)}</div>
            {b?.care && <p className="text-center text-soft">{b.care}</p>}
            {!b && !m && <div><p className="mb-2">A bell along the way</p><Choice label="A bell along the way" value={every} onChange={(v) => { setEvery(v); local.set('timer.every', v); }} options={BELLS.map((n) => ({ id: n, name: n ? `${n} min` : 'None' }))} /></div>}
            <button className="btn btn-go" onClick={begin}>Start</button>
            <SoundPicker slot="calm" title="Background sound" />
            <section><h2 className="h-sec mb-2">How it guides you</h2>
              <Choice<Guide> label="How it guides you" value={guide} onChange={(v) => { setG(v); if (!m?.story) local.set('guide', v); if (v === 'feel') buzz(FEEL.In); if (v === 'voice') speak('Like this.', 0.85); }} options={[{ id: 'tick', name: b ? 'Ticks' : 'Bells' }, { id: 'voice', name: 'Voice' }, { id: 'feel', name: 'Buzz' }, { id: 'see', name: 'Screen' }]} />
              <p className="text-soft text-[0.9375rem] mt-1.5">{guide === 'feel' ? `${b ? 'A flutter to breathe in, one long buzz to breathe out.' : 'A buzz when it changes.'} No sound at all.${canFeel() ? '' : ' This device doesn’t seem to have a motor, so try it on your phone.'}` : guide === 'voice' ? 'Reads it to you.' : guide === 'see' ? 'Silent. Watch the screen.' : b ? 'A tick each time it changes.' : 'A bell at the start and end, and a tick when the words change.'}</p>
              {(b || (m && !m.story)) && <div className="mt-4"><p className="mb-2">{b ? 'How many breaths to guide' : 'How much to say'}</p><Choice label={b ? 'How many breaths to guide' : 'How much to say'} value={often} onChange={(v) => { setO(v); local.set('guide.often', v); }} options={OFTEN} /></div>}
              <div className="rows border-y border-line mt-4">
                {(b || m) && <Line name="Eyes closed" about={guide === 'feel' ? 'The screen goes black. Follow the buzz.' : 'The screen goes black and it’s read to you.'} on={shut} set={(v) => { setShut(v); local.set('guide.shut', v); }} />}
                <Line name="End in silence" about={x.quiet ? 'No bell, no buzz. The sound fades away over half a minute.' : 'No bell and no buzz when it’s over.'} on={endQuiet} set={(v) => { setEndQuiet(v); if (!x.quiet) local.set('guide.quiet', v); }} /></div>
              {voice && <label className="grid grid-cols-[6rem_1fr] items-center gap-3 mt-2">Voice level<input type="range" className="slider" min={0.1} max={1} step={0.05} value={level} style={{ ['--v' as string]: `${((level - 0.1) / 0.9) * 100}%` }} onChange={(e) => { const v = Number(e.target.value); setLevel(v); setVoiceLevel(v); }} /></label>}</section>
            {!m?.story && <div><p className="mb-2 text-soft">How do you feel? Optional.</p><Mood value={before} onChange={setBefore} /></div>}
          </div> : <div className="grid gap-3">{(b || m) && <p className="text-center num text-[1.25rem]">{clock(Math.ceil(end - t))} left</p>}<div className="grid grid-cols-2 gap-2"><button className="btn" onClick={() => { if (run === 'on') { if (ambientHere()) stop(1); setRun('paused'); } else { if (music) play('calm', 2); setRun('on'); } }}>{run === 'on' ? 'Pause' : 'Carry on'}</button><button className="btn" onClick={() => finish(t)}>{routine ? 'Next' : 'End here'}</button></div>{music && <Volume />}</div>}
        </>}
    </div></div>
  );
}
