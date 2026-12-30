import { useState } from 'react';
import { addDays, dayKey, niceDay, weekStart } from '../core/dates';
import { activeMinutes } from '../core/cardio';
import { exercise } from '../core/exercises';
import { prs, sessionsIn, setsPerMuscle, streak, weeklyTarget, weightTrend } from '../core/stats';
import type { Body } from '../core/types';
import { put, useStore } from '../app/store';
import { LineChart, MuscleBars } from './charts';
import { NumField, Page, toast } from './bits';
import { Lifting, ProgressTabs, Studying } from './Analysis';
import { openPage } from './browse';
import { Calories } from './Calories';

export function Progress({ tab, go }: { tab?: string; go: (r: string) => void }) {
  const cur = tab === 'lifting' || tab === 'studying' || tab === 'calories' ? tab : '';
  return <Page title="Progress"><ProgressTabs cur={cur} go={go} />{cur === 'lifting' ? <Lifting /> : cur === 'calories' ? <Calories go={go} /> : cur === 'studying' ? <Studying go={go} /> : <Overview go={go} />}</Page>;
}
function Overview({ go }: { go: (r: string) => void }) {
  const st = useStore(), today = dayKey();
  const [wk, setWk] = useState(0);
  const start = addDays(weekStart(today), -7 * wk);
  const trend = weightTrend(st.list('body')), recent = trend.slice(-60);
  const target = weeklyTarget(st.profile), k = streak(st.training, target, today);
  const done = st.sessions.filter((s) => s.status === 'done');
  const best = done.slice(0, 20).flatMap((s) => prs(s, done).map((p) => ({ ...p, day: s.day }))).slice(0, 6);
  const weeks = Array.from({ length: 12 }, (_, i) => addDays(weekStart(today), -7 * (11 - i))).map((w) => ({ w, n: sessionsIn(w, st.training).length }));
  const cardio = st.list('cardio');
  const moods = done.filter((s) => s.moodBefore && s.moodAfter), up = moods.filter((s) => s.moodAfter! > s.moodBefore!).length;
  const lifts = [...done.flatMap((s) => s.slots.map((l) => l.exercise)).reduce((m, e) => m.set(e, (m.get(e) ?? 0) + 1), new Map<string, number>())].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 10);
  return (
      <div className="grid pc:grid-cols-2 gap-x-10 gap-y-9 items-start">
        <div className="grid gap-9 min-w-0">
        <section><h2 className="h-sec mb-1">Last 12 weeks</h2><p className="text-soft mb-3">{done.length ? `${done.length} workouts in total${k.weeks ? `, ${k.weeks} good week${k.weeks === 1 ? '' : 's'} in a row` : ''}.` : 'Your first workout fills in the first column.'}</p>
          <div className="grid grid-cols-12 gap-1.5 items-end" role="img" aria-label={weeks.map((w) => `Week of ${niceDay(w.w)}: ${w.n}`).join('. ')}>{weeks.map((w) => <div key={w.w} title={`Week of ${niceDay(w.w)}: ${w.n} of ${target}`} className="grid gap-1">{Array.from({ length: Math.max(target, Math.min(7, w.n)) }, (_, i, ) => <span key={i} className="h-4 rounded-[3px]" style={Math.max(target, Math.min(7, w.n)) - i <= w.n ? { background: 'var(--mark)' } : { border: '1.5px solid var(--line)' }} />)}<span className={`text-center text-sm ${w.n >= target ? 'font-bold' : 'text-soft'}`}>{w.n}</span></div>)}</div>
        </section>
        <section><div className="flex items-center justify-between mb-1"><h2 className="h-sec">Sets for each muscle</h2><button className="btn btn-quiet btn-sm -mr-3" onClick={() => go('/train/recovery')}>Recovery map</button></div>
          <div className="flex gap-2 mb-3"><button className="chip" aria-pressed={wk === 0} onClick={() => setWk(0)}>This week</button><button className="chip" aria-pressed={wk === 1} onClick={() => setWk(1)}>Last week</button></div>
          <MuscleBars sets={setsPerMuscle(sessionsIn(start, st.sessions))} /><p className="text-soft text-[0.9375rem] mt-2">The dashed line is 10 sets, a common weekly aim for growth. Helper muscles count as half.</p></section>
        {lifts.length > 0 && <section><h2 className="h-sec mb-2">Your exercises</h2><div className="flex flex-wrap gap-2">{lifts.map(([id]) => <button key={id} className="chip" onClick={() => openPage('ex', id)}>{exercise(id).name}</button>)}</div></section>}
        </div>
        <div className="grid gap-9 min-w-0">
        <section><h2 className="h-sec mb-2">New bests</h2>{best.length ? <ul className="rows border-y border-line">{best.map((b, i) => <li key={i}><button className="w-full text-left py-2.5 flex justify-between gap-3" onClick={() => openPage('ex', b.exercise)}><span><span className="font-medium">{exercise(b.exercise).name}</span><span className="block text-soft text-[0.9375rem]">{b.text}</span></span><span className="text-soft shrink-0">{niceDay(b.day)}</span></button></li>)}</ul> : <p className="text-soft">Do an exercise twice and your bests start showing up here.</p>}</section>
        <section><h2 className="h-sec mb-2">Body weight</h2>
          {recent.length > 1 ? <LineChart pts={recent.map((p) => ({ day: p.day, y: p.trend, dot: p.kg }))} unit="kg" label="Trend" dots="Grey dots are single weigh-ins. The line smooths out water and meals." /> : <p className="text-soft mb-2">Two weigh-ins start the trend line.</p>}
          <BodyForm /></section>
        {cardio.length > 0 && <section><div className="flex items-center justify-between"><h2 className="h-sec">Cardio</h2><button className="btn btn-quiet btn-sm -mr-3" onClick={() => go('/train/cardio')}>Open the log</button></div><p>{Math.round(activeMinutes(cardio, weekStart(today)))} of 150 active minutes this week{cardio.some((c) => c.km) ? `, and ${Math.round(cardio.filter((c) => c.day >= addDays(today, -28)).reduce((a, c) => a + (c.km ?? 0), 0) * 10) / 10} km in the last four weeks` : ''}.</p></section>}
        {moods.length >= 3 && <section><h2 className="h-sec mb-1">Does it make you feel better?</h2><p>You felt better afterwards in <b>{up} of {moods.length}</b> workouts. Worth remembering on a day you can’t face it.</p></section>}
        </div>
      </div>
  );
}
function BodyForm() {
  const st = useStore(), day = dayKey(), cur = st.get('body', `body:${day}`);
  const [d, setD] = useState<Partial<Body>>({});
  const f = (k: keyof Omit<Body, 'day'>, name: string, unit: string) => <label key={k}>{name} ({unit})<NumField className="field mt-1" value={d[k] ?? cur?.[k]} max={500} onChange={(v) => setD({ ...d, [k]: v })} /></label>;
  return (
    <form className="mt-4 grid gap-3" onSubmit={(e) => { e.preventDefault(); if (!Object.values(d).some((v) => v)) { toast('Add a number first'); return; } if (d.kg !== undefined && d.kg < 25) { toast('Check the weight: it’s in kilos'); return; } put(`body:${day}`, 'body', { ...cur, ...d, day }); setD({}); toast('Saved for today'); }}>
      <div className="flex gap-3 items-end"><div className="flex-1">{f('kg', 'Today’s weight', 'kg')}</div><button className="btn">Save</button></div>
      <details><summary className="min-h-11 flex items-center text-link">Tape measurements</summary><div className="grid grid-cols-2 gap-3">{f('waist', 'Waist', 'cm')}{f('chest', 'Chest', 'cm')}{f('arm', 'Upper arm', 'cm')}{f('thigh', 'Thigh', 'cm')}{f('hips', 'Hips', 'cm')}</div><Measures /></details>
    </form>
  );
}
function Measures() {
  const b = useStore().list('body').sort((a, c) => (a.day < c.day ? 1 : -1));
  const rows = (['waist', 'chest', 'arm', 'thigh', 'hips'] as const).map((k) => { const v = b.filter((x) => x[k]); return v.length > 1 ? `${{ waist: 'Waist', chest: 'Chest', arm: 'Upper arm', thigh: 'Thigh', hips: 'Hips' }[k]}: ${v[0][k]} cm, was ${v[v.length - 1][k]} on ${niceDay(v[v.length - 1].day)}` : null; }).filter(Boolean);
  return rows.length ? <ul className="mt-3 text-soft">{rows.map((r) => <li key={r}>{r}</li>)}</ul> : null;
}
