import { Check, Search } from 'lucide-react';
import { useState } from 'react';
import { clock, dayKey, daysBetween, niceDay } from '../core/dates';
import { EXERCISES, exercise } from '../core/exercises';
import { bandLabel } from '../core/loads';
import { PLANS, plan, planDayName } from '../core/plans';
import { historyOf, working } from '../core/progress';
import { alternatives, canDo, isAvoided, resolve } from '../core/swap';
import { MUSCLES, muscleName, PLACES, type Exercise, type Muscle, type SetLog } from '../core/types';
import { remove, restore, setProfile, useStore } from '../app/store';
import { arrows, DayPicker, Page, Sheet, toast } from './bits';
import { ExerciseChart } from './charts';
import { HowTo } from './Session';

export const setText = (s: SetLog, bands: Parameters<typeof bandLabel>[1]) => s.secs !== undefined ? clock(s.secs) : s.kg !== undefined ? `${s.kg} kg × ${s.reps}` : s.band ? `${bandLabel(s.band, bands)} × ${s.reps}` : `${s.reps} reps`;

export function Train({ tab, go }: { tab: string; go: (r: string) => void }) {
  const tabs = [['plan', 'Plan'], ['swaps', 'Swaps'], ['exercises', 'Exercises'], ['history', 'History']];
  const cur = tabs.some((t) => t[0] === tab) ? tab : 'plan';
  return (
    <Page title="Train">
      <div role="tablist" aria-label="Training" className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1 mb-5" onKeyDown={arrows}>
        {tabs.map(([id, name]) => <button key={id} role="tab" aria-selected={id === cur} aria-pressed={id === cur} tabIndex={id === cur ? 0 : -1} className="chip whitespace-nowrap" onClick={() => go(`/train/${id}`)}>{name}</button>)}
      </div>
      {cur === 'plan' ? <PlanTab go={go} /> : cur === 'swaps' ? <Swaps /> : cur === 'exercises' ? <Library /> : <History go={go} />}
    </Page>
  );
}
function PlanTab({ go }: { go: (r: string) => void }) {
  const { profile } = useStore();
  const [choosing, setChoosing] = useState(false);
  const p = plan(profile.plan);
  return (
    <div className="grid gap-7">
      <section>
        <div className="flex items-start justify-between gap-3"><div><h2 className="wide text-[1.5rem]">{p.name}</h2><p className="text-soft mt-1 max-w-[60ch]">{p.about}</p></div><button className="btn btn-sm shrink-0" onClick={() => setChoosing(true)}>Change plan</button></div>
        <p className="font-medium mt-5 mb-2">Training days</p>
        <div className="max-w-md"><DayPicker label="Training days" days={profile.trainDays} onChange={(d) => (d.length ? setProfile({ trainDays: d }) : toast('Keep at least one training day'))} /></div>
        <p className="text-soft mt-2">Your weekly target is {profile.trainDays.length}. Any session on any day counts towards it.</p>
      </section>
      <div className="grid pc:grid-cols-2 gap-x-10 gap-y-7">
        {p.list.map((d) => (
          <section key={d.id}>
            <div className="flex items-center justify-between"><h3 className="h-sec">{d.name}</h3><button className="btn btn-quiet btn-sm -mr-3" onClick={() => go(`/?day=${d.id}`)}>Do this one</button></div>
            <ul className="rows border-y border-line mt-1">{d.slots.map((s) => { const r = resolve(s.ex, 'gym', profile, dayKey()); return (
              <li key={s.ex} className="py-2.5 flex justify-between gap-3"><span><span className="font-medium">{r?.name ?? exercise(s.ex).name}</span>{r && r.id !== s.ex && <span className="block text-soft text-[0.9375rem]">Instead of {exercise(s.ex).name.toLowerCase()}</span>}</span><span className="text-soft shrink-0">{s.sets} × {s.lo}–{s.hi}</span></li>); })}</ul>
          </section>))}
      </div>
      {choosing && <Sheet title="Choose a plan" onClose={() => setChoosing(false)}><PlanList value={profile.plan} onPick={(x) => { setProfile({ plan: x.id, trainDays: x.days }); setChoosing(false); toast(`Now on ${x.name}`); }} /></Sheet>}
    </div>
  );
}
export function PlanList({ value, onPick }: { value: string; onPick: (p: (typeof PLANS)[number]) => void }) {
  return <div className="rows" role="radiogroup" aria-label="Plan">{PLANS.map((x) => <button key={x.id} role="radio" aria-checked={x.id === value} className="w-full text-left py-3 flex gap-3" onClick={() => onPick(x)}><span className="flex-1"><span className="h-sec block">{x.name}</span><span className="block font-medium">{x.best}</span><span className="block text-soft mt-0.5">{x.about}</span></span>{x.id === value && <Check className="shrink-0 mt-1" aria-hidden="true" />}</button>)}</div>;
}

/** The table from the spec: every muscle, and what to do at the gym, with bands, or from the sofa. */
function Swaps() {
  const { profile } = useStore();
  const [show, setShow] = useState<string | null>(null);
  const today = dayKey();
  const pickFor = (m: Muscle, f: (e: Exercise) => boolean) => EXERCISES.filter((e) => e.primary.includes(m) && !isAvoided(e.id, profile, today) && f(e)).sort((a, b) => Number(b.primary[0] === m) - Number(a.primary[0] === m)).slice(0, 3);
  const cell = (l: Exercise[]) => l.length ? l.map((e) => <button key={e.id} className="block text-left min-h-11 py-1.5 underline decoration-line underline-offset-4" onClick={() => setShow(e.id)}>{e.name}</button>) : <span className="text-soft block py-2">Nothing with your kit</span>;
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
      {show && <ExerciseSheet id={show} onClose={() => setShow(null)} />}
    </div>
  );
}
function Library() {
  const { profile } = useStore();
  const [q, setQ] = useState(''); const [m, setM] = useState<Muscle | ''>(''); const [show, setShow] = useState<string | null>(null);
  const [mine, setMine] = useState(true);
  const list = EXERCISES.filter((e) => (!m || e.primary.includes(m)) && (!q || e.name.toLowerCase().includes(q.trim().toLowerCase())) && (!mine || PLACES.some((p) => canDo(e, p.id, profile)))).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div>
      <div className="grid pc:grid-cols-[1fr_14rem_auto] gap-2 mb-3">
        <label className="relative"><span className="sr-only">Search exercises</span><Search className="absolute left-3 top-3 text-soft" aria-hidden="true" /><input className="field !pl-11" type="search" placeholder="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select className="field" aria-label="Muscle" value={m} onChange={(e) => setM(e.target.value as Muscle | '')}><option value="">Every muscle</option>{MUSCLES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <button className="chip justify-self-start self-center" aria-pressed={mine} onClick={() => setMine(!mine)}>Only what I can do</button>
      </div>
      <p className="text-soft mb-1">{list.length} exercises</p>
      <div className="rows pc:columns-2 gap-10">{list.map((e) => <button key={e.id} className="w-full min-h-14 py-2 text-left flex justify-between items-center gap-3 break-inside-avoid" onClick={() => setShow(e.id)}><span className="font-medium">{e.name}</span><span className="text-soft text-[0.9375rem] text-right">{e.primary.map(muscleName).join(', ')}</span></button>)}</div>
      {!list.length && <p className="py-4">Nothing matches. Try another muscle, or turn off “Only what I can do”.</p>}
      {show && <ExerciseSheet id={show} onClose={() => setShow(null)} />}
    </div>
  );
}
export function ExerciseSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const { profile, sessions } = useStore();
  const [cur, setCur] = useState(id);
  const e = exercise(cur), h = historyOf(cur, sessions), today = dayKey();
  const avoided = isAvoided(cur, profile, today);
  const lazy = alternatives(cur, 'lazy', profile, today).slice(0, 2), bands = alternatives(cur, 'bands', { ...profile, hasAnchor: true }, today).filter((x) => x.kind === 'band' && !lazy.includes(x)).slice(0, 2), gym = alternatives(cur, 'gym', profile, today).filter((x) => x.kind !== 'band').slice(0, 2);
  return (
    <Sheet key={cur} title={e.name} onClose={onClose}>
      <p className="text-soft">Works your {e.primary.map((m) => muscleName(m).toLowerCase()).join(' and ')}{e.secondary.length ? `, with help from ${e.secondary.map((m) => muscleName(m).toLowerCase()).join(', ')}` : ''}.</p>
      {avoided && <p className="mt-3">Left out until {niceDay(profile.avoid[cur])} because it hurt. <button className="underline text-link min-h-11" onClick={() => { const { [cur]: _x, ...rest } = profile.avoid; setProfile({ avoid: rest }); }}>Bring it back</button></p>}
      {e.note && <p className="mt-3">{e.note}</p>}
      <HowTo e={e} open />
      {h.length > 0 && <><ExerciseChart id={cur} /><h3 className="h-sec mt-5 mb-1">Last times</h3><ul className="rows">{h.slice(0, 5).map((x, i) => <li key={i} className="py-2"><span className="font-medium">{niceDay(x.day)}</span><span className="block text-soft">{working(x.log).map((s) => setText(s, profile.bands)).join(', ')}</span></li>)}</ul></>}
      <h3 className="h-sec mt-5 mb-1">Stand-ins</h3>
      <div className="rows">{([['My gym', gym], ['Bands', bands], ['Lazy', lazy]] as const).map(([t, l]) => <div key={t} className="grid grid-cols-[6rem_1fr] py-1"><span className="text-soft pt-2.5">{t}</span><div>{l.length ? l.map((x) => <button key={x.id} className="block min-h-11 text-left underline decoration-line underline-offset-4" onClick={() => setCur(x.id)}>{x.name}</button>) : <span className="block py-2.5">None</span>}</div></div>)}</div>
    </Sheet>
  );
}
function History({ go }: { go: (r: string) => void }) {
  const { sessions, profile } = useStore();
  const [n, setN] = useState(15);
  const done = sessions.filter((s) => s.status === 'done');
  if (!done.length) return <div><p className="mb-4">Your workouts will be listed here, with every set.</p><button className="btn btn-go" onClick={() => go('/')}>Start your first one</button></div>;
  return (
    <div className="max-w-2xl"><div className="rows border-y border-line">{done.slice(0, n).map((s) => (
      <details key={s.id}><summary className="min-h-16 py-2.5 flex items-center justify-between gap-3"><span><span className="block font-semibold">{planDayName(s.plan, s.planDay)}</span><span className="text-soft text-[0.9375rem]">{niceDay(s.day)}, {PLACES.find((p) => p.id === s.place)?.name.toLowerCase()}</span></span><span className="text-soft">{Math.max(1, Math.round(((s.end ?? s.start) - s.start) / 60_000))} min</span></summary>
        <ul className="pb-3 grid gap-2">{s.slots.map((l, i) => <li key={i}><span className="font-medium">{exercise(l.exercise).name}</span><span className="block text-soft">{working(l).map((x) => setText(x, profile.bands)).join(', ')}</span></li>)}</ul>
        <button className="btn btn-sm btn-bad mb-4" onClick={() => { remove(s.id); toast('Workout deleted', () => restore(s.id)); }}>Delete this workout</button></details>))}</div>
      {done.length > n && <button className="btn mt-4" onClick={() => setN(n + 20)}>Show older</button>}
      <p className="text-soft mt-3">{done.length} workouts since {niceDay(done[done.length - 1].day)}{daysBetween(done[done.length - 1].day, dayKey()) > 60 ? '. That’s a habit' : ''}.</p></div>
  );
}
