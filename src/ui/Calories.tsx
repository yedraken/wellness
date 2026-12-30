import { useMemo, useState } from 'react';
import { about, burnByDay } from '../core/burn';
import { buckets, byMeal, caloriesCsv, calorieStats, SPANS, spanStart, topFoods, totals, type Span } from '../core/calories';
import { dayKey, niceDay } from '../core/dates';
import { dayFood } from '../core/needs';
import { weightTrend } from '../core/stats';
import { local, saveFile } from '../app/platform';
import { useStore } from '../app/store';
import { Choice, toast } from './bits';
import { BarChart, LineChart } from './charts';

const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const n = (v: number) => v.toLocaleString('en-GB');
const times = (v: number, w: string) => `${v} ${w}${v === 1 ? '' : 's'}`;
/** One row in a list of amounts: a name, a bar and the figure. */
function Row({ name, note, v, max, say }: { name: string; note?: string; v: number; max: number; say: string }) {
  return <li><span className="flex justify-between gap-3"><span className="min-w-0">{name}{note && <span className="text-soft"> {note}</span>}</span><span className="shrink-0">{say}</span></span><span className="block h-2.5 rounded-full bg-sunk mt-1 overflow-hidden" aria-hidden="true"><span className="block h-full rounded-full" style={{ width: `${(v / max) * 100}%`, background: 'var(--mark)' }} /></span></li>;
}
/** Calories over weeks, months and years: what's usual, what's changed and where they come from. */
export function Calories({ go }: { go: (r: string) => void }) {
  const st = useStore(), today = dayKey(), target = st.profile.kcalTarget, hideBurn = !!st.profile.needsOff;
  const food = useMemo(() => dayFood(st.list('fuel'), st.list('meal')), [st]), meals = useMemo(() => st.list('meal'), [st]), first = useMemo(() => [...food].filter(([, f]) => f.kcal).map(([d]) => d).sort()[0] as string | undefined, [food]);
  const burn = useMemo(() => (hideBurn ? new Map<string, number>() : burnByDay(st.sessions, st.list('cardio'), st.list('body'))), [st, hideBurn]);
  const longer = !!first && first < spanStart('1y', today), spans = SPANS.filter((s) => s.id !== 'all' || longer);
  const [asked, setSpan] = useState<Span>(() => local.get<Span>('calories.span', '4w')), span = spans.find((s) => s.id === asked) ?? spans[0], from = spanStart(span.id, today, first);
  const s = useMemo(() => calorieStats(food, from, today, target), [food, from, today, target]);
  if (!first) return <div><p className="mb-4">Log what you eat for a few days and this shows your usual day, what’s changing, and where your calories come from.</p><button className="btn btn-go" onClick={() => go('/food')}>Log some food</button></div>;
  const each = span.by === 'day' ? '' : `, average for each ${span.by}`, unit = (v: number) => `${n(Math.round(v))} kcal`;
  const spent = totals(burn, from, today, span.by), used = about(spent.reduce((a, b) => a + (b.v ?? 0), 0));
  const body = st.list('body'), weight = weightTrend(body), pts = weight.filter((w) => w.day >= from).map((w) => ({ day: w.day, y: w.trend, dot: w.kg }));
  const foods = topFoods(meals, from), parts = byMeal(meals, from), week = s ? s.byDay : [], most = Math.max(1, ...week.map((v) => v ?? 0));
  const facts: [string, string, string?][] = s ? [
    ['Average day', unit(s.avg)], ...(s.protein !== null ? [['Protein', `${s.protein} g a day`] as [string, string]] : []), ['Days logged', `${s.days} of ${s.of}`],
    ...(s.weekday !== null && s.weekend !== null ? [['Monday to Friday', unit(s.weekday)], ['Weekends', unit(s.weekend)]] as [string, string][] : []),
    ['Highest day', unit(s.high.kcal), niceDay(s.high.day)], ['Lowest day', unit(s.low.kcal), niceDay(s.low.day)],
  ] : [];
  const save = () => void saveFile(`wellness-calories-${today}.csv`, caloriesCsv(food, burn, new Map(body.filter((b) => b.kg).map((b) => [b.day, b.kg!])), target), 'text/csv').catch((e: Error) => toast(e.message));
  return (
    <div>
      <div className="max-w-xl mb-6"><Choice label="How far back" value={span.id} onChange={(id) => { setSpan(id); local.set('calories.span', id); }} options={spans.map((x) => ({ id: x.id, name: <span className="text-[0.875rem] whitespace-nowrap">{x.name}</span> }))} /></div>
      <div className="grid pc:grid-cols-2 gap-x-10 gap-y-9 items-start">
        <div className="grid gap-9 min-w-0">
          <section><BarChart label={`Calories eaten${each}`} data={buckets(food, from, today, span.by)} by={span.by} say={unit} target={target} />
            {s ? <p className="mt-2">You averaged <b>{n(s.avg)} kcal</b> a day{s.before ? Math.abs(s.before.diff) < s.before.avg * 0.02 ? `, about the same as the ${span.long} before` : `, ${n(Math.abs(s.before.diff))} ${s.before.diff > 0 ? 'more' : 'less'} than the ${span.long} before` : ''}.{s.target && ` ${times(s.target.near, 'day')} of ${s.days} landed within 10% of your target, ${s.target.over} went over and ${s.target.under} came in under.`}</p> : <p className="mt-2">There isn’t a full day logged in this stretch yet.</p>}
            <p className="text-soft text-[0.9375rem] mt-1">Averages leave out today and any day under 500 kcal, which usually means half of it wasn’t logged.</p></section>
          {pts.length > 1 && <section><LineChart pts={pts} unit="kg" label="Body weight over the same time" dots="Grey dots are single weigh-ins. The line smooths out water and meals." /></section>}
          {!hideBurn && (used > 0 ? <section><BarChart label={`Used in training${span.by === 'day' ? '' : `, total for each ${span.by}`}`} data={spent} by={span.by} say={(v) => `about ${n(about(v))} kcal`} />
            <p className="mt-2">About <b>{n(used)} kcal</b> from workouts and cardio.</p>
            <details><summary className="min-h-11 flex items-center text-link">How this is worked out</summary><p>From your weight, how long you went for, and the average for that kind of exercise in the <a target="_blank" rel="noreferrer" href="https://pacompendium.com/">2024 Compendium of Physical Activities</a>, on top of what you’d use sitting still. If you typed in calories from a watch or machine, it uses those. Estimates like this can easily be a third out for any one person. “What you burn in a day” under Food already includes training, so don’t add this to it.</p></details></section>
            : !body.some((b) => b.kg) && st.sessions.some((x) => x.status === 'done') && <section><h2 className="h-sec mb-1">Used in training</h2><p className="mb-3">Weigh in once and this estimates what your workouts and cardio use.</p><button className="btn btn-sm" onClick={() => go('/progress')}>Weigh in</button></section>)}
        </div>
        <div className="grid gap-9 min-w-0">
          {s && <section><h2 className="h-sec mb-1">The numbers</h2><dl className="rows border-y border-line">{facts.map(([k, v, d]) => <div key={k} className="flex justify-between gap-3 py-2.5"><dt className="text-soft">{k}</dt><dd className="text-right"><span className="font-semibold">{v}</span>{d && <span className="text-soft">, {d}</span>}</dd></div>)}</dl></section>}
          {s && s.days >= 14 && <section><h2 className="h-sec mb-2">By day of the week</h2><ul className="grid gap-3">{WEEK.map((d, i) => week[i] !== null && <Row key={d} name={d} v={week[i]!} max={most} say={unit(week[i]!)} />)}</ul></section>}
          {parts.length > 1 && <section><h2 className="h-sec mb-2">By meal</h2><ul className="grid gap-3">{parts.map((p) => <Row key={p.id} name={p.name} note={`on ${times(p.days, 'day')}`} v={p.avg} max={Math.max(...parts.map((x) => x.avg))} say={unit(p.avg)} />)}</ul></section>}
          {foods.length > 0 && <section><h2 className="h-sec">What adds up most</h2><p className="text-soft mb-2">Total for each food over this time.</p><ul className="grid gap-3">{foods.map((f) => <Row key={f.name} name={f.name} note={`${times(f.times, 'time')}, ${n(f.each)} each`} v={f.kcal} max={foods[0].kcal} say={unit(f.kcal)} />)}</ul></section>}
          {!foods.length && <section><h2 className="h-sec mb-1">Where they come from</h2><p>Switch to <b>Each food</b> under Food and this shows which meals and foods add up most.</p><button className="btn btn-sm mt-3" onClick={() => go('/food')}>Open Food</button></section>}
          <section><h2 className="h-sec">Take it with you</h2><p className="text-soft mt-1 mb-3">Every day you’ve logged, with your weight and training, for Excel or Google Sheets.</p><button className="btn btn-sm" onClick={save}>Save as a spreadsheet file</button></section>
        </div>
      </div>
    </div>
  );
}
