import { PictureInPicture2, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { addDays, clock, DAY_NAMES, dayKey, daysBetween, fromKey, niceDay } from '../core/dates';
import { nextStep, RESTS, restFor, type Rest } from '../core/focus';
import { countdown, HOWS, subjectProgress, upcomingExams, type How } from '../core/revise';
import { BREAK_MIXES, sameMix } from '../core/sounds';
import { addSubject, dueNow, leftOver, letGo, nextSlot, reviewTopic } from '../app/mind';
import { POMODOROS, totalMins, type Rounds } from '../core/pomodoro';
import { useAmbient, play, setMix, stop } from '../app/ambient';
import { guardReady, letIn, useGuard } from '../app/guard';
import { isOn } from '../app/notifier';
import { again, breakFor, breakSounds, clearStray, elapsed, endBlock, getStray, getStudy, LENGTHS, markFinished, more, onStudy, parkThought, pause, quit, rateSound, remaining, resume, setBreakSounds, start, takeBreak, type Level, type StudyRun } from '../app/study';
import { put, remove, restore, state, uid, useStore } from '../app/store';
import { isAndroid, isDesktop, local } from '../app/platform';
import { PlateTimer } from './art';
import { Choice, NumField, Page, Sheet, Switch, toast } from './bits';
import { Back, Bar, Tag } from './Plan';
import { DeepSetup } from './Deep';
import { popOut, usePopped } from './PopOut';
import { useNow } from './Session';
import { SoundPicker, Volume } from './Sounds';
import { BagWaiting } from './Rewards';

export const useStudy = () => useSyncExternalStore(onStudy, getStudy);
const COLOUR: Record<number, string> = { 5: '#F4F6F6', 15: '#F2B807', 25: '#C8322B', 50: '#1F55C4', 0: '#1E8A4C' };
export const colourOf = (r: StudyRun) => (r.phase === 'break' ? '#1E8A4C' : COLOUR[r.mins] ?? '#C8322B');
const MOVES = ['Fifteen band pull-aparts, then fill your bottle.', 'Ten slow squats and look out of a window.', 'Walk to the furthest room and back.', 'Calf raises while the kettle boils.', 'Lie on the floor with your arms out for a minute.', 'Shake your arms and legs out, then stretch your chest in a doorway.'];
const hm = (s: number) => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };

export function Study({ go, length, slot }: { go: (r: string) => void; length?: number; slot?: boolean }) { const r = useStudy(); return r ? <Running go={go} /> : <Ready go={go} length={length} slot={slot} />; }

function Ready({ go, length, slot }: { go: (r: string) => void; length?: number; slot?: boolean }) {
  const st = useStore(), g = useGuard(), today = dayKey(), subjects = st.list('subject'), topics = st.list('topic'), next = nextSlot(), left = leftOver(), due = dueNow().length;
  const from = slot ? next : undefined; // straight from a reminder or the Mind screen: already filled in
  const [task, setTask] = useState(from?.topic ? topics.find((t) => t.id === from.topic)?.name ?? '' : ''); const [subject, setSubject] = useState<string | undefined>(from?.subject), [topic, setTopic] = useState<string | undefined>(from?.topic), [naming, setNaming] = useState(false), [name, setName] = useState('');
  const [mins, setMins] = useState<number>(from?.mins ?? (length && (LENGTHS as readonly number[]).includes(length) ? length : local.get('study.mins', 25))); const [level, setLevel] = useState<Level>(local.get<Level>('study.level', 'quiet')); const [away, setAway] = useState(local.get('study.away', false));
  const [way, setWay] = useState<'one' | 'rounds'>(length || from ? 'one' : local.get<'one' | 'rounds'>('study.way', 'one')); const [rounds, setRounds] = useState<Rounds>(local.get<Rounds>('study.rounds', { ...POMODOROS[0].r, auto: true }));
  const all = st.list('study'), mine = all.filter((s) => s.day === today), total = mine.reduce((a, s) => a + s.secs, 0);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => ({ d, s: all.filter((x) => x.day === d).reduce((a, x) => a + x.secs, 0) })), max = Math.max(3600, ...week.map((w) => w.s));
  const step = nextStep(all, mins, today);
  const take = (x: NonNullable<typeof next>) => { setSubject(x.subject); setTopic(x.topic); setTask(topics.find((t) => t.id === x.topic)?.name ?? ''); setMins(x.mins); setWay('one'); };
  const exam = upcomingExams(st.list('exam'), today)[0], picked = subjects.find((s) => s.id === subject), choices = topics.filter((t) => t.subject === subject);
  const deepOk = guardReady(g), used: Level = level === 'deep' && !deepOk ? 'quiet' : level;
  const begin = () => {
    local.set('study.mins', mins); local.set('study.level', level); local.set('study.away', away); local.set('study.way', way); local.set('study.rounds', rounds);
    start({ task: task || (topic ? topics.find((t) => t.id === topic)?.name ?? '' : ''), mins, rounds: way === 'rounds' ? rounds : null, level: used, away: isAndroid && away, subject: picked?.id, topic: picked ? topic : undefined }); window.scrollTo(0, 0);
  };
  return (
    <Page title="Focus" back={<Back to="/mind" name="Mind" go={go} />} aside={exam && <button className="btn btn-quiet btn-sm -mr-3 min-w-0" onClick={() => go('/study/plan')}><span className="truncate">{subjects.find((s) => s.id === exam.subject)?.name ?? exam.name}: {countdown(daysBetween(today, exam.day)).toLowerCase()}</span></button>}>
      <div className="grid pc:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-x-12 gap-y-9 items-start">
        <form className="grid gap-7 min-w-0" onSubmit={(e) => { e.preventDefault(); begin(); }}>
          {next && !(subject === next.subject && topic === next.topic) && <div className="panel flex items-center justify-between gap-3"><span className="min-w-0"><span className="block text-soft text-[0.9375rem]">Next in your timetable, {next.time}</span><span className="font-semibold"><Tag s={subjects.find((s) => s.id === next.subject)} /></span></span><button type="button" className="btn btn-sm shrink-0" onClick={() => take(next)}>Set it up</button></div>}
          <label><span className="wide text-[1.5rem] block mb-2">What’s the one thing?</span><input className="field text-[1.125rem]" value={task} maxLength={120} onChange={(e) => setTask(e.target.value)} placeholder="Read the first two pages" /><span className="text-soft text-[0.9375rem] block mt-1.5">Make it small enough to start in the next minute. You can leave it blank.</span></label>
          {left.length > 0 && !task && <div><p className="font-medium mb-2">Pick up where you left off</p><ul className="flex flex-wrap gap-2">{left.map((x) => <li key={x.id} className="chip !pr-1 max-w-full"><button type="button" className="min-w-0 truncate min-h-11" onClick={() => { setTask(x.task); if (x.subject && subjects.some((s) => s.id === x.subject)) setSubject(x.subject); }}>{x.task}</button><button type="button" className="grid place-items-center size-9 rounded-full shrink-0" aria-label={`Stop offering ${x.task}`} onClick={() => { letGo(x.id); toast('Let go'); }}><X size={16} /></button></li>)}</ul></div>}
          <div><p className="font-medium mb-2">What’s it for?</p><div className="flex flex-wrap gap-2" role="group" aria-label="Subject">{subjects.map((s) => <button type="button" key={s.id} className="chip max-w-full" aria-pressed={s.id === subject} onClick={() => { setSubject(s.id === subject ? undefined : s.id); setTopic(undefined); }}><span className="size-3 rounded-[3px] shrink-0 border border-[var(--control)]" style={{ background: s.colour }} aria-hidden="true" /><span className="truncate">{s.name}</span></button>)}
            {!naming && <button type="button" className="chip" onClick={() => setNaming(true)}><Plus size={16} aria-hidden="true" />{subjects.length ? 'New' : 'Add a subject'}</button>}</div>
            {naming && <div className="flex gap-2 mt-2"><input className="field flex-1 min-w-0" autoFocus aria-label="Name of the subject" placeholder="Biology" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (name.trim()) { setSubject(addSubject(name)); setTopic(undefined); setName(''); setNaming(false); } } }} /><button type="button" className="btn" disabled={!name.trim()} onClick={() => { setSubject(addSubject(name)); setTopic(undefined); setName(''); setNaming(false); }}>Add</button></div>}
            {picked && choices.length > 0 && <label className="block mt-3">Topic<select className="field mt-1" value={topic ?? ''} onChange={(e) => { const t = choices.find((x) => x.id === e.target.value); setTopic(t?.id); if (t && !task) setTask(t.name); }}><option value="">Not a particular one</option>{choices.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}</div>
          <div><h2 className="h-sec mb-2">How long?</h2>
            <Choice label="How to split the time" value={way} onChange={setWay} options={[{ id: 'one', name: 'One block' }, { id: 'rounds', name: 'Pomodoro' }]} />
            {way === 'one' ? <><div className="flex flex-wrap gap-2 mt-3" role="group" aria-label="Length">{LENGTHS.map((n) => <button type="button" key={n} className="chip" aria-pressed={n === mins} onClick={() => setMins(n)}>{n === 0 ? 'Until I stop' : n === 5 ? 'Just 5 min' : `${n} min`}</button>)}</div><p className="text-soft mt-2">{mins === 5 ? 'Starting is the hard part. After five you can stop, or carry on.' : mins === 0 ? 'Counts up. Good for when you’re already in the zone.' : `Then a ${breakFor(mins)}-minute break.`}</p></>
              : <Pomodoro r={rounds} onChange={setRounds} />}
            {way === 'one' && step && <p className="mt-3">{step.why} <button type="button" className="underline text-link min-h-11" onClick={() => setMins(step.to)}>Try {step.to} minutes</button></p>}</div>
          <button className="btn btn-go">{used === 'deep' ? 'Start deep focus' : 'Start studying'}</button>
          <section><h2 className="h-sec mb-2">Shut out distractions</h2>
            <Choice label="How much to shut out" value={level} onChange={setLevel} options={[{ id: 'off', name: 'Nothing' }, { id: 'quiet', name: 'Reminders' }, { id: 'deep', name: 'Deep focus' }]} />
            <p className="text-soft mt-2">{level === 'off' ? 'Wellness keeps reminding you as usual.' : level === 'quiet' ? 'Water, food and training reminders are skipped during a block. Ones you made yourself still ring.' : isAndroid ? 'Only apps you’ve approved open. Anything else brings you back here.' : isDesktop ? 'Only programs and websites you’ve approved stay open. Anything else brings you back here.' : 'Only websites you’ve approved open. Anything else shows your timer.'}</p>
            {level === 'deep' && <DeepSetup key={picked?.id ?? ''} away={away} onAway={setAway} subject={picked?.id} />}</section>
          <SoundPicker slot="study" title="Sound while you study" />
          <BreakSound />
          <details><summary className="min-h-11 flex items-center text-link">Do focus sounds really help?</summary><div className="grid gap-2 max-w-[62ch]"><p><b>The focus pulse.</b> In <a target="_blank" rel="noreferrer" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11499863/">a 2024 study</a>, music with a fast flutter held attention better for people with more ADHD-like traits, and 16 times a second at medium strength did best. It was a small study, and its lead author works for the company whose music it tested. These tracks use the same idea but haven’t been tested.</p><p><b>Noise.</b> <a target="_blank" rel="noreferrer" href="https://pubmed.ncbi.nlm.nih.gov/38428577/">A review of 13 studies</a> found white and pink noise gave children and young adults with ADHD a small lift on attention tasks, and made people without ADHD slightly worse. It found no studies of brown noise.</p><p>So go by how you get on. None of this replaces treatment.</p></div></details>
        </form>
        <div className="grid gap-9 min-w-0">
          <div className="grid grid-cols-2 gap-2"><button type="button" className="btn !px-2" onClick={() => go('/study/plan')}>Plan and exams</button><button type="button" className="btn !px-2" onClick={() => go('/study/topics')}>{due ? `${due} to go over` : 'Topics'}</button></div>
          <section><h2 className="h-sec">Today</h2><p className="mt-1">{total ? <><span className="num">{hm(total)}</span> over {mine.length} block{mine.length === 1 ? '' : 's'}.</> : 'Nothing yet. Five minutes counts.'}</p>
            <div className="grid grid-cols-7 gap-2 mt-4" role="img" aria-label={week.map((w) => `${niceDay(w.d)}: ${hm(w.s)}`).join('. ')}>{week.map((w) => <div key={w.d} title={`${niceDay(w.d)}: ${hm(w.s)}`} className="grid gap-1 text-center"><span className="h-20 flex items-end"><span className="w-full rounded-t-[4px]" style={{ height: w.s ? `${Math.max(5, (w.s / max) * 100)}%` : 2, background: w.s ? 'var(--mark)' : 'var(--line)' }} /></span><span className={`text-sm ${w.d === today ? 'font-bold' : 'text-soft'}`}>{DAY_NAMES[fromKey(w.d).getDay()].slice(0, 2)}</span></div>)}</div>
            {mine.some((m) => m.task) && <ul className="rows mt-4">{mine.filter((m) => m.task).sort((a, b) => b.start - a.start).slice(0, 6).map((m) => <li key={m.id} className="py-2 flex justify-between gap-3"><span className={m.finished ? 'line-through text-soft' : ''}>{m.task}</span><span className="text-soft shrink-0">{hm(m.secs)}</span></li>)}</ul>}{all.length > 0 && <button type="button" className="btn btn-quiet btn-sm -ml-3 mt-1" onClick={() => go('/progress/studying')}>See how it’s going</button>}</section>
          {subjects.some((s) => s.daily || s.weekly) && <section><h2 className="h-sec mb-2">Your goals</h2><ul className="grid gap-3">{subjects.filter((s) => s.daily || s.weekly).map((s) => { const q = subjectProgress(s.id, s, all, today), v = s.weekly ? q.week : q.today, of = (s.weekly ?? s.daily)!; return <li key={s.id} className="grid gap-1"><span className="flex justify-between gap-3"><span className="font-medium min-w-0"><Tag s={s} /></span><span className="text-soft shrink-0">{hm(v * 60)} of {hm(of * 60)} {s.weekly ? 'this week' : 'today'}</span></span><Bar v={v} of={of} label={`${s.name} goal`} /></li>; })}</ul></section>}
          <Thoughts />
        </div>
      </div>
    </Page>
  );
}
function BreakSound() {
  const am = useAmbient(), [on, setOn] = useState(breakSounds()), mix = am.mixes.break;
  return <section><label className="flex items-center justify-between gap-4"><span><span className="font-medium">Something calmer in the breaks</span><span className="block text-soft text-[0.9375rem]">Fades across when a block ends, and back again for the next round</span></span><Switch label="Something calmer in the breaks" on={on} onChange={(v) => { setOn(v); setBreakSounds(v); }} /></label>{on && <div className="flex flex-wrap gap-2 mt-3" role="group" aria-label="Break sounds">{BREAK_MIXES.map((m) => <button type="button" key={m.name} className="chip" aria-pressed={sameMix(m.mix, mix)} onClick={() => setMix('break', m.mix)}>{m.name}</button>)}</div>}</section>;
}
function Pomodoro({ r, onChange }: { r: Rounds; onChange: (r: Rounds) => void }) {
  const n = (k: 'focus' | 'short' | 'long' | 'rounds', name: string, min: number, max: number) => <label className="text-soft text-[0.9375rem]">{name}<NumField className="field mt-1 text-ink num" value={r[k]} min={min} max={max} onChange={(v) => v && onChange({ ...r, [k]: Math.round(v) })} /></label>;
  const at = new Date(Date.now() + totalMins(r) * 60_000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Pomodoro type">{POMODOROS.map((p) => <button type="button" key={p.name} className="chip" aria-pressed={(Object.keys(p.r) as (keyof typeof p.r)[]).every((k) => p.r[k] === r[k])} onClick={() => onChange({ ...p.r, auto: r.auto })}>{p.name}</button>)}</div>
      <p className="mt-3">{r.rounds} rounds of {r.focus} minutes, with {r.short}-minute breaks and {r.long} at the end. <span className="text-soft">{hm(totalMins(r) * 60)} in all, so done by {at}.</span></p>
      <details><summary className="min-h-11 flex items-center text-link">Change the numbers</summary><div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pb-2">{n('focus', 'Focus (min)', 1, 180)}{n('short', 'Break (min)', 1, 60)}{n('long', 'Last break', 1, 90)}{n('rounds', 'Rounds', 1, 12)}</div></details>
      <label className="flex items-center justify-between gap-4 border-y border-line py-3 mt-1"><span><span className="font-medium">Move on by itself</span><span className="block text-soft text-[0.9375rem]">Breaks and rounds start without a tap</span></span><Switch label="Move on by itself" on={r.auto} onChange={(auto) => onChange({ ...r, auto })} /></label>
    </div>
  );
}
function Thoughts() {
  const l = useStore().list('thought').sort((a, b) => b.updatedAt - a.updatedAt);
  if (!l.length) return null;
  return <section><h2 className="h-sec">Parked thoughts</h2><p className="text-soft">Things that popped up while you were studying.</p><ul className="rows mt-1">{l.slice(0, 20).map((t) => <li key={t.id} className="flex items-center gap-2"><span className="flex-1 py-2.5 break-words min-w-0">{t.text}</span><button type="button" className="icon-btn" aria-label={`Clear ${t.text}`} onClick={() => { remove(t.id); toast('Cleared', () => restore(t.id)); }}><Trash2 size={19} /></button></li>)}</ul></section>;
}
function Park() {
  const [t, setT] = useState('');
  return <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; parkThought(t); setT(''); toast('Parked. Back to it'); }}><label className="flex-1 min-w-0"><span className="sr-only">Park a thought</span><input className="field" value={t} maxLength={200} onChange={(e) => setT(e.target.value)} placeholder="Park a thought for later" /></label><button className="btn">Park it</button></form>;
}
/** Each round is a plate: solid when it's done, outlined while it's still to do. */
function RoundPlates({ r }: { r: StudyRun }) {
  const n = r.rounds!.rounds, done = r.phase === 'focus' ? r.round - 1 : r.round;
  return <div className="flex justify-center items-center gap-1.5" role="img" aria-label={`Round ${r.round} of ${n}`}>{Array.from({ length: n }, (_, i) => <span key={i} className="h-8 rounded-[4px]" style={{ width: Math.max(8, 16 - n / 2), background: i < done ? colourOf({ ...r, phase: 'focus' }) : 'transparent', border: i < done ? '0' : `2px ${i === r.round - 1 && r.phase === 'focus' ? 'solid #E9EDEF' : 'dashed #8A959C'}` }} />)}</div>;
}
/** What to do with a break. One's suggested; any of them will do. */
function BreakIdeas({ r, go }: { r: StudyRun; go: (r: string) => void }) {
  const idea = restFor({ round: r.round, mins: r.mins, brk: r.brk, strays: r.strays - (r.strayed ?? 0) }), [pick, setPick] = useState<Rest>(idea.id);
  const n = (r.round + fromKey(dayKey()).getDate()) % MOVES.length;
  const choose = (x: Rest) => { setPick(x); if (x === 'breathe') go('/breathe/sigh'); if (x === 'stretch') go('/flow/desk'); };
  return <div className="grid gap-3"><p className="text-center text-soft">{idea.why}</p><div className="grid grid-cols-2 gap-2" role="group" aria-label="What to do with this break">{RESTS.map((x) => <button key={x.id} className="btn !px-2" style={x.id === pick ? { borderColor: '#f2b807', borderWidth: 2 } : undefined} aria-pressed={x.id === pick} onClick={() => choose(x.id)}>{x.name}</button>)}</div><p className="text-center text-[1.125rem] max-w-[34ch] mx-auto" aria-live="polite">{pick === 'move' ? MOVES[n] : pick === 'rest' ? 'Look out of a window. That’s the whole job.' : 'The timer carries on while you’re there.'}</p></div>;
}
export function Running({ go }: { go: (r: string) => void }) {
  const r = useStudy()!, am = useAmbient(), stray = useSyncExternalStore(onStudy, getStray), popped = usePopped();
  const live = !!r.since, now = useNow(500, live);
  const left = remaining(r, now), done = elapsed(r, now), open = r.phase === 'focus' && !r.total;
  const sound = Object.keys(am.mixes.study).length > 0, on = am.on && am.slot === 'study';
  useEffect(() => { if (stray) document.getElementById('stray')?.focus(); }, [stray]);
  if (r.phase === 'focus' || r.phase === 'break') {
    const br = r.phase === 'break', frac = open ? 1 - ((done / 3600) % 1) : r.total ? left / r.total : 0;
    return (
      <div className="floor min-h-full"><div className="max-w-xl mx-auto px-4 py-6 grid gap-5">
        {stray && !br && <div id="stray" tabIndex={-1} role="alert" className="border-2 border-yellow rounded-lg p-4 outline-none"><h2 className="h-sec">{stray.label} isn’t on your list</h2><p className="text-soft mt-1 mb-3">Worth it? If it’s just a thought, park it below and it’ll be here afterwards.{stray.kind === 'site' && ' When you go back to your browser, you’ll have a few seconds to close that tab.'}</p><div className="grid grid-cols-2 gap-2"><button className="btn btn-go" onClick={clearStray}>Back to it</button><button className="btn" onClick={() => { letIn(stray, 2); clearStray(); toast(`${stray.label} is open for 2 minutes`); }}>2 minutes</button></div></div>}
        <div className="text-center"><p className="text-soft">{r.rounds ? (br ? (r.round >= r.rounds.rounds ? 'Long break' : `Break after round ${r.round}`) : `Round ${r.round} of ${r.rounds.rounds}`) : br ? 'Break' : r.level === 'deep' ? 'Deep focus' : r.round > 1 ? `Block ${r.round}` : 'Studying'}</p><h1 className="h-page mt-0.5 break-words">{br ? 'Step away from the screen' : r.task || 'One thing at a time'}</h1></div>
        {r.rounds && <RoundPlates r={r} />}
        <PlateTimer left={frac} colour={colourOf(r)} big={open ? clock(done) : clock(Math.ceil(left))} small={live ? (open ? 'so far' : 'left') : 'paused'} label={open ? `${Math.floor(done / 60)} minutes so far` : `${Math.ceil(left / 60)} minutes left`} />
        {br ? <BreakIdeas key={r.round} r={r} go={go} /> : <Park />}
        <div className="grid grid-cols-2 gap-2"><button className="btn" onClick={() => (live ? pause() : resume())}>{live ? 'Pause' : 'Carry on'}</button>{br ? <button className="btn" onClick={() => (r.rounds && r.round >= r.rounds.rounds ? quit() : again())}>{r.rounds && r.round >= r.rounds.rounds ? 'Finish here' : 'Skip the break'}</button> : <button className="btn" onClick={endBlock}>I’m done</button>}{!open && live && <button className="btn" onClick={() => more(5)}>5 more minutes</button>}{popped.can && live && <button className="btn" onClick={() => void popOut()}><PictureInPicture2 size={18} aria-hidden="true" />{popped.on ? 'Bring it back' : 'Float the timer'}</button>}</div>
        {!br && sound && <div className="flex items-center gap-3 border-t border-line pt-3"><button className="btn btn-sm shrink-0" onClick={() => (on ? stop() : play('study'))}>{on ? 'Sound off' : 'Sound on'}</button><div className="flex-1"><Volume /></div></div>}
        {r.level === 'deep' && !br && <p className="text-soft text-center text-[0.9375rem]">{isAndroid ? (r.away ? 'Only calls, the clock and Settings will open.' : 'Calls, the clock, Settings and your approved apps will open.') : isDesktop ? 'Only your approved programs and websites will stay open.' : 'Only your approved websites will open in this browser.'} Tap “I’m done” any time to end it.</p>}
        {!br && !isOn() && !open && <p className="text-soft text-center text-[0.9375rem]">Reminders are off, so you’ll only hear the end bell while the app is open.</p>}
      </div></div>
    );
  }
  const secs = r.ran / 1000, over = r.phase === 'over', whole = r.phase === 'complete', more_ = r.rounds && r.round < r.rounds.rounds;
  return (
    <div className="floor min-h-full"><div className="max-w-xl mx-auto px-4 py-8 grid gap-6">
      <div><h1 className="h-page">{whole ? 'The whole set, done' : over ? (secs >= 60 ? `${hm(secs)} done` : 'Stopped early') : 'Ready to go again?'}</h1><p className="text-soft mt-1">{whole ? `${hm(r.done)} of studying over ${r.rounds!.rounds} rounds.` : over ? (secs >= 60 ? (r.rounds ? `Round ${r.round} of ${r.rounds.rounds}.` : r.round > 1 ? `That’s block ${r.round} in this sitting.` : 'Starting was the hard part.') : 'Under a minute, so it isn’t logged. Try again whenever you like.') : 'Your break’s over.'}{r.strays > 0 && secs >= 60 ? ` You drifted ${r.strays === 1 ? 'once' : `${r.strays} times`} and came back.` : ''}</p></div>
      {(over || whole) && r.rec && r.task && <Finished task={r.task} />}
      {(over || whole) && r.rec && r.sound && <HelpedBy key={r.rec} rec={r.rec} sound={r.sound} />}
      {(over || whole) && r.rec && (r.subject || r.topic) && <RecallNow key={`r${r.rec}`} r={r} />}
      <div className="grid gap-2">{over && secs >= 60 ? <><button className="btn btn-go" onClick={takeBreak}>Take a {r.brk}-minute break</button>{(!r.rounds || more_) && <button className="btn" onClick={again}>{r.rounds ? `Straight into round ${r.round + 1}` : 'Straight into another'}</button>}</> : whole ? null : <button className="btn btn-go" onClick={again}>{r.rounds && more_ && !over ? `Start round ${r.round + 1}` : r.mins ? `Start another ${r.mins} minutes` : 'Start another block'}</button>}
        <button className={`btn ${whole ? 'btn-go' : ''}`} onClick={quit}>Finish for now</button>{whole && <button className="btn" onClick={again}>Go round again</button>}{(whole || over) && secs >= 60 && <button className="btn btn-quiet" onClick={() => go('/breathe/cooldown')}>Breathe for three minutes</button>}</div>
      <BagWaiting />
      <Thoughts />
    </div></div>
  );
}
function Finished({ task }: { task: string }) {
  return <section><p className="mb-2 font-medium break-words">Did you finish “{task}”?</p><Choice label="Did you finish it?" value={undefined} onChange={(v: number) => { if (v) { markFinished(); toast('Ticked off'); } else toast('It’ll be there for the next one'); }} options={[{ id: 1, name: 'Yes, done' }, { id: 0, name: 'Not yet' }]} /></section>;
}
function HelpedBy({ rec, sound }: { rec: string; sound: string }) {
  const v = useStore().get('study', rec)?.helped;
  return <section><p className="mb-2 font-medium">Did {sound.charAt(0).toLowerCase() + sound.slice(1)} help you concentrate?</p><Choice label="Did the sound help?" value={v} onChange={(x) => rateSound(x)} options={[{ id: 1 as const, name: 'It helped' }, { id: 0 as const, name: 'Not sure' }, { id: -1 as const, name: 'It didn’t' }]} /></section>;
}
/** Straight after a block is the best time to find out what went in. */
function RecallNow({ r }: { r: StudyRun }) {
  const st = useStore(), t = r.topic ? st.get('topic', r.topic) : undefined, [text, setText] = useState(''), [open, setOpen] = useState(false), [said, setSaid] = useState<string | null>(null);
  if (said) return <p role="status">{said}</p>;
  const save = (how?: How) => {
    if (text.trim()) put(uid(), 'recall', { day: dayKey(), at: Date.now(), text: text.trim(), ...(r.subject ? { subject: r.subject } : {}), ...(r.topic ? { topic: r.topic } : {}) });
    const due = how !== undefined && r.topic ? reviewTopic(r.topic, how) : undefined; setOpen(false); setSaid(due ? `Saved. ${state().get('topic', r.topic!)?.name} comes back ${niceDay(due).replace(/^T/, 't')}.` : 'Saved.');
  };
  return <section><button className="btn w-full" onClick={() => setOpen(true)}>Write down what you remember</button>
    {open && <Sheet title="Without looking" onClose={() => setOpen(false)}><p className="mb-3">Two minutes. Get down everything you can remember from that block, then check it against your notes.</p><label><span className="sr-only">What you remember</span><textarea className="field !min-h-36 py-2" autoFocus maxLength={6000} value={text} onChange={(e) => setText(e.target.value)} placeholder="In any order, in your own words" /></label>
      {t ? <><p className="font-medium mt-4 mb-2">How well do you know “{t.name}” now?</p><div className="grid grid-cols-3 gap-2">{HOWS.map((h) => <button key={h.id} className="btn !px-1" onClick={() => save(h.id)}>{h.name}</button>)}</div></> : <button className="btn btn-go w-full mt-4" disabled={!text.trim()} onClick={() => save()}>Save</button>}</Sheet>}</section>;
}
