import { Check, Pencil } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { clock, dayKey, daysBetween, niceDay } from '../core/dates';
import { allExercises, exercise, midName } from '../core/exercises';
import { bandLabel } from '../core/loads';
import { allPlans, isOwnPlan, plan, sessionName, type Plan } from '../core/plans';
import { working } from '../core/progress';
import { canDo, hidden, isAvoided, resolve } from '../core/swap';
import { MUSCLES, PLACES, type Exercise, type Muscle, type SetLog } from '../core/types';
import { startFree } from '../app/session';
import { blankPlan, keepAsDay, ownPlan } from '../app/plans';
import { remove, restore, setProfile, useStore } from '../app/store';
import { arrows, DayPicker, Page, Sheet, toast } from './bits';
import { CardioTab } from './Cardio';
import { GymSwitch, KitPicker, kitSummary } from './Kit';
import { Thumb } from './Move';
import { ExerciseList } from './Picker';
import { openPage } from './browse';
import { StretchTab } from './Stretch';
import { RecoveryTab } from './Recovery';

export const setText = (s: SetLog, bands: Parameters<typeof bandLabel>[1]) => s.secs !== undefined ? clock(s.secs) : s.kg !== undefined ? `${s.kg} kg × ${s.reps}` : s.band ? `${bandLabel(s.band, bands)} × ${s.reps}` : `${s.reps} reps`;

export function Train({ tab, sub, go }: { tab: string; sub?: string; go: (r: string) => void }) {
  const tabs = [['plan', 'Plan'], ['exercises', 'Exercises'], ['stretch', 'Stretch'], ['recovery', 'Recovery'], ['cardio', 'Cardio'], ['history', 'History'], ['swaps', 'Swaps']];
  const cur = tabs.some((t) => t[0] === tab) ? tab : 'plan';
  const bar = useRef<HTMLDivElement>(null);
  // Keeps the tab you're on in view, without moving the page.
  useEffect(() => { const b = bar.current, t = b?.querySelector<HTMLElement>('[aria-selected=true]'); if (b && t) b.scrollLeft = t.offsetLeft - b.offsetLeft - (b.clientWidth - t.clientWidth) / 2; }, [cur]);
  return (
    <Page title="Train">
      <div ref={bar} role="tablist" aria-label="Training" className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1 mb-5" onKeyDown={arrows}>
        {tabs.map(([id, name]) => <button key={id} role="tab" aria-selected={id === cur} aria-pressed={id === cur} tabIndex={id === cur ? 0 : -1} className="chip whitespace-nowrap" onClick={() => go(`/train/${id}`)}>{name}</button>)}
      </div>
      {cur === 'plan' ? <PlanTab go={go} /> : cur === 'swaps' ? <Swaps /> : cur === 'exercises' ? <Library /> : cur === 'recovery' ? <RecoveryTab go={go} /> : cur === 'stretch' ? <StretchTab tab={sub} go={go} /> : cur === 'cardio' ? <CardioTab /> : <History go={go} />}
    </Page>
  );
}
function PlanTab({ go }: { go: (r: string) => void }) {
  const { profile } = useStore();
  const [choosing, setChoosing] = useState(false); const [kit, setKit] = useState(false);
  const p = plan(profile.plan);
  return (
    <div className="grid gap-7">
      <section>
        <div className="flex items-start justify-between gap-3"><div><h2 className="wide text-[1.5rem]">{p.name}</h2><p className="text-soft mt-1 max-w-[60ch]">{p.about}</p></div></div>
        <div className="flex flex-wrap gap-2 mt-3"><button className="btn btn-sm" onClick={() => go(`/plan/${ownPlan(p.id).id}`)}><Pencil size={17} aria-hidden="true" />{isOwnPlan(p.id) ? 'Edit plan' : 'Edit your own copy'}</button><button className="btn btn-sm" onClick={() => setChoosing(true)}>Change plan</button><button className="btn btn-sm" onClick={() => go('/build')}>Build a one-off workout</button></div>
        <button className="w-full max-w-md text-left flex items-center justify-between gap-3 border-y border-line py-2.5 mt-5" onClick={() => setKit(true)}><span><span className="block font-semibold">{profile.gymName || 'My gym'}</span><span className="text-soft">{kitSummary(profile.gym.missing.length)}</span></span><span className="text-link font-medium">Change kit</span></button>
        <p className="font-medium mt-5 mb-2">Training days</p>
        <div className="max-w-md"><DayPicker label="Training days" days={profile.trainDays} onChange={(d) => (d.length ? setProfile({ trainDays: d }) : toast('Keep at least one training day'))} /></div>
        <p className="text-soft mt-2">Your weekly target is {profile.trainDays.length}. Any session on any day counts towards it.</p>
      </section>
      <div className="grid pc:grid-cols-2 gap-x-10 gap-y-7">
        {p.list.map((d) => (
          <section key={d.id}>
            <div className="flex items-center justify-between"><h3 className="h-sec">{d.name}</h3><button className="btn btn-quiet btn-sm -mr-3" onClick={() => go(`/?day=${d.id}`)}>Do this one</button></div>
            <ul className="rows border-y border-line mt-1">{d.slots.map((s) => { const r = resolve(s.ex, 'gym', profile, dayKey()); return (
              <li key={s.ex}><button className="w-full text-left py-2 flex items-center gap-3" onClick={() => openPage('ex', (r ?? exercise(s.ex)).id, d.slots.map((x) => (resolve(x.ex, 'gym', profile, dayKey()) ?? exercise(x.ex)).id), d.name)}><Thumb e={r ?? exercise(s.ex)} size={44} /><span className="flex-1 min-w-0"><span className="font-medium">{r?.name ?? exercise(s.ex).name}</span>{r && r.id !== s.ex && <span className="block text-soft text-[0.9375rem]">Instead of {midName(exercise(s.ex).name)}</span>}</span><span className="text-soft shrink-0">{s.sets} × {s.lo}–{s.hi}</span></button></li>); })}</ul>
          </section>))}
      </div>
      {choosing && <Sheet title="Choose a plan" onClose={() => setChoosing(false)}><PlanList value={profile.plan} onPick={(x) => { setProfile({ plan: x.id, trainDays: x.days }); setChoosing(false); toast(`Now on ${x.name}`); }} /><button className="btn w-full mt-4" onClick={() => go(`/plan/${blankPlan().id}`)}>Make a plan from scratch</button></Sheet>}
      {kit && <Sheet title="What’s in your gym?" onClose={() => setKit(false)}><div className="grid gap-6"><KitPicker /><GymSwitch /></div></Sheet>}
    </div>
  );
}
export function PlanList({ value, onPick }: { value: string; onPick: (p: Plan) => void }) {
  useStore();
  return <div className="rows" role="radiogroup" aria-label="Plan">{allPlans().map((x) => <button key={x.id} role="radio" aria-checked={x.id === value} className="w-full text-left py-3 flex gap-3" onClick={() => onPick(x)}><span className="flex-1"><span className="h-sec block">{x.name}</span><span className="block font-medium">{isOwnPlan(x.id) ? `Yours, ${x.list.length} day${x.list.length === 1 ? '' : 's'}` : x.best}</span><span className="block text-soft mt-0.5">{x.about}</span></span>{x.id === value && <Check className="shrink-0 mt-1" aria-hidden="true" />}</button>)}</div>;
}

/** The table from the spec: every muscle, and what to do at the gym, with bands, or from the sofa. */
function Swaps() {
  const { profile } = useStore();
  const today = dayKey();
  const pickFor = (m: Muscle, f: (e: Exercise) => boolean) => allExercises().filter((e) => e.primary.includes(m) && !isAvoided(e.id, profile, today) && !hidden(e.id, profile) && f(e)).sort((a, b) => Number(b.primary[0] === m) - Number(a.primary[0] === m)).slice(0, 3);
  const cell = (l: Exercise[]) => l.length ? l.map((e) => <button key={e.id} className="block text-left min-h-11 py-1.5 underline decoration-line underline-offset-4" onClick={() => openPage('ex', e.id, l.map((x) => x.id))}>{e.name}</button>) : <span className="text-soft block py-2">Nothing with your kit</span>;
  return (
    <div>
      <p className="mb-4 max-w-[65ch]">Every muscle, three ways. Lazy moves need one loop at most, and nothing to fix it to.</p>
      <div className="hidden pc:grid grid-cols-[9rem_1fr_1fr_1fr] gap-4 font-semibold border-b border-line pb-2"><span>Muscle</span><span>My gym</span><span>Bands, with an anchor</span><span>Lazy</span></div>
      <div className="rows">{MUSCLES.map((m) => (
        <section key={m.id} className="py-3 grid pc:grid-cols-[9rem_1fr_1fr_1fr] gap-x-4 gap-y-1">
          <h2 className="h-sec pc:pt-2">{m.name}</h2>
          {([['My gym', pickFor(m.id, (e) => e.kind !== 'band' && !e.lazy && canDo(e, 'gym', profile))], ['Bands, with an anchor', pickFor(m.id, (e) => !!e.anchor)], ['Lazy', pickFor(m.id, (e) => !!e.lazy && e.kind === 'band').concat(pickFor(m.id, (e) => !!e.lazy && e.kind !== 'band').slice(0, 1))]] as [string, Exercise[]][]).map(([t, l]) => <div key={t} className="grid grid-cols-[7rem_1fr] pc:block gap-2"><span className="pc:hidden text-soft text-[0.9375rem] pt-2.5">{t}</span><div>{cell(l)}</div></div>)}
        </section>))}</div>
      <p className="text-soft mt-4 max-w-[65ch]">Lats are the one real gap: without something to hang a band from, nothing fully replaces a pulldown. A door anchor fixes that.</p>
    </div>
  );
}
function Library() {
  return <div className="max-w-3xl"><p className="text-soft mb-3">Every one has its own page: how to do it, what goes wrong, and easier and harder versions.</p><ExerciseList keep onPick={(id, ids) => openPage('ex', id, ids)} /></div>;
}
function History({ go }: { go: (r: string) => void }) {
  const { sessions, profile, active } = useStore();
  const [n, setN] = useState(15);
  const done = sessions.filter((s) => s.status === 'done');
  if (!done.length) return <div><p className="mb-4">Your workouts will be listed here, with every set.</p><div className="flex flex-wrap gap-2"><button className="btn btn-go" onClick={() => go('/')}>Start your first one</button><button className="btn" onClick={() => go('/edit/new')}>Add a past workout</button></div></div>;
  return (
    <div className="max-w-2xl"><button className="btn btn-sm mb-3" onClick={() => go('/edit/new')}>Add a past workout</button><div className="rows border-y border-line">{done.slice(0, n).map((s) => (
      <details key={s.id}><summary className="min-h-16 py-2.5 flex items-center justify-between gap-3"><span><span className="block font-semibold">{sessionName(s)}</span><span className="text-soft text-[0.9375rem]">{niceDay(s.day)}, {PLACES.find((p) => p.id === s.place)?.name.toLowerCase()}</span></span><span className="text-soft">{Math.max(1, Math.round(((s.end ?? s.start) - s.start) / 60_000))} min</span></summary>
        <ul className="pb-3 grid gap-2">{s.slots.map((l, i) => <li key={i}><button className="font-medium underline decoration-line underline-offset-4 text-left" onClick={() => openPage('ex', l.exercise, s.slots.map((x) => x.exercise))}>{exercise(l.exercise).name}</button><span className="block text-soft">{working(l).map((x) => setText(x, profile.bands)).join(', ')}</span></li>)}</ul>
        {s.note && <p className="pb-3">{s.note}</p>}
        <div className="flex flex-wrap gap-2 mb-4"><button className="btn btn-sm" onClick={() => go(`/edit/${s.id}`)}><Pencil size={17} aria-hidden="true" />Edit</button><button className="btn btn-sm" disabled={!!active} onClick={() => { startFree(s.place, sessionName(s), s.slots.map((l) => ({ ex: l.exercise, sets: l.sets.length, lo: l.lo, hi: l.hi, rest: l.rest }))); go('/session'); }}>Do it again</button><button className="btn btn-sm" onClick={() => toast(`Saved as a day in ${keepAsDay(sessionName(s), s.slots)}`)}>Save to a plan</button>
        <button className="btn btn-sm btn-bad" onClick={() => { remove(s.id); toast('Workout deleted', () => restore(s.id)); }}>Delete</button></div></details>))}</div>
      {done.length > n && <button className="btn mt-4" onClick={() => setN(n + 20)}>Show older</button>}
      <p className="text-soft mt-3">{done.length} workouts since {niceDay(done[done.length - 1].day)}{daysBetween(done[done.length - 1].day, dayKey()) > 60 ? '. That’s a habit' : ''}.</p></div>
  );
}
