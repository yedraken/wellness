import { ArrowDown, ArrowLeft, ArrowUp, ChevronLeft, ChevronRight, Pause, Pencil, Play, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { addDays, clock, dayKey, daysBetween, niceDay } from '../core/dates';
import { beatAt, PUSH, totalOf } from '../core/loosen';
import { lengthOf } from '../core/types';
import { AREAS, areaName, areaTime, asPicture, findStretch, minutesOf, mirrored, routineSecs, ROUTINES, SORTS, stepsOf, stretch, STRETCHES, TESTS, WEEKLY, yours, type Area, type FlexTest, type Item, type Routine, type Sort, type Stretch, type StretchLog } from '../core/stretch';
import { ambient, play, stop, useAmbient } from '../app/ambient';
import { bell, buzz, keepAwake, tick, wakeSound } from '../app/sound';
import { activeGoal, addToRoutine, copyRoutine, logStretch, ownRoutines, routineFor, saveRoutine, setTight, thisWeek } from '../app/stretch';
import { isOn } from '../app/notifier';
import { put, remove, restore, setNotify, setProfile, uid, useStore } from '../app/store';
import { hush, speak } from '../app/voice';
import { Choice, NumField, Page, Sheet, Switch, toast } from './bits';
import { AREA_BACK, AREA_FRONT, BodySide } from './BodyMap';
import { openPage, step } from './browse';
import { LineChart } from './charts';
import { AfterRating, GoalCard, GoalDone, Goals, LenChoice, Muscles, WhatHelps } from './Loosen';
import { Pager, usePager } from './Exercise';
import { Mistakes, Section, Stage, Thumb, videoLink } from './Move';
import { useNow } from './Session';
import { SoundPicker } from './Sounds';

const pics = new Map<string, ReturnType<typeof asPicture>>();
export const pic = (id: string) => { let p = pics.get(id); if (!p) pics.set(id, (p = asPicture(stretch(id)))); return p; };
export const mins = (s: number) => (s < 100 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`);

/** Tap the bits that feel tight, on the body or by name. */
export function TightPicker({ value, onChange }: { value: Area[]; onChange: (a: Area[]) => void }) {
  const flip = (a: Area) => onChange(value.includes(a) ? value.filter((x) => x !== a) : [...value, a]);
  return (
    <div>
      <div className="floor rounded-md p-3 flex gap-2 max-w-sm">{(['front', 'back'] as const).map((s) => <BodySide key={s} side={s} parts={s === 'front' ? AREA_FRONT : AREA_BACK} fill={(a) => (value.includes(a) ? '#f2b807' : null)} name={areaName} pick={(a) => value.includes(a)} onPick={flip} label={`${s === 'front' ? 'Front' : 'Back'} of the body`} className="max-h-72" />)}</div>
      <div className="flex flex-wrap gap-2 mt-3">{AREAS.map((a) => <button key={a.id} type="button" className="chip" aria-pressed={value.includes(a.id)} onClick={() => flip(a.id)}>{a.name}</button>)}</div>
    </div>
  );
}

const TABS = [{ id: 'you', name: 'For you' }, { id: 'muscles', name: 'Muscles' }, { id: 'goals', name: 'Goals' }, { id: 'routines', name: 'Routines' }, { id: 'all', name: 'All' }] as const;
type Tab = (typeof TABS)[number]['id'];
export function StretchTab({ tab, go }: { tab?: string; go: (r: string) => void }) {
  const cur = tab === 'checks' ? 'goals' : TABS.find((t) => t.id === tab)?.id ?? 'you';
  return (
    <div>
      <div className="max-w-xl mb-5"><Choice<Tab> label="Flexibility" value={cur} onChange={(t) => go(`/train/stretch/${t}`)} options={TABS.map((t) => ({ ...t }))} /></div>
      {cur === 'routines' ? <Routines go={go} /> : cur === 'all' ? <Library /> : cur === 'muscles' ? <Muscles go={go} /> : cur === 'goals' ? <Goals go={go} /> : <ForYou go={go} />}
    </div>
  );
}

function ForYou({ go }: { go: (r: string) => void }) {
  const st = useStore(), tight = st.profile.tight ?? [], wk = thisWeek(), today = dayKey();
  const [edit, setEdit] = useState(false), [pick, setPick] = useState<Area[]>(tight), [len, setLen] = useState(10);
  const re = st.notify.types.stretch, remind = (x: Partial<typeof re>) => setNotify({ ...st.notify, types: { ...st.notify.types, stretch: { ...re, ...x } } });
  const last = st.sessions.find((s) => s.status === 'done'), fresh = last && daysBetween(last.day, today) <= 1;
  const after = useMemo(() => (fresh ? routineFor('after', new URLSearchParams({ s: last.id })) : null), [fresh, last]);
  const logs = st.list('stretch').sort((a, b) => b.start - a.start), total = logs.filter((l) => l.day >= addDays(today, -6)).reduce((t, l) => t + l.secs, 0);
  const shown = tight.length ? tight : (Object.keys(wk) as Area[]).sort((a, b) => wk[b]! - wk[a]!).slice(0, 5);
  return (
    <div className="grid pc:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-10 gap-y-8 items-start">
      <section>
        <GoalCard go={go} small />
        <button className="w-full text-left panel mb-7 flex items-center gap-3" onClick={() => go('/train/stretch/muscles')}><span className="flex-1"><span className="h-sec block">One muscle bothering you?</span><span className="text-soft">Loosen it four ways, in 3 to 15 minutes.</span></span><ChevronRight aria-hidden="true" /></button>
        {!tight.length ? <>
          <h2 className="wide text-[1.5rem]">Where do you feel tight?</h2><p className="text-soft mt-1 mb-4">Tap as many as you like. The app builds a routine for them and keeps count of the time each one gets.</p>
          <TightPicker value={pick} onChange={setPick} /><button className="btn btn-go w-full max-w-sm mt-4" disabled={!pick.length} onClick={() => { setTight(pick); toast('Saved. Your routine’s ready'); }}>Build my routine</button>
        </> : <>
          <h2 className="wide text-[1.5rem]">Your tight spots</h2><p className="text-soft mt-1 mb-4">Each routine starts with whatever’s had the least time this week.</p>
          <Choice label="How long?" value={len} onChange={setLen} options={[5, 10, 15, 20].map((n) => ({ id: n, name: `${n} min` }))} />
          <Peek items={routineFor('mine', new URLSearchParams({ mins: String(len) }))!.items} />
          <button className="btn btn-go w-full mt-3" onClick={() => go(`/flow/mine?mins=${len}`)}>Stretch now</button>
          <button className="btn w-full mt-2" onClick={() => { setPick(tight); setEdit(true); }}>Change my tight spots</button>
          <div className="flex items-center gap-3 mt-4"><span className="flex-1">Remind me to stretch at</span><input type="time" className="field !w-32" aria-label="Time for the stretching reminder" value={re.time} onChange={(e) => e.target.value && remind({ time: e.target.value })} /><Switch label="Remind me to stretch" on={re.on} onChange={(on) => { remind({ on }); if (on && !isOn()) toast('Reminders are off on this device. Turn them on under Reminders'); }} /></div>
        </>}
        {after && <div className="panel mt-6"><h3 className="h-sec">After {last!.day === today ? 'today’s' : 'yesterday’s'} workout</h3><p className="mt-1 mb-3">{minutesOf(after.items)} minutes for what you trained: {after.items.map((x) => stretch(x.id).name.toLowerCase()).join(', ')}.</p><button className="btn btn-sm" onClick={() => go(`/flow/after?s=${last!.id}`)}>Have a look</button></div>}
      </section>
      <section>
        <h2 className="h-sec">The last seven days</h2>
        <p className="text-soft mb-3">{total ? `${mins(total)} of stretching.` : 'Nothing yet.'} Ten minutes a week for each spot is about as much as helps. Spread it out: little and often works best.</p>
        {shown.length > 0 && <ul className="grid gap-3">{shown.map((a) => { const s = wk[a] ?? 0; return <li key={a}><div className="flex justify-between gap-3"><span className="font-medium">{areaName(a)}</span><span><span className="num">{Math.round(s / 60)}</span><span className="text-soft"> of 10 min</span></span></div><div className="h-3 rounded-full bg-sunk mt-1 overflow-hidden" role="progressbar" aria-label={`${areaName(a)}, last seven days`} aria-valuenow={Math.round(s / 60)} aria-valuemin={0} aria-valuemax={10}><div className="h-full rounded-full bg-link" style={{ width: `${Math.min(100, (s / WEEKLY) * 100)}%` }} /></div></li>; })}</ul>}
        <WhatHelps />
        {logs.length > 0 && <><h3 className="h-sec mt-7 mb-1">Done lately</h3><ul className="rows border-y border-line">{logs.slice(0, 6).map((l) => <li key={l.id} className="py-1.5 flex items-center gap-2"><span className="flex-1 min-w-0"><span className="block font-medium">{l.name}</span><span className="text-soft text-[0.9375rem]">{niceDay(l.day)}, {mins(l.secs)}{l.feel === 3 ? ', felt looser' : l.feel === 1 ? ', felt tighter' : ''}</span></span><button className="icon-btn" aria-label={`Delete ${l.name}, ${niceDay(l.day)}`} onClick={() => { remove(l.id); toast('Deleted', () => restore(l.id)); }}><Trash2 size={18} /></button></li>)}</ul></>}
        <p className="text-soft text-[0.9375rem] mt-5">Go to a firm pull, never pain, and don’t bounce. Stop if you get sharp pain, tingling or numbness. Lifting through a full range makes you more flexible too, so your training already counts.</p>
      </section>
      {edit && <Sheet title="Where do you feel tight?" onClose={() => setEdit(false)}><TightPicker value={pick} onChange={setPick} /><button className="btn btn-go w-full mt-4" onClick={() => { setTight(pick); setEdit(false); toast('Saved'); }}>Save</button></Sheet>}
    </div>
  );
}
/** The first few pictures of a routine, in order. */
export function Peek({ items }: { items: Item[] }) {
  const ids = [...new Set(items.map((x) => x.id))];
  return <ul className="flex gap-1.5 mt-3 overflow-hidden" aria-label="What’s in it">{ids.slice(0, 5).map((id) => <li key={id} className="flex-1 min-w-0" title={stretch(id).name}><span className="sr-only">{stretch(id).name}</span><Thumb e={pic(id)} fill /></li>)}</ul>;
}

function Routines({ go }: { go: (r: string) => void }) {
  useStore();
  const mine = ownRoutines();
  const row = (r: Routine) => <li key={r.id}><button className="w-full text-left py-3 flex items-center gap-3" onClick={() => go(`/flow/${r.id}`)}><Thumb e={pic(r.items[Math.floor(r.items.length / 2)]?.id ?? 'child')} size={84} /><span className="flex-1 min-w-0"><span className="h-sec block">{r.name}</span><span className="block text-soft">{r.about}</span></span><span className="text-soft shrink-0 num">{r.items.length ? `${minutesOf(r.items)} min` : 'Empty'}</span></button></li>;
  return (
    <div className="max-w-3xl">
      {mine.length > 0 && <><h2 className="h-sec mb-1">Yours</h2><ul className="rows border-y border-line mb-7">{mine.map(row)}</ul></>}
      <ul className="rows border-y border-line">{ROUTINES.map(row)}</ul>
      <button className="btn mt-4" onClick={() => { const r: Routine = { id: uid(), name: 'My stretches', about: 'Yours. Change anything you like.', items: [], own: true }; saveRoutine(r); go(`/flow/${r.id}?edit=1`); }}><Plus size={18} aria-hidden="true" />Make your own</button>
    </div>
  );
}

const kept = { q: '', a: '' as Area | '', s: '' as Sort | '' };
export function StretchList({ onPick, keep }: { onPick: (id: string, all: string[]) => void; keep?: boolean }) {
  const [q, setQ] = useState(keep ? kept.q : ''), [a, setA] = useState<Area | ''>(keep ? kept.a : ''), [s, setS] = useState<Sort | ''>(keep ? kept.s : '');
  if (keep) Object.assign(kept, { q, a, s });
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const list = STRETCHES.filter((x) => (!a || x.areas.includes(a)) && (!s || x.sort === s) && words.every((w) => `${x.name} ${x.areas.map(areaName).join(' ')} ${SORTS.find((y) => y.id === x.sort)!.name}`.toLowerCase().includes(w)));
  return (
    <div>
      <div className="grid pc:grid-cols-[1fr_14rem] gap-2 mb-2"><label className="relative"><span className="sr-only">Search stretches</span><Search className="absolute left-3 top-3 text-soft" aria-hidden="true" /><input className="field !pl-11" type="search" placeholder="Search stretches" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <select className="field" aria-label="Where" value={a} onChange={(e) => setA(e.target.value as Area | '')}><option value="">Everywhere</option>{AREAS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
      <div className="flex flex-wrap items-center gap-2 mb-1">{SORTS.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={s === x.id} onClick={() => setS(s === x.id ? '' : x.id)}>{x.name}</button>)}<span className="text-soft">{list.length}</span></div>
      <div className="rows">{list.map((x) => <button key={x.id} type="button" className="w-full min-h-16 py-2 text-left flex items-center gap-3" onClick={() => onPick(x.id, list.map((y) => y.id))}><Thumb e={pic(x.id)} size={76} /><span className="flex-1 min-w-0"><span className="block font-semibold">{x.name}</span><span className="block text-soft text-[0.9375rem]">{x.areas.map(areaName).join(', ') || 'All of you'}</span></span></button>)}</div>
      {!list.length && <p className="py-4">Nothing matches. Try another part of the body.</p>}
    </div>
  );
}
function Library() { return <div className="max-w-3xl"><StretchList keep onPick={(id, ids) => openPage('pose', id, ids)} /></div>; }

// ───────────── One stretch
export function PosePage({ id, go }: { id: string; go: (r: string) => void }) {
  useStore();
  const s = findStretch(id), all = () => STRETCHES.map((x) => x.id), { to } = usePager('pose', id, all);
  const [on, setOn] = useState(true), [flip, setFlip] = useState(false), [adding, setAdding] = useState(false);
  const from = useRef<[number, number] | null>(null);
  if (!s) return <div className="p-6"><p className="mb-4">That stretch isn’t here.</p><button className="btn" onClick={() => go('/train/stretch/all')}>See all stretches</button></div>;
  const e = pic(id), more = STRETCHES.filter((x) => x.id !== id && x.areas[0] === s.areas[0] && x.sort !== 'roll').slice(0, 4), sort = SORTS.find((x) => x.id === s.sort)!;
  return (
    <article className="px-4 pc:px-8 py-3 pc:py-5 max-w-6xl">
      <Pager kind="pose" id={id} all={all} fallback="/train/stretch/all" backTo="All stretches" nameOf={(x) => stretch(x).name} />
      <h1 className="h-page">{s.name}</h1>
      <p className="text-soft mt-1 mb-4">{s.areas.length ? `For ${yours(s.areas)}.` : 'For all of you.'}{s.areas[0] && <> <button className="underline text-link min-h-11" onClick={() => go(`/loosen/${s.areas[0]}`)}>Loosen {yours(s.areas.slice(0, 1))}</button></>}</p>
      <div className="grid pc:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] gap-x-10 items-start">
        <div className="pc:sticky pc:top-5 min-w-0">
          <div className="floor rounded-md overflow-hidden border border-line" onTouchStart={(ev) => { from.current = [ev.touches[0].clientX, ev.touches[0].clientY]; }} onTouchEnd={(ev) => { const a = from.current, b = ev.changedTouches[0]; if (a && Math.abs(b.clientX - a[0]) > 60 && Math.abs(b.clientY - a[1]) < 50) to(b.clientX < a[0] ? 1 : -1); }}>
            <Stage e={e} on={on} flip={flip} label={`${s.name}. ${s.how.join('. ')}.`} />
            <div className="px-4 py-3"><p className="flex items-start gap-2"><span className="mt-1 size-3.5 rounded-sm bg-yellow shrink-0" aria-hidden="true" /><span><b>Feel it:</b> {s.feel}.</span></p>
              <div className="flex flex-wrap gap-2 mt-3"><button className="btn btn-sm" onClick={() => setOn(!on)}>{on ? <><Pause size={17} aria-hidden="true" />Pause</> : <><Play size={17} aria-hidden="true" />Play</>}</button>{s.sides && <button className="chip" aria-pressed={flip} onClick={() => setFlip(!flip)}>Other side</button>}</div></div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-3"><button className="btn btn-go" onClick={() => go(`/flow/one?p=${id}`)}>Do it now</button><button className="btn" onClick={() => setAdding(true)}><Plus size={18} aria-hidden="true" />Add to routine</button></div>
        </div>
        <div className="min-w-0 mt-6 pc:mt-0">
          <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1"><dt className="text-soft">{s.sort === 'stretch' || s.sort === 'yoga' ? 'Hold' : 'Do it for'}</dt><dd className="font-semibold">{s.secs} seconds{s.sides ? ' each side' : ''}, twice</dd><dt className="text-soft">Kind</dt><dd className="font-semibold">{sort.id === 'stretch' ? 'Hold and relax' : sort.id === 'yoga' ? 'Yoga' : sort.id === 'move' ? 'Keep moving' : sort.id === 'strong' ? 'Strength at full stretch' : s.kit?.includes('roller') ? 'Foam roller' : s.kit?.includes('ball') ? 'Ball' : 'With your hands'}</dd><dt className="text-soft">Kit</dt><dd className="font-semibold">{s.kit ?? 'Nothing'}</dd></dl>
          <Section title="How to do it"><ol className="grid gap-2 list-decimal pl-6 marker:font-bold">{s.how.map((x) => <li key={x} className="pl-1">{x}.</li>)}</ol></Section>
          {PUSH[id] && <Section title="Go further: push, then relax"><p>Hold the stretch for about 15 seconds. {PUSH[id]}, using about a quarter of your strength, for 6 seconds. Then let go, breathe out and sink a little further. Do that two or three times.</p></Section>}
          <Mistakes e={e} faults={s.slips.map((x) => ({ t: x.t, fix: `${x.fix}.`, not: x.not }))} />
          <Section title="Too much, or not enough?"><p><b>Easier:</b> {s.easier}</p><p className="mt-1.5"><b>Deeper:</b> {s.deeper}</p></Section>
          {more.length > 0 && <Section title={`More for ${yours(s.areas.slice(0, 1))}`}><ul className="rows border-y border-line">{more.map((x) => <li key={x.id}><button className="w-full text-left py-2 flex items-center gap-3" onClick={() => step('pose', x.id)}><Thumb e={pic(x.id)} size={64} /><span className="font-medium">{x.name}</span></button></li>)}</ul></Section>}
          {videoLink(`${s.name} stretch`)}
        </div>
      </div>
      {adding && <Sheet title="Add to which routine?" onClose={() => setAdding(false)}><div className="rows border-y border-line">{ownRoutines().map((r) => <button key={r.id} className="w-full text-left py-3" onClick={() => { addToRoutine(r.id, id); setAdding(false); toast(`Added to ${r.name}`); }}><span className="block font-semibold">{r.name}</span><span className="text-soft">{r.items.length ? `${minutesOf(r.items)} min` : 'Empty'}</span></button>)}<button className="w-full text-left py-3 font-semibold" onClick={() => { addToRoutine(null, id); setAdding(false); toast('Started a new routine with it'); }}>A new routine</button></div></Sheet>}
    </article>
  );
}

// ───────────── A routine: look, change, follow along
const SCALE = [{ id: 0.67, name: 'Shorter' }, { id: 1, name: 'Normal' }, { id: 1.5, name: 'Longer' }];
export function FlowPage({ id, query, go }: { id: string; query: URLSearchParams; go: (r: string) => void }) {
  const st = useStore(), am = useAmbient();
  const [turn, setTurn] = useState(Number(query.get('turn')) || 0), [scale, setScale] = useState(1), [edit, setEdit] = useState(query.get('edit') === '1'), [run, setRun] = useState(false), [len, setLen] = useState<1 | 2 | 3>(lengthOf(Number(query.get('len')) || st.profile.flexLen));
  // Built once: finishing it changes what's needed most, and the screen shouldn't shuffle under you.
  const built = useMemo(() => { const q = new URLSearchParams(query); if (turn) q.set('turn', String(turn)); q.set('len', String(len)); return routineFor(id, q); }, [id, query.toString(), turn, len, id === 'mine' || id === 'after' || id === 'one' || id === 'goal' ? null : st.list('routine')]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!built) return <div className="p-6"><p className="mb-4">{id === 'mine' ? 'Say where you’re tight first, and there’ll be a routine here.' : id === 'after' ? 'Finish a workout and there’ll be one here.' : id === 'goal' ? 'Pick a goal first.' : 'That routine isn’t here any more.'}</p><button className="btn btn-go" onClick={() => go(id === 'goal' ? '/train/stretch/goals' : '/train/stretch')}>{id === 'goal' ? 'See the goals' : 'Go to stretching'}</button></div>;
  const items = built.items.map((x) => ({ ...x, secs: Math.max(10, Math.round((x.secs * scale) / 5) * 5) }));
  if (run) return <Player name={built.name} items={items} go={go} onStop={() => setRun(false)} about={id === 'goal' ? { goal: st.profile.flexGoal?.id } : undefined} />;
  if (edit && built.own) return <Editor r={built} onDone={() => setEdit(false)} go={go} />;
  const music = Object.keys(am.mixes.calm).length > 0, kit = [...new Set(items.map((x) => stretch(x.id).kit).filter(Boolean))];
  return (
    <div className="px-4 pc:px-8 py-3 pc:py-5 max-w-6xl">
      <button className="btn btn-quiet btn-sm -ml-2 mb-1" onClick={() => (history.length > 1 ? history.back() : go('/train/stretch'))}><ArrowLeft size={19} aria-hidden="true" />Back</button>
      <h1 className="h-page">{built.name}</h1><p className="mt-1.5 max-w-[60ch]">{built.about}</p>
      <div className="grid pc:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] gap-x-10 gap-y-6 mt-5 items-start">
        <div className="pc:order-2 grid gap-4">
          <button className="btn btn-go" disabled={!items.length} onClick={() => { wakeSound(); if (music) play('calm', 4); setRun(true); }}>Start, {minutesOf(items)} minutes</button>
          {id === 'goal' ? <LenChoice value={len} onChange={setLen} mins={(l) => minutesOf(routineFor('goal', new URLSearchParams({ len: String(l) }))?.items ?? [])} /> : <Choice label="How long to hold" value={scale} onChange={setScale} options={SCALE} />}
          {items.some((x) => x.pr) && <p className="text-soft"><b className="text-ink">Push and relax</b> is in this one: a gentle push against the stretch, then you sink further. It tells you when.</p>}
          {kit.length > 0 && <p><b>You’ll need:</b> {kit.join(', ').toLowerCase()}.</p>}
          <label className="flex items-center justify-between gap-3">Read it out as you go<Switch label="Read it out as you go" on={!st.profile.noVoice} onChange={(v) => setProfile({ noVoice: v ? undefined : true })} /></label>
          <SoundPicker slot="calm" title="Background sound" />
        </div>
        <div className="min-w-0">
          <ol className="rows border-y border-line">{items.map((x, i) => { const s = stretch(x.id); return <li key={i}><button className="w-full text-left py-2 flex items-center gap-3" onClick={() => openPage('pose', x.id, [...new Set(items.map((y) => y.id))], built.name)}><Thumb e={pic(x.id)} size={76} /><span className="flex-1 min-w-0"><span className="block font-semibold">{s.name}</span><span className="block text-soft text-[0.9375rem]">{s.areas.map(areaName).join(', ') || 'All of you'}</span></span><span className="text-soft shrink-0 text-right">{x.secs} s{s.sides && <span className="block text-[0.9375rem]">each side</span>}{x.pr && <span className="block text-[0.9375rem]">push and relax</span>}</span></button></li>; })}</ol>
          {!items.length && <p className="py-3">Nothing in it yet.</p>}
          <div className="flex flex-wrap gap-2 mt-3">
            {(id === 'mine' || id === 'after') && <button className="btn btn-sm" onClick={() => setTurn(turn + 1)}><RefreshCw size={17} aria-hidden="true" />Different ones</button>}
            {built.own ? <button className="btn btn-sm" onClick={() => setEdit(true)}><Pencil size={17} aria-hidden="true" />Edit</button> : id !== 'one' && <button className="btn btn-sm" onClick={() => { const r = copyRoutine({ ...built, items }); go(`/flow/${r.id}?edit=1`); }}><Pencil size={17} aria-hidden="true" />Edit your own copy</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
function Editor({ r, onDone, go }: { r: Routine; onDone: () => void; go: (r: string) => void }) {
  const [adding, setAdding] = useState(false);
  const save = (x: Partial<Routine>) => saveRoutine({ ...r, ...x });
  const swap = (i: number, by: number) => { const l = [...r.items], j = i + by; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; save({ items: l }); };
  const secs = (i: number, n: number) => save({ items: r.items.map((x, k) => (k === i ? { ...x, secs: Math.min(300, Math.max(10, n)) } : x)) });
  return (
    <Page title="Your routine" aside={<button className="btn btn-sm btn-go" onClick={onDone}>Done</button>}>
      <div className="max-w-2xl">
        <label>Name<input className="field mt-1" value={r.name} maxLength={40} onChange={(e) => save({ name: e.target.value })} /></label>
        <ul className="rows border-y border-line mt-5">{r.items.map((x, i) => { const s = stretch(x.id); return (
          <li key={`${x.id}${i}`} className="py-2 flex items-center gap-2"><Thumb e={pic(x.id)} size={56} /><span className="flex-1 min-w-0"><span className="block font-medium leading-tight">{s.name}</span>
            <span className="inline-flex items-center gap-1"><button className="btn btn-sm !px-3" aria-label={`Shorter: ${s.name}`} onClick={() => secs(i, x.secs - 5)}>−</button><span className="num min-w-14 text-center">{x.secs} s</span><button className="btn btn-sm !px-3" aria-label={`Longer: ${s.name}`} onClick={() => secs(i, x.secs + 5)}>+</button></span></span>
            <span className="flex"><button className="icon-btn !size-11" disabled={!i} aria-label={`Move ${s.name} up`} onClick={() => swap(i, -1)}><ArrowUp size={19} /></button><button className="icon-btn !size-11" disabled={i === r.items.length - 1} aria-label={`Move ${s.name} down`} onClick={() => swap(i, 1)}><ArrowDown size={19} /></button><button className="icon-btn !size-11" aria-label={`Take out ${s.name}`} onClick={() => { const was = r.items; save({ items: was.filter((_, k) => k !== i) }); toast(`${s.name} taken out`, () => save({ items: was })); }}><Trash2 size={18} /></button></span></li>); })}{!r.items.length && <li className="py-3 text-soft">Nothing in it yet. Add your first stretch.</li>}</ul>
        <div className="flex items-center justify-between gap-3 mt-3"><button className="btn" onClick={() => setAdding(true)}><Plus size={18} aria-hidden="true" />Add a stretch</button>{r.items.length > 0 && <span className="text-soft">About {minutesOf(r.items)} min</span>}</div>
        <button className="btn btn-bad mt-8" onClick={() => { remove(r.id); go('/train/stretch/routines'); toast(`${r.name} deleted`, () => restore(r.id)); }}>Delete this routine</button>
      </div>
      {adding && <Sheet title="Add a stretch" onClose={() => setAdding(false)}><StretchList onPick={(s) => { save({ items: [...r.items, { id: s, secs: stretch(s).secs }] }); setAdding(false); toast(`${stretch(s).name} added`); }} /></Sheet>}
    </Page>
  );
}

const other = (s: 'left' | 'right') => (s === 'left' ? 'Left side' : 'Right side');
/** Follow along: it counts, tells you what's next and swaps your sides, so you can leave the phone on the floor. */
export function Player({ name, items, go, onStop, onDone, about }: { name: string; items: Item[]; go: (r: string) => void; onStop: () => void; /** Part of a routine: hands over instead of showing how it went. */ onDone?: () => void; about?: Pick<StretchLog, 'area' | 'before' | 'goal'> }) {
  const st = useStore(), voice = !st.profile.noVoice, steps = useMemo(() => stepsOf(items), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0), [on, setOn] = useState(true), [done, setDone] = useState<{ id: string | null; held: number; items: Item[] } | null>(null);
  const base = useRef({ got: 0, at: Date.now() }), began = useRef(Date.now()), held = useRef<number[]>(steps.map(() => 0)), told = useRef('');
  const now = useNow(200, on && !done);
  const s = steps[i], x = stretch(s.id), t = base.current.got + (on ? (now - base.current.at) / 1000 : 0), prep = t < s.prep, left = Math.max(0, prep ? s.prep - t : s.prep + s.secs - t);
  const still = x.sort === 'stretch' || x.sort === 'yoga', pr = !!items[s.n]?.pr, beat = pr && !prep ? beatAt(t - s.prep, s.secs) : null;
  const keep = () => { held.current[i] = Math.max(held.current[i], Math.min(s.secs, Math.max(0, base.current.got + (on ? (Date.now() - base.current.at) / 1000 : 0) - s.prep))); };
  const move = (n: number) => { keep(); hush(); if (n >= steps.length) return finish(); base.current = { got: 0, at: Date.now() }; told.current = ''; setI(Math.max(0, n)); };
  const finish = () => {
    keep(); hush(); if (ambient().on && ambient().slot === 'calm') stop(6);
    // One entry for each stretch, with the time it really got: the shorter side counts, so skipping one shows.
    const got = items.map((it, n) => ({ id: it.id, secs: Math.round(Math.min(...steps.flatMap((q, k) => (q.n === n ? [held.current[k]] : [])))) })).filter((it) => it.secs >= 5);
    const total = held.current.reduce((a, b) => a + b, 0);
    if (total >= 20) { bell(); buzz([80, 80, 80]); }
    const id = total >= 20 ? logStretch(name, got, began.current, total, about) : null;
    if (onDone) onDone(); else setDone({ id, held: total, items: got });
  };
  const toggle = () => { if (on) { base.current.got += (Date.now() - base.current.at) / 1000; hush(); } else base.current.at = Date.now(); setOn(!on); };
  useEffect(() => { keepAwake(true); return () => { keepAwake(false); hush(); if (ambient().on && ambient().slot === 'calm') stop(2); }; }, []);
  useEffect(() => {
    if (done || !on) return;
    if (t >= s.prep + s.secs) { move(i + 1); return; }
    const k = `${i}:${prep ? 'p' : beat ? `${beat.beat}${beat.n}` : 'h'}`;
    if (told.current === k) return;
    told.current = k;
    const swap = s.side === 'right';
    if (prep) { if (i) tick(); if (voice) speak(swap ? 'Other side.' : `${i ? '' : 'First, '}${x.name}${s.side ? `, ${other(s.side).toLowerCase()} first` : ''}. ${x.how.slice(0, 2).join('. ')}.`); buzz(40); }
    else if (beat && beat.beat !== 'settle') { if (beat.beat === 'push') { tick(); buzz(90); if (voice) speak(beat.n === 1 ? `Now push gently. ${PUSH[x.id]}.` : 'Push.'); } else { buzz(40); if (voice) speak(beat.n === 1 ? 'And relax. Breathe out and sink a little further.' : 'Relax, and sink.'); } }
    else { if (still) bell(); else tick(); buzz(60); }
  });
  if (done) return <Finished name={name} done={done} go={go} />;
  // Breathing in for four and out for six; the picture settles a little deeper on each breath out.
  const b = prep ? 0 : (t - s.prep) % 10, breath = b < 4 ? 'Breathe in' : 'Breathe out', wave = b < 4 ? 1 - b / 4 : (b - 4) / 6;
  const ease = (u: number) => u * u * (3 - 2 * u);
  const show = still ? (prep ? (s.side === 'right' ? 0.5 + 0.5 * ease(Math.min(1, t / s.prep)) : ease(Math.min(1, t / s.prep))) : beat && beat.beat !== 'settle' ? (beat.beat === 'push' ? 0.84 : Math.min(1, 0.9 + 0.03 * beat.n)) : 0.86 + 0.14 * ease(wave)) : undefined;
  const nextUp = steps.slice(i + 1).find((q) => q.id !== s.id || q.n !== s.n), totalLeft = steps.slice(i).reduce((a, q) => a + q.prep + q.secs, 0) - t;
  return (
    <div className="floor min-h-full flex flex-col">
      <div className="max-w-5xl w-full mx-auto px-4 py-3 pc:py-6 flex-1 pc:grid pc:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] pc:gap-10 pc:items-center">
        <div>
          <div className="flex items-center justify-between gap-3 mb-2"><p className="text-soft truncate">{name}</p><p className="text-soft shrink-0"><span className="num">{clock(Math.ceil(Math.max(0, totalLeft)))}</span> left</p></div>
          <div className="flex gap-1 mb-3" aria-hidden="true">{items.map((_, n) => { const mine = steps.map((q, k) => ({ ...q, k })).filter((q) => q.n === n), all = mine.reduce((a, q) => a + q.secs, 0), got = mine.reduce((a, q) => a + (q.k < i ? q.secs : q.k === i ? Math.max(0, t - s.prep) : 0), 0); return <span key={n} className="h-1.5 flex-1 rounded-full bg-line overflow-hidden"><span className="block h-full bg-yellow" style={{ width: `${Math.min(100, (got / all) * 100)}%` }} /></span>; })}</div>
          <Stage key={`${i}`} e={pic(s.id)} t={show} on={on} flip={mirrored(s.id, s.side)} tall label={`${x.name}. ${x.how.join('. ')}`} />
        </div>
        <div className="mt-3 pc:mt-0">
          <h1 className="wide text-[1.5rem] pc:text-[2rem]">{x.name}</h1>
          <p className="text-soft min-h-6">{s.side ? other(s.side) : ''}</p>
          <div className="flex items-center justify-between gap-4 my-1"><p className="wide text-[3.75rem] pc:text-[5rem] leading-none tabular-nums" role="timer" aria-label={prep ? 'Starting in' : 'Time left'}>{Math.ceil(left)}</p><p className="text-right text-[1.125rem] font-semibold">{prep ? (s.side === 'right' ? 'Swap sides' : 'Get into it') : beat?.beat === 'push' ? 'Push gently' : beat?.beat === 'sink' ? 'Relax and sink' : still ? breath : x.sort === 'strong' ? 'Slow and strong' : x.sort === 'roll' ? 'Slowly' : 'Keep moving'}</p></div>
          <p className="min-h-[4.5rem] pc:min-h-24 mb-3 pc:text-[1.0625rem] leading-snug">{beat?.beat === 'push' ? `${PUSH[x.id]}. About a quarter of your strength.` : beat?.beat === 'sink' ? 'Breathe out and go a little further. Never into pain.' : prep || t - s.prep < 6 ? x.how.join('. ') + '.' : Math.floor((t - s.prep - 6) / 10) % 2 ? `Feel it: ${x.feel.toLowerCase()}.` : `${x.slips[0].t}? ${x.slips[0].fix}.`}</p>
          <div className="grid grid-cols-[3.25rem_1fr_3.25rem] gap-2"><button className="btn !px-0" aria-label="Previous" disabled={!i} onClick={() => move(i - 1)}><ChevronLeft /></button><button className="btn btn-go" onClick={toggle}>{on ? <><Pause size={19} aria-hidden="true" />Pause</> : <><Play size={19} aria-hidden="true" />Carry on</>}</button><button className="btn !px-0" aria-label="Skip" onClick={() => move(i + 1)}><ChevronRight /></button></div>
          <div className="flex items-center justify-between gap-3 mt-2"><p className="text-soft min-w-0 truncate">{nextUp ? `Next: ${stretch(nextUp.id).name}` : 'Last one'}</p><button className="btn btn-quiet btn-sm shrink-0" onClick={() => { keep(); if (held.current.reduce((a, c) => a + c, 0) < 20) { onStop(); toast('Stopped. Nothing to save yet'); } else finish(); }}>Finish now</button></div>
          <p className="sr-only" aria-live="polite">{prep ? `${s.side === 'right' ? 'Other side' : x.name}` : ''}</p>
        </div>
      </div>
    </div>
  );
}
function Finished({ name, done, go }: { name: string; done: { id: string | null; held: number; items: Item[] }; go: (r: string) => void }) {
  const st = useStore(), log = done.id ? st.get('stretch', done.id) : undefined, area = Object.entries(areaTime(done.items)) as [Area, number][], wk = thisWeek();
  return (
    <div className="floor min-h-full"><div className="max-w-xl mx-auto px-4 py-8 grid gap-6">
      <div><h1 className="h-page">{log ? `${mins(done.held)} done` : 'That was a short one'}</h1><p className="text-soft mt-1">{log ? `${name}, saved.` : 'Under 20 seconds, so it isn’t saved.'}</p></div>
      {log && area.length > 0 && <section><h2 className="h-sec mb-1">What got it</h2><ul className="rows border-y border-line">{area.sort((a, b) => b[1] - a[1]).map(([a, s]) => <li key={a} className="py-2 flex justify-between gap-3"><span className="font-medium">{areaName(a)}</span><span className="text-soft">{mins(s)} now, {mins(wk[a] ?? s)} this week</span></li>)}</ul></section>}
      {log?.area ? <AfterRating log={log} id={done.id!} go={go} /> : null}
      {log?.goal && <GoalDone />}
      {log && !log.area && <section><h2 className="h-sec mb-2">How do you feel?</h2><Choice label="How you feel" value={log.feel} onChange={(feel) => { const { ...x } = log; delete (x as { id?: string }).id; delete (x as { updatedAt?: number }).updatedAt; put(done.id!, 'stretch', { ...x, feel }); }} options={[{ id: 1 as const, name: 'Tighter' }, { id: 2 as const, name: 'The same' }, { id: 3 as const, name: 'Looser' }]} />{log.feel === 1 && <p className="mt-2">Ease off next time. Go to a gentle pull and breathe out into it.</p>}</section>}
      <div className="grid gap-2"><button className="btn btn-go" onClick={() => go('/')}>Done</button><button className="btn" onClick={() => go('/train/stretch')}>More stretching</button></div>
    </div></div>
  );
}

// ───────────── Is it working?
export function Checks() {
  const st = useStore(), logs = st.list('flex').sort((a, b) => (a.day < b.day ? -1 : 1));
  const [open, setOpen] = useState<FlexTest | null>(null), [cm, setCm] = useState<number>();
  return (
    <div className="max-w-3xl">
      <p className="mb-4 max-w-[60ch]">Nothing here is compulsory. Measure the ones you care about every couple of weeks, warm and at the same time of day, and you’ll see what’s changing.</p>
      <ul className="rows border-y border-line">{TESTS.map((t) => {
        const mine = logs.filter((l) => l.test === t.id), a = mine[0], z = mine[mine.length - 1], d = a && z ? Math.round((z.cm - a.cm) * 10) / 10 : 0, better = t.less ? d < 0 : d > 0;
        const e = { ...pic('child'), id: `t:${t.id}`, move: t.pose, primary: asPicture({ ...stretch('child'), areas: t.areas }).primary };
        return (
          <li key={t.id} id={`check-${t.id}`} className="py-4"><div className="flex items-center gap-3"><Thumb e={e} size={84} /><span className="flex-1 min-w-0"><span className="h-sec block">{t.name}</span><span className="block text-soft">{t.areas.map(areaName).join(', ')}</span></span>
            <span className="text-right shrink-0">{z ? <><span className="num text-[1.25rem]">{z.cm} cm</span><span className={`block text-[0.9375rem] ${better ? 'text-good font-semibold' : 'text-soft'}`}>{mine.length < 2 ? niceDay(z.day) : d === 0 ? 'No change yet' : `${Math.abs(d)} cm ${better ? 'better' : 'stiffer'}`}</span></> : null}</span></div>
            {mine.length > 1 && <div className="mt-3"><LineChart pts={mine.map((l) => ({ day: l.day, y: l.cm }))} unit="cm" label={t.less ? 'Lower is better' : 'Higher is better'} /></div>}
            <button className="btn btn-sm mt-3" onClick={() => { setCm(undefined); setOpen(t); }}>{z ? 'Measure again' : 'Measure it'}</button></li>); })}</ul>
      {open && <Sheet title={open.name} onClose={() => setOpen(null)}>
        <ol className="grid gap-2 list-decimal pl-6 marker:font-bold mb-4">{open.how.map((x) => <li key={x} className="pl-1">{x}.</li>)}</ol>
        <label className="block">{open.ask}<NumField className="field mt-1" value={cm} min={0} max={150} onChange={setCm} /></label>
        <p className="text-soft mt-2">A good place to be: {open.good.charAt(0).toLowerCase() + open.good.slice(1)}. Your own trend matters more.</p>
        <button className="btn btn-go w-full mt-4" disabled={cm === undefined} onClick={() => { const id = uid(); put(id, 'flex', { day: dayKey(), test: open.id, cm: cm! }); setOpen(null); toast('Saved', () => remove(id)); }}>Save</button>
      </Sheet>}
    </div>
  );
}
/** For the Today screen. */
export function StretchCard({ go }: { go: (r: string) => void }) {
  const st = useStore(), g = activeGoal(), due = g && g.week < g.goal.perWeek && g.done < totalOf(g.goal), tight = st.profile.tight ?? [], today = dayKey(), did = st.list('stretch').filter((l) => l.day === today).reduce((t, l) => t + l.secs, 0);
  const r = tight.length ? routineFor('mine', new URLSearchParams({ mins: '10' })) : null, last = st.sessions.find((s) => s.status === 'done' && s.day === today);
  return (
    <section><div className="flex items-center justify-between"><h2 className="h-sec">Flexibility</h2><button className="btn btn-quiet btn-sm -mr-3" onClick={() => go('/train/stretch')}>{tight.length || g ? 'See your week' : 'Set it up'}</button></div>
      <p className="mb-3">{did ? `${mins(did)} done today.` : due ? `${g.goal.name}: session ${g.done + 1} of ${totalOf(g.goal)}. ${g.week} of ${g.goal.perWeek} done this week.` : last ? 'You’re warm from training, so now’s the easiest time.' : r ? r.about.split('. ')[0] + '.' : 'Say where you’re tight and get a routine for it.'}</p>
      {!did && <button className="btn btn-sm" onClick={() => go(due ? '/flow/goal' : last ? `/flow/after?s=${last.id}` : r ? '/flow/mine?mins=10' : '/flow/full')}>{due ? 'Do today’s session' : last ? 'Stretch what you trained' : r ? 'Do 10 minutes' : `Whole body, ${minutesOf(ROUTINES.find((x) => x.id === 'full')!.items)} min`}</button>}
    </section>
  );
}
export type { Stretch };
export { routineSecs };
