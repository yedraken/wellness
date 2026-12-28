import { ArrowLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { daysBetween, dayKey, niceDay } from '../core/dates';
import { ABOUT, checkDue, GEAR, GOALS, hasGear, helped, loosen, loosenMins, PARTS, routinesHelped, sureness, STAGES, stageOf, totalOf, WAYS, type Goal, type Len } from '../core/loosen';
import { areaName, AREAS, stretch, TESTS, yours, type Area, type StretchLog } from '../core/stretch';
import { LENGTHS, lengthOf } from '../core/types';
import { activeGoal, gear, routineFor, startGoal } from '../app/stretch';
import { put, setProfile, useStore } from '../app/store';
import { wakeSound } from '../app/sound';
import { ambient, play } from '../app/ambient';
import { AREA_BACK, AREA_FRONT, BodySide } from './BodyMap';
import { Choice, toast } from './bits';
import { openPage } from './browse';
import { Section, Thumb } from './Move';
import { Checks, mins, pic, Player } from './Stretch';

/** Quick, normal or long, with the minutes on each. */
export function LenChoice({ value, onChange, mins: m }: { value: Len; onChange: (l: Len) => void; mins: (l: Len) => number }) {
  return <Choice<Len> label="How long have you got?" value={value} onChange={(l) => { onChange(l); setProfile({ flexLen: l }); }} options={LENGTHS.map((l) => ({ id: l.id, name: `${l.name}, ${m(l.id)} min` }))} />;
}
const WORDS = ['Loose', 'Nearly loose', 'A little tight', 'A little tight', 'Tight', 'Tight', 'Tight', 'Very tight', 'Very tight', 'Really stiff', 'As tight as it gets'];
export function TightScale({ label, value, onChange }: { label: string; value?: number; onChange: (n: number) => void }) {
  return <label className="block"><span className="flex justify-between gap-3"><span className="font-medium">{label}</span><span className="text-soft">{value === undefined ? 'Slide to rate it' : <><b className="text-ink num">{value}</b> {WORDS[value]}</>}</span></span>
    <input type="range" min={0} max={10} step={1} value={value ?? 5} className={`w-full h-11 accent-yellow ${value === undefined ? 'opacity-60' : ''}`} aria-valuetext={value === undefined ? 'Not rated' : `${value}, ${WORDS[value]}`} onChange={(e) => onChange(Number(e.target.value))} onPointerUp={(e) => onChange(Number(e.currentTarget.value))} /></label>;
}
function GearPicker() {
  useStore();
  const have = gear();
  return <div><p className="font-medium mb-2">What have you got?</p><div className="flex flex-wrap gap-2">{GEAR.map((g) => <button key={g.id} type="button" className="chip" aria-pressed={have.includes(g.id)} onClick={() => setProfile({ flexGear: have.includes(g.id) ? have.filter((x) => x !== g.id) : [...have, g.id] })}>{g.name}</button>)}</div>{!have.includes('roller') && !have.includes('ball') && <p className="text-soft mt-2">None is fine. You’ll use your hands or a rolled towel.</p>}</div>;
}

// ───────────── Pick a muscle
export function Muscles({ go }: { go: (r: string) => void }) {
  const st = useStore(), logs = st.list('stretch'), tight = st.profile.tight ?? [];
  const last = (a: Area) => logs.filter((l) => l.area === a).sort((x, y) => y.start - x.start)[0];
  const list = [...AREAS].sort((a, b) => Number(tight.includes(b.id)) - Number(tight.includes(a.id)));
  return (
    <div className="grid pc:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] gap-x-10 gap-y-6 items-start">
      <section className="pc:sticky pc:top-5"><h2 className="wide text-[1.5rem]">What’s tight?</h2><p className="text-soft mt-1 mb-4">Tap a muscle. You’ll ease it, move it, stretch it and strengthen it, and find out what works best for you.</p>
        <div className="floor rounded-md p-3 flex gap-2 max-w-sm">{(['front', 'back'] as const).map((s) => <BodySide key={s} side={s} parts={s === 'front' ? AREA_FRONT : AREA_BACK} fill={(a) => (tight.includes(a) ? '#f2b807' : null)} name={(a) => `${areaName(a)}, on the body`} pick={(a) => tight.includes(a)} onPick={(a) => go(`/loosen/${a}`)} label={s === 'front' ? 'Front of the body' : 'Back of the body'} className="max-h-80" />)}</div>
        <div className="mt-5"><GearPicker /></div></section>
      <ul className="rows border-y border-line pc:columns-2 pc:gap-8">{list.map((a) => { const l = last(a.id); return <li key={a.id} className="break-inside-avoid"><button className="w-full text-left py-2 flex items-center gap-3" onClick={() => go(`/loosen/${a.id}`)}><Thumb e={pic(WAYS[a.id].hold[0])} size={64} /><span className="flex-1 min-w-0"><span className="block font-semibold">{a.name}</span><span className="block text-soft text-[0.9375rem]">{l ? `${niceDay(l.day)}${l.before !== undefined && l.after !== undefined ? `, ${l.before} down to ${l.after}`.replace(/(\d+) down to (\d+)/, (m, x, y) => (Number(y) < Number(x) ? m : `${x} to ${y}`)) : ''}` : tight.includes(a.id) ? 'One of your tight spots' : `${Object.values(WAYS[a.id]).flat().length} ways to loosen it`}</span></span><ChevronRight aria-hidden="true" className="text-soft shrink-0" /></button></li>; })}</ul>
    </div>
  );
}

// ───────────── One muscle
export function LoosenPage({ area, go }: { area: string; go: (r: string) => void }) {
  const st = useStore(), a = AREAS.find((x) => x.id === area)?.id;
  const [len, setLen] = useState<Len>(lengthOf(st.profile.flexLen)), [before, setBefore] = useState<number>(), [swap, setSwap] = useState<number[]>([]), [run, setRun] = useState(false);
  // Fixed when you arrive, so finishing or rating doesn't shuffle the list under you.
  const [logs, setLogs] = useState(() => st.list('stretch'));
  // "Back to your hamstrings" is this same page, so the session has to be put away first.
  const leave = (r: string) => { setRun(false); setBefore(undefined); setSwap([]); setLogs(st.list('stretch')); scrollTo(0, 0); go(r); };
  if (!a) return <div className="p-6"><p className="mb-4">That muscle isn’t here.</p><button className="btn btn-go" onClick={() => go('/train/stretch/muscles')}>Pick one</button></div>;
  const have = gear(), make = (l: Len) => loosen(a, l, have, logs, swap), items = make(len), about = ABOUT[a], name = `Loosen ${yours([a])}`, best = helped(st.list('stretch'), a).slice(0, 3), past = st.list('stretch').filter((l) => l.area === a).sort((x, y) => y.start - x.start);
  if (run) return <Player name={name} items={items.map(({ part: _p, ...x }) => x)} go={leave} onStop={() => setRun(false)} about={{ area: a, before }} />;
  // Which counter a row turns: ease, move, hold, second hold, strengthen.
  const slot = (i: number) => { const part = items[i].part, nth = items.slice(0, i).filter((x) => x.part === part).length; return part === 'ease' ? 0 : part === 'move' ? (nth === 0 && items.filter((x) => x.part === 'move').length > 1 ? 0 : 1) : part === 'hold' ? 2 + nth : 4; };
  const choices = (i: number) => WAYS[a][items[i].part].filter((id) => hasGear(id, have)).length > items.filter((x) => x.part === items[i].part).length;
  return (
    <div className="px-4 pc:px-8 py-3 pc:py-5 max-w-6xl">
      <button className="btn btn-quiet btn-sm -ml-2 mb-1" onClick={() => go('/train/stretch/muscles')}><ArrowLeft size={19} aria-hidden="true" />All muscles</button>
      <h1 className="h-page">{name}</h1>
      <div className="grid pc:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-x-10 gap-y-7 mt-4 items-start">
        <section className="grid gap-4">
          <LenChoice value={len} onChange={setLen} mins={(l) => loosenMins(make(l))} />
          <ol className="rows border-y border-line">{items.map((x, i) => { const s = stretch(x.id), p = PARTS.find((q) => q.id === x.part)!, first = items.findIndex((y) => y.part === x.part) === i; return (
            <li key={`${i}${x.id}`} className="py-2.5">{first && <p className="mb-1.5"><b>{p.name}</b> <span className="text-soft">{p.why}</span></p>}
              <div className="flex items-center gap-2"><button className="flex-1 min-w-0 text-left flex items-center gap-3" onClick={() => openPage('pose', x.id, items.map((y) => y.id), name)}><Thumb e={pic(x.id)} size={76} /><span className="min-w-0"><span className="block font-semibold">{s.name}</span><span className="block text-soft text-[0.9375rem]">{x.secs} seconds{s.sides ? ' each side' : ''}{x.pr ? ', push and relax' : ''}</span></span></button>
                {choices(i) && <button className="icon-btn shrink-0" aria-label={`Swap ${s.name}`} title="Try a different one" onClick={() => setSwap((v) => { const n = [0, 1, 2, 3, 4].map((k) => v[k] ?? 0); n[slot(i)]++; return n; })}><RefreshCw size={19} /></button>}</div></li>); })}</ol>
          <TightScale label="How tight is it now?" value={before} onChange={setBefore} />
          <button className="btn btn-go" onClick={() => { wakeSound(); if (Object.keys(ambient().mixes.calm).length) play('calm', 4); setRun(true); }}>Start, {loosenMins(items)} minutes</button>
          <GearPicker />
        </section>
        <div className="min-w-0">
          {best.length > 0 && <Section title="What works for you"><ul className="rows border-y border-line">{best.map((t) => <li key={t.id} className="py-2 flex items-center gap-3"><Thumb e={pic(t.id)} size={56} /><span className="flex-1 min-w-0"><span className="block font-medium">{stretch(t.id).name}</span><span className="block text-soft text-[0.9375rem]">{sureness(t.rated)}, from {t.rated} sessions</span></span><span className="text-soft shrink-0">{Math.round(t.drop * 10) / 10} looser</span></li>)}</ul><p className="text-soft text-[0.9375rem] mt-2">Average drop in your rating, out of ten, in sessions with each one. Others in the same session will have helped too, so it gets surer the more you mix them up.</p></Section>}
          <Section title="Why it gets tight"><p>{about.why}</p></Section>
          <Section title="Stop it coming back"><p>{about.day}</p><p className="text-soft mt-2">Feeling tight doesn’t always mean a muscle is short. It can just be tired, weak or fed up of one position, which is why this moves and strengthens it too.</p></Section>
          <Section title="Get it checked"><p>{about.see ? `If ${about.see}. Otherwise see a GP or physio if it isn’t better after a few weeks.` : 'If it’s sharp, swollen, numb, came on suddenly, or isn’t better after a few weeks.'}</p></Section>
          {past.length > 0 && <Section title="Your sessions"><ul className="rows border-y border-line">{past.slice(0, 5).map((l) => <li key={l.id} className="py-2 flex justify-between gap-3"><span>{niceDay(l.day)}, {mins(l.secs)}</span><span className="text-soft">{l.before !== undefined && l.after !== undefined ? `${l.before} to ${l.after}` : 'Not rated'}</span></li>)}</ul></Section>}
          <Section title={`Everything for ${yours([a])}`}>{PARTS.map((p) => { const l = WAYS[a][p.id]; return <div key={p.id} className="mb-3"><p className="font-medium mb-1.5">{p.name}</p><div className="flex flex-wrap gap-2">{l.map((id) => <button key={id} className="chip" onClick={() => openPage('pose', id, l, name)}>{stretch(id).name}</button>)}</div></div>; })}</Section>
        </div>
      </div>
    </div>
  );
}
/** After a session on one muscle: how tight is it now? */
export function AfterRating({ log, id, go }: { log: StretchLog; id: string; go: (r: string) => void }) {
  const d = log.before !== undefined && log.after !== undefined ? log.before - log.after : undefined;
  const save = (after: number) => { const { ...x } = log as StretchLog & { id?: string; updatedAt?: number }; delete x.id; delete x.updatedAt; put(id, 'stretch', { ...x, after }); };
  return <section><TightScale label="How tight is it now?" value={log.after} onChange={save} />
    {log.after !== undefined && <p className="mt-2">{d === undefined ? 'Saved. Rate it before you start next time and you’ll see what helps most.' : d > 0 ? `${d} looser than when you started. The app remembers what you did.` : d === 0 ? 'No change this time. It’ll try different ones next time.' : 'Tighter than before. Go gentler next time, and leave it a day.'}</p>}
    {log.area && <button className="btn btn-sm mt-3" onClick={() => go(`/loosen/${log.area}`)}>Back to {yours([log.area])}</button>}</section>;
}

// ───────────── Goals
export function GoalCard({ go, small }: { go: (r: string) => void; small?: boolean }) {
  const st = useStore(), g = activeGoal(), [len, setLen] = useState<Len>(lengthOf(st.profile.flexLen));
  if (!g) return small ? <button className="w-full text-left panel mb-3 flex items-center gap-3" onClick={() => go('/train/stretch/goals')}><span className="flex-1"><span className="h-sec block">Want to get properly flexible?</span><span className="text-soft">Pick a goal and follow it week by week.</span></span><ChevronRight aria-hidden="true" /></button> : null;
  const all = totalOf(g.goal), over = g.done >= all, r = routineFor('goal', new URLSearchParams({ len: String(len) }))!, doneToday = st.list('stretch').some((l) => l.goal === g.goal.id && l.day === dayKey());
  const due = checkDue(g.goal.test, st.list('flex'), dayKey()), test = TESTS.find((t) => t.id === g.goal.test)!;
  return (
    <section className={`panel ${small ? 'mb-3' : 'mb-7'}`}>
      <div className="flex items-baseline justify-between gap-3"><h2 className="h-sec">{g.goal.name}</h2><span className="text-soft shrink-0"><span className="num">{Math.min(g.done, all)}</span> of {all}</span></div>
      <div className="h-3 rounded-full bg-sunk mt-2 overflow-hidden" role="progressbar" aria-label={`${g.goal.name}, sessions done`} aria-valuenow={Math.min(g.done, all)} aria-valuemin={0} aria-valuemax={all}><div className="h-full rounded-full bg-link" style={{ width: `${Math.min(100, (g.done / all) * 100)}%` }} /></div>
      <p className="mt-2 mb-3">{over ? 'You’ve done every session. Measure yourself, then keep going twice a week to hold on to it, or pick another goal.' : `${STAGES[stageOf(g.goal, g.done) - 1]}. ${Math.min(g.week, g.goal.perWeek)} of ${g.goal.perWeek} done this week.${doneToday ? ' Today’s is done.' : ''}`}</p>
      {!small && <div className="-mx-2.5"><LenChoice value={len} onChange={setLen} mins={(l) => loosenMins(routineFor('goal', new URLSearchParams({ len: String(l) }))!.items)} /></div>}
      <button className={`btn w-full mt-3 ${doneToday ? '' : 'btn-go'}`} onClick={() => go(`/flow/goal?len=${len}`)}>{doneToday ? 'Look at the next one' : 'Next session'}: {r.name.split(': ')[1]}</button>
      {due && <button className="btn btn-quiet w-full mt-1" onClick={() => { go('/train/stretch/goals'); setTimeout(() => document.getElementById(`check-${test.id}`)?.scrollIntoView({ block: 'center' }), 80); }}>Time to measure: {test.name.toLowerCase()}</button>}
      {!small && <div className="flex justify-between items-center gap-3 mt-2"><span className="text-soft text-[0.9375rem]">Started {niceDay(g.start).toLowerCase()}{daysBetween(g.start, dayKey()) > 13 ? `, ${Math.floor(daysBetween(g.start, dayKey()) / 7)} weeks ago` : ''}</span><button className="btn btn-quiet btn-sm" onClick={() => { const was = st.profile.flexGoal; startGoal(); toast('Goal stopped. Your sessions are kept', () => setProfile({ flexGoal: was })); }}>Stop this goal</button></div>}
    </section>
  );
}
export function Goals({ go }: { go: (r: string) => void }) {
  const st = useStore(), g = activeGoal(), others = GOALS.filter((x) => x.id !== g?.goal.id);
  const begin = (x: Goal) => { const was = st.profile.flexGoal; startGoal(x.id); scrollTo(0, 0); toast(`${x.name} started`, () => setProfile({ flexGoal: was })); };
  return (
    <div className="grid pc:grid-cols-2 gap-x-10 gap-y-9 items-start">
      <section><GoalCard go={go} />
        <h2 className="wide text-[1.5rem]">{g ? 'Other goals' : 'Pick a goal'}</h2><p className="text-soft mt-1 mb-3">Three or four sessions a week. They get longer and go deeper as you go. Do them after training or on their own, not straight before heavy lifts.</p>
        <ul className="rows border-y border-line">{others.map((x) => <li key={x.id} className="py-3 flex items-center gap-3"><Thumb e={pic(x.days[0].list[0])} size={76} /><span className="flex-1 min-w-0"><span className="h-sec block">{x.name}</span><span className="block text-soft">{x.about}</span><span className="block text-[0.9375rem] mt-0.5">{x.perWeek} a week for {x.weeks} weeks</span></span><button className="btn btn-sm shrink-0" aria-label={`Start ${x.name}`} onClick={() => begin(x)}>Start</button></li>)}</ul></section>
      <section><h2 className="wide text-[1.5rem] mb-1">Measure yourself</h2><Checks /></section>
    </div>
  );
}
/** Which routines leave you looser, and how much there is to go on. */
export function WhatHelps() {
  const l = routinesHelped(useStore().list('stretch'));
  if (!l.length) return null;
  return <><h3 className="h-sec mt-7 mb-1">What’s been helping</h3><ul className="rows border-y border-line">{l.slice(0, 6).map((x) => <li key={x.name} className="py-2.5 flex items-baseline justify-between gap-3"><span className="min-w-0"><span className="block font-medium">{x.name}</span><span className="block text-soft text-[0.9375rem]">{sureness(x.n)}, from {x.n} rated session{x.n === 1 ? '' : 's'}</span></span><span className="text-right shrink-0">Looser {x.looser} of {x.n}{x.drop !== null && <span className="block text-soft text-[0.9375rem]">{x.drop > 0 ? `${x.drop} points on average` : 'No change on average'}</span>}</span></li>)}</ul><p className="text-soft text-[0.9375rem] mt-2">Straight after is when you feel loosest. For whether it lasts, measure yourself every couple of weeks under Goals.</p></>;
}
export function GoalDone() {
  useStore();
  const g = activeGoal();
  if (!g) return null;
  const all = totalOf(g.goal);
  return <p className="panel">{g.done >= all ? `That’s all ${all} sessions of ${g.goal.name.toLowerCase()}. Measure yourself and see how far you’ve come.` : `Session ${g.done} of ${all} done. ${g.week >= g.goal.perWeek ? 'That’s this week’s lot.' : `${g.goal.perWeek - g.week} more this week.`}`}</p>;
}
