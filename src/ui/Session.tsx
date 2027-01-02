import { counts, worksText } from '../core/amount';
import { noPicture } from '../core/moves';
import { ArrowDown, ArrowUp, Check, ChevronDown, Minus, Play, Plus, RefreshCw, Shuffle, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { about, sessionBurn, weightOn } from '../core/burn';
import { clock } from '../core/dates';
import { exercise, midName } from '../core/exercises';
import { bandKey, bandLabel, bandLadder, barFor, gymFor, nextLoad, platesFor, prevLoad, rung, warmups, isPack } from '../core/loads';
import { sessionName } from '../core/plans';
import { versus, volume } from '../core/overload';
import { working } from '../core/progress';
import { prs, sessionsIn, streak, weeklyTarget } from '../core/stats';
import { gentler } from '../core/swap';
import { minutesOf } from '../core/stretch';
import { coaching } from '../core/technique';
import { dayKey, weekStart } from '../core/dates';
import { easier, howText } from '../core/ladder';
import { placeOf, type BandLoad, type Exercise, type SetLog, type SlotLog } from '../core/types';
import { addExercise, addRest, addSet, adviceFor, canShuffle, changeSet, dropSlot, finishSession, getRest, moveSlot, nameSession, onRest, removeSet, setMood, noteSession, noteSlot, setRange, shuffleLeft, skipHurt, skipSlot, stopRest, swapSlot, tickSet, type Why } from '../app/session';
import { keepAwake, tick, wakeSound } from '../app/sound';
import { routineFor } from '../app/stretch';
import { remove, restore, useStore } from '../app/store';
import { Loops, PlateStack, WeekBar } from './art';
import { Choice, Sheet, Stepper, toast } from './bits';
import { Stage, Technique } from './Move';
import { ExerciseForm, PickSheet } from './Picker';
import { WorkoutMuscles } from './Muscles';
import { SlotFields } from './Plans';
import { AltRow, Alternatives } from './Alternatives';
import { BagWaiting } from './Rewards';
import { setText } from './Train';

export function useNow(ms: number, on = true) {
  const [, f] = useState(0);
  useEffect(() => { if (!on) return; const t = setInterval(() => f((x) => x + 1), ms); return () => clearInterval(t); }, [ms, on]);
  return Date.now();
}
export function RestBar({ away }: { away?: boolean }) {
  const r = useSyncExternalStore(onRest, getRest);
  const now = useNow(250, !!r);
  if (!r) return null;
  const left = Math.max(0, r.ends - now) / 1000;
  return (
    <div className="floor border-t-2 border-line" role="timer" aria-label="Rest timer">
      <div className="h-1.5 bg-yellow origin-left" style={{ transform: `scaleX(${Math.min(1, left / r.total)})` }} />
      <div className="flex items-center gap-3 px-4 py-2">
        {away ? <a href="#/session" className="flex-1 min-w-0 no-underline text-chalk"><span className="wide text-[1.625rem] block">{clock(Math.ceil(left))}</span><span className="block text-link font-semibold text-[0.875rem] leading-tight">Back to workout</span></a>
          : <span className="flex-1 min-w-0"><span className="wide text-[1.625rem] block">{clock(Math.ceil(left))}</span><span className="block text-soft text-[0.875rem] leading-tight">{r.next}</span></span>}
        <button className="btn btn-sm" onClick={() => addRest(30)}>+30 s</button>
        <button className="btn btn-sm" onClick={stopRest}>Skip</button>
      </div>
    </div>
  );
}

export function SessionScreen({ go }: { go: (r: string) => void }) {
  const st = useStore();
  const s = st.active;
  const [open, setOpen] = useState<number | null>(null);
  const [asking, setAsking] = useState(false); const [adding, setAdding] = useState(false);
  const now = useNow(15_000);
  useEffect(() => { keepAwake(true); return () => keepAwake(false); }, []);
  if (!s) return <div className="p-6"><p className="mb-4">No workout’s running.</p><button className="btn btn-go" onClick={() => go('/')}>Back to today</button></div>;
  const left = (l: SlotLog) => !l.skipped && l.sets.some((x) => !x.done);
  const cur = open !== null && open < s.slots.length ? open : s.slots.findIndex(left);
  const done = s.slots.reduce((a, l) => a + working(l).length, 0), all = s.slots.reduce((a, l) => a + (l.skipped ? working(l).length : l.sets.length), 0);
  const end = () => { const id = finishSession(); if (id) go(`/done/${id}`); };
  const bin = () => { remove(s.id); stopRest(); go('/'); toast('Workout deleted', () => restore(s.id)); };
  return (
    <div className="floor min-h-full">
      <div className="max-w-2xl mx-auto px-4 py-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="h-page">{sessionName(s)}</h1>
            <p className="text-soft mt-1">{placeOf(s.place).name}, {Math.max(0, Math.round((now - s.start) / 60_000))} min in. {done} of {all} sets done.</p>
          </div>
          <button className="btn btn-sm" onClick={() => (done === all && done ? end() : setAsking(true))}>Finish</button>
        </div>
        {s.moodBefore === undefined && !done && (
          <div className="mt-4"><p className="text-soft mb-2">How do you feel? Optional; you’ll see the difference afterwards.</p><Mood value={undefined} onChange={(v) => setMood('moodBefore', v)} /></div>
        )}
        <ol className="rows mt-4 border-t border-b border-line">
          {s.slots.map((l, i) => <li key={`${i}${l.exercise}`}><Slot l={l} i={i} open={i === cur} onOpen={() => setOpen(i === cur ? -1 : i)} onNext={() => setOpen(null)} onMoved={setOpen} last={i === s.slots.length - 1} /></li>)}
        </ol>
        {!s.slots.length && <div className="border-y border-line py-5"><p className="mb-3">Nothing in here yet. Add your first exercise.</p><label className="block">Call it something<input className="field mt-1" value={s.name ?? ''} maxLength={40} onChange={(e) => nameSession(e.target.value)} /></label></div>}
        <button className={`btn w-full mt-4 ${s.slots.length ? '' : 'btn-go'}`} onClick={() => setAdding(true)}><Plus size={19} aria-hidden="true" />Add an exercise</button>
        {canShuffle(s) && <button className="btn w-full mt-2" onClick={() => { const r = shuffleLeft(); if (r.changed) toast(`${many(r.changed, 'exercise')} changed. Same muscles, same sets`, r.undo); else toast('Nothing else here works those muscles'); }}><Shuffle size={18} aria-hidden="true" />{done ? 'Change the ones I haven’t started' : 'Give me different exercises'}</button>}
        {done === all && done > 0 && <button className="btn btn-go w-full mt-3" onClick={end}>Finish workout</button>}
      </div>
      {adding && <PickSheet title="Add an exercise" place={s.place} exclude={s.slots.map((l) => l.exercise)} onClose={() => setAdding(false)} onPick={(id) => { const first = !s.slots.some(left); addExercise(id); setAdding(false); if (first) setOpen(s.slots.length); toast(`${exercise(id).name} added`); }} />}
      {asking && (
        <Sheet title={done ? 'Finish here?' : 'Nothing logged yet'} onClose={() => setAsking(false)}>
          <p className="mb-4">{done ? `You’ve done ${done} of ${all} sets. Stopping early still counts towards your week.` : 'Delete this workout, or carry on and tick off a set.'}</p>
          <div className="grid gap-2">
            {done > 0 && <button className="btn btn-go" onClick={end}>Finish and save</button>}
            <button className="btn" onClick={() => setAsking(false)}>Keep going</button>
            <button className="btn btn-bad" onClick={bin}>Delete this workout</button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

const range = (l: { lo: number; hi: number }, e: Exercise) => `${l.lo}–${l.hi} ${counts(e).unit}${e.sides ? ' each side' : ''}`;

function Slot({ l, i, open, onOpen, onNext, onMoved, last }: { l: SlotLog; i: number; open: boolean; onOpen: () => void; onNext: () => void; onMoved: (i: number) => void; last: boolean }) {
  const { profile, active } = useStore();
  const e = exercise(l.exercise);
  const [swap, setSwap] = useState(false); const [fix, setFix] = useState(false); const [noting, setNoting] = useState(false); const [more, setMore] = useState(false);
  const a = adviceFor(l.exercise, l.lo, l.hi, active ?? undefined);
  const n = working(l).length, complete = n === l.sets.length;
  const kg = l.sets.find((x) => !x.done)?.kg ?? l.sets[0]?.kg;
  const plates = e.kind === 'barbell' && kg ? platesFor(kg, barFor(e, profile.gym), profile.gym.plates) : null;
  const warm = e.kind === 'barbell' && kg && !n ? warmups(kg, e, profile.gym) : [];
  const lastDone = [...l.sets.keys()].filter((k) => l.sets[k].done).pop();
  return (
    <section>
      <button className="w-full min-h-16 py-3 flex items-center gap-3 text-left" aria-expanded={open} onClick={onOpen}>
        <span className="flex-1 min-w-0">
          <span className={`block h-sec ${l.skipped ? 'line-through text-soft' : ''}`}>{e.name}</span>
          <span className="block text-soft text-[0.9375rem]">{l.skipped ? 'Skipped' : `${l.sets.length} × ${range(l, e)}`}</span>
        </span>
        {complete ? <Check className="text-good" aria-label="Done" /> : <span className="num text-soft">{n}/{l.sets.length}</span>}
        <ChevronDown className={open ? 'rotate-180' : ''} aria-hidden="true" />
      </button>
      {open && (
        <div className="pb-5">
          {l.skipped ? <button className="btn btn-sm" onClick={() => skipSlot(i, false)}>Put it back</button> : <>
            <p className="mb-3">{a.why}{a.tryInstead && <button className="btn btn-quiet btn-sm" onClick={() => swapSlot(i, a.tryInstead!, 'fancy')}>Switch now</button>}</p>
            {e.kind === 'barbell' && (
              <div className="flex items-center gap-3 mb-3 text-[0.9375rem]">
                {plates && <PlateStack plates={plates} />}
                <div>{kg ? plates ? <p>{plates.length ? <>Each side: <b>{plates.join(' + ')} kg</b></> : 'Just the bar'}</p> : <p className="text-bad">Your gym’s plates can’t make {kg} kg.</p> : <p>Start with the empty bar ({barFor(e, profile.gym)} kg) and add weight until it feels right.</p>}
                  {warm.length > 0 && <p className="text-soft">Warm up: {warm.map((w) => `${w.kg} × ${w.reps}`).join(', ')}</p>}</div>
              </div>
            )}
            {l.how && <p className="mb-3 rounded-md bg-surface px-3 py-2.5"><b>Make it count.</b> {howText(l.how, easier(l.exercise) && midName(exercise(easier(l.exercise)!).name) + 's')}</p>}
            {e.note && <p className="mb-3 text-soft">{e.note}</p>}
            <div className="grid gap-2">
              <div className="setrow text-soft text-sm" aria-hidden="true"><span /><span className="text-center">{e.kind === 'band' ? 'Band' : e.kind === 'bodyweight' || e.kind === 'time' ? '' : e.kind === 'dumbbell' && !isPack(e) ? 'kg each' : 'kg'}</span><span className="text-center">{counts(e).head}</span><span className="text-center">Done</span></div>
              {l.sets.map((x, k) => (
                <div key={k}>
                  <SetRow e={e} s={x} i={i} n={k} />
                  {k === lastDone && <Rir s={x} onChange={(rir) => { changeSet(i, k, { rir }); }} />}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              <button className="btn btn-sm" onClick={() => setSwap(true)}><RefreshCw size={18} aria-hidden="true" />Swap</button>
              <button className="btn btn-sm" onClick={() => addSet(i)}>Add set</button>
              {l.sets.length > 1 && !l.sets[l.sets.length - 1].done && <button className="btn btn-sm" onClick={() => removeSet(i)}>Drop a set</button>}
              {!n && <button className="btn btn-sm" onClick={() => { skipSlot(i, true); onNext(); }}>Skip</button>}
              <button className="btn btn-sm" onClick={() => setMore(true)}><SlidersHorizontal size={17} aria-hidden="true" />Change</button>
            </div>
            {e.own && <p className="mt-4"><span className="text-soft">Works</span> {worksText(e)}{e.also ? `, and ${e.also}` : ''}. <button className="underline text-link min-h-11" onClick={() => setFix(true)}>Change</button></p>}
            <Coach e={e} />
            {l.note !== undefined || noting ? <label className="block mt-3">Note for today<input className="field mt-1" autoFocus={noting && !l.note} maxLength={300} onFocus={() => setNoting(true)} value={l.note ?? ''} placeholder="Grip slipped on the last set" onChange={(x) => noteSlot(i, x.target.value)} /></label> : <button className="btn btn-quiet btn-sm -ml-3 mt-2" onClick={() => setNoting(true)}>Add a note</button>}
            {fix && <ExerciseForm id={e.id} onClose={() => setFix(false)} onSaved={() => setFix(false)} />}
          </>}
        </div>
      )}
      {more && <Sheet title="Change this exercise" onClose={() => setMore(false)}>
        <p className="text-soft mb-3">Just for this workout. Your plan stays as it is.</p>
        <SlotFields s={{ lo: l.lo, hi: l.hi, rest: l.rest }} unit={counts(e).unit} sets={false} onChange={(x) => setRange(i, x)} />
        <div className="grid grid-cols-2 gap-2 mt-5"><button className="btn" disabled={!i} onClick={() => { moveSlot(i, -1); onMoved(i - 1); setMore(false); }}><ArrowUp size={18} aria-hidden="true" />Do it sooner</button><button className="btn" disabled={last} onClick={() => { moveSlot(i, 1); onMoved(i + 1); setMore(false); }}><ArrowDown size={18} aria-hidden="true" />Do it later</button></div>
        <button className="btn btn-bad w-full mt-2" onClick={() => { const undo = dropSlot(i); setMore(false); onNext(); toast(`${e.name} taken out`, undo); }}>Take it out</button>
      </Sheet>}
      {swap && <SwapSheet i={i} l={l} onClose={() => setSwap(false)} onSkip={onNext} />}
    </section>
  );
}
/** The moving picture with the one thing to watch. The rest opens in a sheet, out of the way of your sets. */
function Coach({ e }: { e: Exercise }) {
  const [open, setOpen] = useState(false), c = coaching(e), { profile } = useStore(), note = profile.prefs[e.id]?.note;
  return (
    <div className="mt-5">
      {noPicture(e) ? e.cues.length > 0 && <ul className="list-disc pl-6">{e.cues.map((x) => <li key={x}>{x}</li>)}</ul> : <button className="w-full text-left flex items-center gap-3 rounded-md bg-surface p-2" onClick={() => setOpen(true)}>
        <span className="w-36 shrink-0"><Stage e={e} at={c.watch} on={!open} label={`${e.name}: ${c.see}`} /></span>
        <span className="min-w-0"><span className="block font-semibold leading-snug">{c.see}</span>{c.feel && <span className="block text-soft text-[0.9375rem] leading-snug mt-1">Feel it: {c.feel.where}</span>}<span className="block text-link font-medium mt-1">Technique and mistakes</span></span>
      </button>}
      {note && <p className="mt-2 text-soft">Your note: {note}</p>}
      {open && <Sheet title={e.name} onClose={() => setOpen(false)}><Technique e={e} /></Sheet>}
    </div>
  );
}
function Rir({ s, onChange }: { s: SetLog; onChange: (n: number) => void }) {
  return (
    <div className="mt-2 mb-1">
      <p className="text-soft text-[0.9375rem] mb-1.5">How many more could you have done?</p>
      <Choice label="Reps left" value={s.rir} onChange={onChange} options={[{ id: 0, name: 'None' }, { id: 1, name: '1' }, { id: 2, name: '2' }, { id: 3, name: '3 or more' }]} />
    </div>
  );
}
function SetRow({ e, s, i, n }: { e: Exercise; s: SetLog; i: number; n: number }) {
  const { profile } = useStore();
  const [pick, setPick] = useState(false);
  const [timing, setTiming] = useState<number | null>(null);
  const t = e.kind === 'time', gym = gymFor(e, profile);
  const u = counts(e), val = s[u.key];
  const setVal = (v: number | undefined) => changeSet(i, n, { [u.key]: v });
  const jump = u.step;
  const weights = e.kind === 'barbell' || e.kind === 'dumbbell' || e.kind === 'machine';
  const now = useNow(200, timing !== null);
  const held = timing === null ? 0 : Math.floor((now - timing) / 1000);
  const goal = s.secs ?? 30;
  useEffect(() => { if (timing !== null && held >= goal) { setTiming(null); tick(); tickSet(i, n); } }, [held, goal, timing, i, n]);
  const done = () => {
    if (!s.done && weights && s.kg === undefined) { toast('Add the weight first'); return; }
    if (!s.done && !val) { toast(t ? `Add the ${u.unit} first` : 'Add your reps first'); return; }
    tickSet(i, n);
  };
  return (
    <div className="setrow">
      <span className="num text-soft text-center">{n + 1}</span>
      {weights ? <Stepper label={`Weight for set ${n + 1}`} value={s.kg} onChange={(kg) => changeSet(i, n, { kg })} down={() => changeSet(i, n, { kg: s.kg === undefined ? undefined : prevLoad(s.kg, e, gym) })} up={() => changeSet(i, n, { kg: s.kg === undefined ? (e.kind === 'barbell' ? barFor(e, profile.gym) : e.kind === 'dumbbell' ? gym.dbMin : gym.machineStep) : nextLoad(s.kg, e, gym) })} />
        : e.kind === 'band' ? <button className="flex items-center gap-1 rounded-lg border-[1.5px] border-[var(--control)] bg-sunk min-h-14 px-1 text-left text-[0.875rem] leading-tight font-semibold" onClick={() => setPick(true)} aria-label={`Band for set ${n + 1}: ${bandLabel(s.band, profile.bands)}`}><Loops load={s.band} bands={profile.bands} size={38} /><span className="min-w-0">{bandLabel(s.band, profile.bands)}</span></button>
          : e.far ? <span className="text-soft text-center text-[0.9375rem]">Distance</span>
          : t ? <button className="btn !px-2 !min-h-14" disabled={s.done} onClick={() => { wakeSound(); if (timing === null) setTiming(Date.now()); else { changeSet(i, n, { secs: Math.max(1, held) }); setTiming(null); tickSet(i, n); } }}>{timing === null ? <><Play size={18} aria-hidden="true" />Start</> : `Stop, ${held} s`}</button>
            : <span className="text-soft text-center text-[0.9375rem]">Bodyweight</span>}
      <Stepper label={`${u.head} for set ${n + 1}`} value={val} onChange={setVal} down={() => setVal(Math.max(t ? 5 : 1, (val ?? 0) - jump))} up={() => setVal((val ?? 0) + jump)} />
      <button className="tick" aria-pressed={s.done} aria-label={`Set ${n + 1} done`} onClick={done}><Check aria-hidden="true" /></button>
      {e.loaded && <div className="col-start-2 col-span-2 grid grid-cols-2 gap-2 items-center"><span className="text-soft text-[0.9375rem] text-right">Weight in kg</span><Stepper label={`Weight for set ${n + 1}`} value={s.kg} onChange={(kg) => changeSet(i, n, { kg })} down={() => changeSet(i, n, { kg: s.kg && s.kg > 2.5 ? s.kg - 2.5 : undefined })} up={() => changeSet(i, n, { kg: (s.kg ?? 0) + 2.5 })} /></div>}
      {e.plusBand && <button className="col-start-2 col-span-2 flex items-center gap-2 min-h-11 text-left font-medium" onClick={() => setPick(true)} aria-label={`Band for set ${n + 1}: ${bandLabel(s.band, profile.bands)}`}><Loops load={s.band} bands={profile.bands} size={30} />plus {bandLabel(s.band, profile.bands)}<span className="text-link">Change</span></button>}
      {pick && <BandSheet value={s.band} onClose={() => setPick(false)} onPick={(band) => { changeSet(i, n, { band }); setPick(false); }} />}
    </div>
  );
}
function BandSheet({ value, onPick, onClose }: { value?: BandLoad; onPick: (b: BandLoad) => void; onClose: () => void }) {
  const { profile } = useStore();
  const ladder = bandLadder(profile.bands), cur = rung(value, profile.bands);
  return (
    <Sheet title="Which band?" onClose={onClose}>
      <p className="text-soft mb-3">Easiest at the top. “Slow lower” means three seconds on the way back.</p>
      <div className="rows">{ladder.map((b, k) => (
        <button key={bandKey(b)} className="w-full flex items-center gap-3 min-h-14 text-left" onClick={() => onPick(b)}><Loops load={b} bands={profile.bands} size={42} /><span className="flex-1 font-medium">{bandLabel(b, profile.bands)}</span>{k === cur && <Check aria-label="Selected" />}</button>
      ))}</div>
    </Sheet>
  );
}
const WHYS: { id: Why; name: string; after: string }[] = [
  { id: 'fancy', name: 'Fancy a change', after: 'Just for today.' }, { id: 'dislike', name: 'Don’t like it', after: 'You won’t be given it again, and your plan uses what you pick from now on. You can undo that in Settings.' }, { id: 'taken', name: 'It’s busy', after: 'Just for today.' }, { id: 'missing', name: 'Not here', after: 'We’ll remember, and take it off your gym’s kit.' },
  { id: 'hurts', name: 'It hurts', after: 'Stop here with this one. You won’t be given it again for two weeks. If the pain is sharp, or still there after a few days, see a GP or physio.' },
];
function SwapSheet({ i, l, onClose, onSkip }: { i: number; l: SlotLog; onClose: () => void; onSkip: () => void }) {
  const { profile, active } = useStore();
  const [why, setWhy] = useState<Why>('fancy');
  if (!active) return null;
  const used = active.slots.map((x) => x.exercise);
  const hurts = why === 'hurts', name = midName(exercise(l.exercise).name);
  const here = hurts ? gentler(l.exercise, active.place, profile, dayKey(), used) : [];
  const pick = (id: string) => { const off = swapSlot(i, id, why); onClose(); toast(off ? `Swapped, and ${off.toLowerCase()} is off your gym’s list` : why === 'dislike' ? `Swapped to ${midName(exercise(id).name)}. You won’t get ${name} again` : `Swapped to ${midName(exercise(id).name)}`); };
  return (
    <Sheet title={`Swap ${name}`} onClose={onClose}>
      <p className="mb-2 font-medium">Why?</p>
      <div className="flex flex-wrap gap-2 mb-2" role="group" aria-label="Reason">{WHYS.map((w) => <button key={w.id} className="chip" aria-pressed={why === w.id} onClick={() => setWhy(w.id)}>{w.name}</button>)}</div>
      <p className={hurts ? 'mb-3' : 'text-soft mb-3'}>{WHYS.find((w) => w.id === why)!.after}</p>
      {hurts && <><button className="btn btn-go w-full" onClick={() => { const undo = skipHurt(i); onClose(); onSkip(); toast(`Skipped, and ${name} is out for two weeks`, undo); }}>Skip it and move on</button>
        {here.length > 0 && <p className="font-medium mt-5">Or, only if it’s completely comfortable</p>}{here.length > 0 && <p className="text-soft">These lean on it less. Start much lighter than usual, and stop if you feel it again.</p>}</>}
      {hurts ? <><div className="rows">{here.map((e) => <AltRow key={e.id} e={e} onPick={() => pick(e.id)} />)}</div>
        {!here.length && <p className="text-soft mt-4">There’s nothing here that works the same muscle gently enough to suggest.</p>}</> : <Alternatives key={why} busy={why === 'taken' || why === 'missing'} id={l.exercise} place={active.place} used={used} onPick={pick} />}
    </Sheet>
  );
}

const many = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const FACES = ['Rough', 'Low', 'OK', 'Good', 'Great'];
export function Mood({ value, onChange }: { value: number | undefined; onChange: (v: number) => void }) {
  return <Choice label="How you feel" value={value} onChange={onChange} options={FACES.map((name, i) => ({ id: i + 1, name: <span className="text-[0.9375rem]">{name}</span> }))} />;
}
export function DoneScreen({ id, go }: { id: string; go: (r: string) => void }) {
  const st = useStore();
  const s = st.sessions.find((x) => x.id === id);
  if (!s) return <div className="p-6"><p className="mb-4">That workout isn’t here any more.</p><button className="btn" onClick={() => go('/')}>Back to today</button></div>;
  const best = prs(s, st.sessions.filter((x) => x.status === 'done'));
  const wk = sessionsIn(weekStart(s.day), st.training).length, target = weeklyTarget(st.profile), k = streak(st.training, target, dayKey());
  const vs = versus(s, st.sessions.filter((x) => x.status === 'done'), st.profile), kg = Math.round(volume(s.slots.flatMap(working)));
  const used = st.profile.needsOff ? null : sessionBurn(s, weightOn(st.list('body'))(s.day));
  const after = routineFor('after', new URLSearchParams({ s: id }));
  const up = s.moodBefore && s.moodAfter ? s.moodAfter - s.moodBefore : null;
  return (
    <div className="floor min-h-full"><div className="max-w-2xl mx-auto px-4 py-6 grid gap-6">
      <div><h1 className="h-page">{wk > target ? 'That’s one extra' : wk === target ? 'That’s your week done' : 'That’s one more on the bar'}</h1>
        <p className="text-soft mt-1">{many(Math.max(1, Math.round(((s.end ?? s.start) - s.start) / 60_000)), 'minute')}, {many(s.slots.reduce((a, l) => a + working(l).length, 0), 'set')}{used && used >= 20 ? `, about ${about(used)} kcal` : ''}. {wk} of {target} this week{k.weeks > 1 ? `, and ${k.weeks} good weeks in a row` : ''}.</p></div>
      <WeekBar done={wk} target={target} look={st.profile} />
      <BagWaiting />
      {vs.some((v) => v.dir !== 'first') && <section><div className="flex items-baseline justify-between gap-3"><h2 className="h-sec">Against last time</h2>{kg > 0 && <span className="text-soft">{kg.toLocaleString('en-GB')} kg lifted</span>}</div>
        <ul className="rows border-y border-line mt-2">{vs.map((v) => { const I = v.dir === 'up' ? ArrowUp : v.dir === 'down' ? ArrowDown : Minus; return <li key={v.id} className="py-2.5 flex items-center gap-3"><span className={`grid place-items-center size-8 rounded-full shrink-0 ${v.dir === 'up' ? 'bg-[#1e8a4c] text-white' : 'border-2 border-[var(--control)]'}`}><I size={17} strokeWidth={2.8} aria-label={v.dir === 'up' ? 'Better' : v.dir === 'down' ? 'Less' : v.dir === 'same' ? 'The same' : 'First time'} /></span><span className="min-w-0"><span className="block font-medium">{exercise(v.id).name}</span><span className="block text-soft text-[0.9375rem]">{setText(v.now, st.profile.bands)}{v.was ? (v.dir === 'same' ? ', same as last time' : `, was ${setText(v.was, st.profile.bands)}`) : ', first time'}</span></span></li>; })}</ul>
        {s.light ? <p className="text-soft mt-2">It’s a lighter week, so lower is the idea.</p> : vs.some((v) => v.dir === 'down') && <p className="text-soft mt-2">One lower day means nothing. Two in a row is worth a look, and Progress will tell you.</p>}<button className="btn btn-quiet btn-sm -ml-3 mt-1" onClick={() => go('/progress/lifting')}>See the bigger picture</button></section>}
      {best.length > 0 && <section><h2 className="h-sec mb-2">New bests</h2><ul className="rows border-y border-line">{best.map((b) => <li key={b.exercise} className="py-3"><b>{exercise(b.exercise).name}</b><span className="block text-soft">{b.text}</span></li>)}</ul></section>}
      <section><h2 className="h-sec mb-2">What you trained</h2><WorkoutMuscles s={s} />{s.slots.some((l) => exercise(l.exercise).own && working(l).length) && <p className="mt-2">Something of your own look wrong? <button className="underline text-link min-h-11" onClick={() => go(`/edit/${id}`)}>Change what it worked</button></p>}</section>
      <label className="block"><span className="h-sec">Notes</span><textarea className="field mt-2 !min-h-20 py-2" maxLength={2000} value={s.note ?? ''} placeholder="How it went, what to change next time" onChange={(e) => noteSession(id, e.target.value)} /></label>
      <section><h2 className="h-sec mb-2">How do you feel now?</h2><Mood value={s.moodAfter} onChange={(v) => setMood('moodAfter', v, id)} />
        {up !== null && <p className="mt-2">{up > 0 ? `Better than when you started. Remember that next time you can’t be bothered.` : up === 0 ? 'About the same as when you started.' : 'Some days take more than they give. Eat, sleep and go easy tomorrow.'}</p>}</section>
      <div className="grid gap-2">{after && <button className="btn btn-go" onClick={() => go(`/flow/after?s=${id}`)}>Stretch what you trained, {minutesOf(after.items)} min</button>}<button className={`btn ${after ? '' : 'btn-go'}`} onClick={() => go('/breathe/cooldown')}>Breathe for 3 minutes</button><button className="btn" onClick={() => go('/')}>Done</button></div>
    </div></div>
  );
}
