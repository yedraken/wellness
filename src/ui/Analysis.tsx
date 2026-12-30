import { ArrowDown, ArrowUp, ChevronRight, Clock, Minus, TriangleAlert } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { addDays, DAY_NAMES, dayKey, fromKey, niceDay } from '../core/dates';
import { exercise, midName } from '../core/exercises';
import { focus } from '../core/focus';
import { heatmap } from '../core/revise';
import { analyse, setsCsv, type Lift, type LiftState } from '../core/overload';
import { saveFile } from '../app/platform';
import { adviceFor, usualSlot } from '../app/session';
import { setProfile, useStore } from '../app/store';
import { Choice, toast } from './bits';
import { openPage } from './browse';
import { Tag } from './Plan';
import { setText } from './Train';

const many = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const hm = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
const short = (d: string) => fromKey(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export function ProgressTabs({ cur, go }: { cur: '' | 'week' | 'lifting' | 'calories' | 'studying'; go: (r: string) => void }) {
  return <nav className="flex flex-wrap gap-2 mb-6" aria-label="Progress">{([['', 'Overview'], ['week', 'Your week'], ['lifting', 'Lifting'], ['calories', 'Calories'], ['studying', 'Studying']] as const).map(([id, n]) => <button key={id} className="chip" aria-pressed={cur === id} onClick={() => go(id === 'week' ? '/review' : `/progress${id ? `/${id}` : ''}`)}>{n}</button>)}</nav>;
}
/** Twelve weeks side by side. Tap or point at one to read it. */
function Weeks({ data, say, label }: { data: { w: string; v: number; pale?: boolean }[]; say: (v: number) => string; label: string }) {
  const [at, setAt] = useState<number | null>(null), max = Math.max(1, ...data.map((d) => d.v)), i = at ?? data.length - 1, d = data[i];
  return (
    <figure><figcaption className="flex items-baseline justify-between gap-3 mb-2"><span className="font-medium">{label}</span><span aria-live="polite"><span className="num">{say(d.v)}</span> <span className="text-soft">{i === data.length - 1 ? 'so far this week' : `week of ${short(d.w)}`}{d.pale ? ', lighter' : ''}</span></span></figcaption>
      <div className="grid grid-cols-12 gap-1 h-40 border-b border-[var(--control)]" onPointerLeave={() => setAt(null)}>{data.map((x, k) => <button key={x.w} type="button" className="h-full flex items-end min-w-0" aria-label={`Week of ${short(x.w)}: ${say(x.v)}${x.pale ? ', lighter week' : ''}`} onPointerEnter={() => setAt(k)} onFocus={() => setAt(k)} onClick={() => setAt(k)}><span className="w-full rounded-t-[4px]" style={{ height: x.v ? `${Math.max(2, (x.v / max) * 100)}%` : 0, background: x.pale ? 'transparent' : 'var(--mark)', border: x.pale ? '2px solid var(--mark)' : 0, borderBottom: 0, opacity: k === i || at === null ? 1 : 0.55 }} /></button>)}</div>
      <div className="flex justify-between text-soft text-[0.8125rem] mt-1"><span>{short(data[0].w)}</span><span>This week</span></div>
      <details><summary className="min-h-11 inline-flex items-center text-link">See the numbers</summary><table className="w-full max-w-sm"><tbody>{[...data].reverse().map((x) => <tr key={x.w} className="border-t border-line"><th className="text-left font-normal py-1.5">Week of {short(x.w)}{x.pale ? ' (lighter)' : ''}</th><td className="text-right">{say(x.v)}</td></tr>)}</tbody></table></details></figure>
  );
}
const STATE: Record<LiftState, { name: string; I: typeof ArrowUp; tone: string }> = {
  up: { name: 'Going up', I: ArrowUp, tone: 'text-good' }, steady: { name: 'Holding', I: Minus, tone: 'text-soft' }, stalled: { name: 'Stalled', I: Minus, tone: 'text-bad' }, down: { name: 'Slipping', I: ArrowDown, tone: 'text-bad' },
  back: { name: 'Building back', I: ArrowUp, tone: 'text-soft' }, new: { name: 'Too early to say', I: Clock, tone: 'text-soft' }, away: { name: 'Not lately', I: Clock, tone: 'text-soft' },
};
function Spark({ l }: { l: Lift }) {
  const s = l.points.map((p) => p.score), lo = Math.min(...s), hi = Math.max(...s), x = (i: number) => 4 + (i / Math.max(1, s.length - 1)) * 72, y = (v: number) => (hi === lo ? 14 : 24 - ((v - lo) / (hi - lo)) * 20);
  if (s.length < 2) return <span className="w-20 shrink-0 hidden min-[26rem]:block" />;
  return <svg viewBox="0 0 80 28" className="w-20 shrink-0 hidden min-[26rem]:block" aria-hidden="true"><polyline points={s.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="var(--mark)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /><circle cx={x(s.length - 1)} cy={y(s[s.length - 1])} r="3.2" fill="var(--mark)" /></svg>;
}
function LiftRow({ l }: { l: Lift }) {
  const { profile } = useStore(), [open, setOpen] = useState(false), e = exercise(l.id), s = STATE[l.state], last = l.points[l.points.length - 1], use = usualSlot(l.id);
  const best = l.points.filter((p) => !p.light).reduce((a, p) => (p.score >= a.score ? p : a), l.points[0]);
  return (
    <li><button className="w-full py-3 flex items-center gap-3 text-left" aria-expanded={open} onClick={() => setOpen(!open)}>
      <span className="flex-1 min-w-0"><span className="block font-semibold">{e.name}</span><span className={`flex items-center gap-1 text-[0.9375rem] font-medium whitespace-nowrap ${s.tone}`}><s.I size={16} strokeWidth={2.6} aria-hidden="true" />{s.name}{l.change !== null && Math.abs(l.change) >= 1 && ['up', 'steady', 'down', 'stalled'].includes(l.state) ? <span className="text-soft font-normal"> {l.change > 0 ? '+' : '−'}{Math.abs(l.change)}%</span> : null}</span></span>
      <Spark l={l} /><span className="text-right min-w-[5.5rem] pc:min-w-[6.5rem] max-w-[40%]">{setText(last.set, profile.bands)}</span><ChevronRight size={18} className={`text-soft shrink-0 transition-transform ${open ? 'rotate-90' : ''}`} aria-hidden="true" /></button>
      {open && <div className="pb-4 grid gap-2">
        <p>Your best is <b>{setText(best.set, profile.bands)}</b>, {niceDay(best.day).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase())}.{(l.state === 'stalled' || l.state === 'down') && ` Nothing better in the last ${many(l.since, 'session')}.`}</p>
        {l.fixes.length > 0 && <ul className="grid gap-1.5 list-disc pl-5">{l.fixes.map((f) => <li key={f}>{f}</li>)}</ul>}
        <p><b>Next time:</b> {adviceFor(l.id, use.lo, use.hi).why}</p>
        <button className="btn btn-sm justify-self-start" onClick={() => openPage('ex', l.id)}>Open {midName(e.name)}</button></div>}</li>
  );
}
export function Lifting() {
  const st = useStore(), p = st.profile, today = dayKey(), a = useMemo(() => analyse(st.training, p, today), [st, p, today]);
  const [by, setBy] = useState<'kg' | 'sets'>('kg'), [all, setAll] = useState(false);
  const { kind, reasons } = a.verdict, u = a.usual[by], until = p.lighterUntil && p.lighterUntil > today ? DAY_NAMES[fromKey(p.lighterUntil).getDay()] : '';
  const mode = kind === 'light' ? 'light' : p.holding ? 'hold' : 'build';
  const set = (m: string) => { const was = { lighterUntil: p.lighterUntil, holding: p.holding }; setProfile({ holding: m === 'hold' ? true : undefined, lighterUntil: m === 'light' ? addDays(today, 7) : kind === 'light' ? today : p.lighterUntil }); toast(m === 'light' ? `Lighter week on until ${DAY_NAMES[fromKey(addDays(today, 7)).getDay()]}` : m === 'hold' ? 'Weights will stay where they are' : 'Building up again', () => setProfile(was)); };
  const save = () => void saveFile(`wellness-sets-${today}.csv`, setsCsv(st.sessions, p), 'text/csv').catch((e: Error) => toast(e.message));
  if (!st.sessions.some((s) => s.status === 'done')) return <p>Finish a workout or two and this shows what’s going up, what’s stuck and when to back off. Tick each set as you do it, and tap how many reps you had left if you can.</p>;
  const shown = all ? a.lifts : a.lifts.slice(0, 8);
  const head = { light: 'This is a lighter week', early: 'Still getting to know you', deload: 'It might be time to back off', push: 'It’s working. Keep pushing', mixed: 'Some moving, some not', hold: 'Holding steady' }[kind];
  return (
    <div className="grid pc:grid-cols-2 gap-x-10 gap-y-9 items-start">
      <div className="grid gap-9 min-w-0">
        <section className="panel"><h2 className="wide text-[1.375rem] flex items-start gap-2">{kind === 'deload' && <TriangleAlert className="shrink-0 mt-0.5" size={22} aria-hidden="true" />}{head}</h2>
          <p className="mt-2">{kind === 'light' ? `Until ${until}: about half the sets and 10% less weight. Your real numbers are kept, and you go back to them afterwards.` : kind === 'early' ? 'Do a few exercises three times each and there’ll be something to go on.' : kind === 'deload' ? reasons.join(' ') : kind === 'hold' ? 'Suggested weights stay put. Good for busy spells, or when something else comes first.' : `${a.up} of your ${a.judged} regular lifts ${a.up === 1 ? 'is' : 'are'} going up${a.stuck ? `, and ${a.stuck} ${a.stuck === 1 ? 'has' : 'have'} stopped. Tap ${a.stuck === 1 ? 'it' : 'them'} for what to try` : ''}.`}</p>
          <div className="mt-4"><p className="font-medium mb-2">What are you doing at the moment?</p><Choice label="What are you doing at the moment?" value={mode} onChange={set} options={[{ id: 'build', name: 'Building up' }, { id: 'hold', name: 'Holding' }, { id: 'light', name: 'Lighter week' }]} /><p className="text-soft text-[0.9375rem] mt-2">This changes the weights and sets you’re given next time.</p></div></section>
        <section><h2 className="h-sec mb-1">Your lifts</h2><p className="text-soft">More weight or more reps both count. The percentage is over the last six weeks. Tap one for more.</p><ul className="rows border-y border-line mt-2">{shown.map((l) => <LiftRow key={l.id} l={l} />)}</ul>{a.lifts.length > 8 && <button className="btn btn-quiet btn-sm -ml-3" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${a.lifts.length}`}</button>}</section>
      </div>
      <div className="grid gap-9 min-w-0">
        <section><div className="mb-4"><Choice label="Measure" value={by} onChange={setBy} options={[{ id: 'kg', name: 'Weight lifted' }, { id: 'sets', name: 'Sets' }]} /></div>
          <Weeks label={by === 'kg' ? 'Weight times reps' : 'Finished sets'} data={a.weeks.map((w) => ({ w: w.w, v: w[by], pale: w.light }))} say={(v) => (by === 'kg' ? `${v.toLocaleString('en-GB')} kg` : many(v, 'set'))} />
          <p className="mt-1">{u === null ? 'Give it three weeks and this compares each one with your usual.' : Math.abs(u) <= 10 ? 'Last week was about your usual.' : u > 0 ? `Last week was ${u}% more than your usual${u > 30 ? '. That’s a big jump, so don’t add more on top' : ''}.` : `Last week was ${-u}% less than your usual.`}</p>{by === 'kg' && <p className="text-soft text-[0.9375rem] mt-1">Bands and bodyweight have no weight to count, so compare sets if you use them a lot.</p>}</section>
        <section><h2 className="h-sec mb-1">How this is worked out</h2>
          <details><summary className="min-h-11 flex items-center text-link">What counts as going up?</summary><p>Your best set each time, weighing up weight and reps together. <b>Going up</b> means more weight or a stronger set in one of your last two sessions. <b>Stalled</b> is three or more sessions and two weeks without one. <b>Slipping</b> is two sessions in a row more than 5% under your best. Lighter weeks are left out. In <a target="_blank" rel="noreferrer" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9528903/">an 8-week trial</a>, adding reps built much the same muscle as adding weight.</p></details>
          <details><summary className="min-h-11 flex items-center text-link">Do lighter weeks work?</summary><p>Nobody’s sure. In <a target="_blank" rel="noreferrer" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10809978/">a 9-week trial</a>, people who took a whole week off halfway grew just as much muscle but gained a bit less strength. So this only suggests one after six full weeks in a row, or when several lifts stop together. If you feel good, carry on.</p></details></section>
        <section><h2 className="h-sec">Take it with you</h2><p className="text-soft mt-1 mb-3">Every set you’ve logged, for Excel or Google Sheets.</p><button className="btn btn-sm" onClick={save}>Save as a spreadsheet file</button></section>
      </div>
    </div>
  );
}

/** The last four weeks, split by what it was for. */
function BySubject() {
  const st = useStore(), from = addDays(dayKey(), -27), l = st.list('study').filter((s) => s.day >= from), subjects = st.list('subject');
  const rows = subjects.map((s) => ({ s, m: Math.round(l.filter((x) => x.subject === s.id).reduce((a, x) => a + x.secs, 0) / 60), n: l.filter((x) => x.subject === s.id && x.mins), })).filter((x) => x.m > 0).sort((a, b) => b.m - a.m), max = rows[0]?.m ?? 1;
  if (!rows.length) return null;
  return <div className="mt-6"><h3 className="font-semibold mb-2">By subject</h3><ul className="grid gap-3">{rows.map(({ s, m, n }) => <li key={s.id}><span className="flex justify-between gap-3"><span className="min-w-0"><Tag s={s} /></span><span className="text-soft shrink-0">{hm(m)}{n.length >= 3 ? `, ${n.filter((x) => !x.early).length} of ${n.length} blocks finished` : ''}</span></span><span className="block h-2.5 rounded-full bg-sunk mt-1 overflow-hidden" aria-hidden="true"><span className="block h-full rounded-full" style={{ width: `${(m / max) * 100}%`, background: 'var(--mark)' }} /></span></li>)}</ul></div>;
}
/** A year of studying, a square a day. */
function YearMap() {
  const st = useStore(), h = useMemo(() => heatmap(st.list('study'), dayKey()), [st]), box = useRef<HTMLDivElement>(null), FADE = [0, 0.3, 0.5, 0.75, 1];
  useEffect(() => { if (box.current) box.current.scrollLeft = box.current.scrollWidth; }, []);
  const month = (w: (typeof h.weeks)[number], i: number) => { const d = fromKey(w[0].day), was = i ? fromKey(h.weeks[i - 1][0].day) : null; return !was || d.getMonth() !== was.getMonth() ? d.toLocaleDateString('en-GB', { month: 'short' }) : ''; };
  return <figure className="mt-8"><figcaption className="mb-2"><span className="h-sec block">Your year</span><span className="text-soft">{h.days} day{h.days === 1 ? '' : 's'} with some studying in the last year.{h.best > 1 ? ` The longest run was ${h.best} in a row${h.run > 1 ? `, and you’re on ${h.run} now` : ''}.` : ''}</span></figcaption>
    <div ref={box} className="overflow-x-auto pb-1" tabIndex={0} role="img" aria-label={`Studying by day over the last year: ${h.days} days in all, longest run ${h.best}`}><div className="inline-grid grid-flow-col auto-cols-[0.75rem] gap-[3px]">{h.weeks.map((w, i) => <div key={w[0].day} className="grid grid-rows-[1rem_repeat(7,0.75rem)] gap-[3px] min-w-0"><span className="text-soft text-[0.75rem] leading-none whitespace-nowrap w-0">{i < h.weeks.length - 2 ? month(w, i) : ''}</span>{w.map((d) => <span key={d.day} title={`${niceDay(d.day)}: ${hm(d.mins)}`} className="rounded-[2px] block relative overflow-hidden bg-sunk">{d.level > 0 && <span className="absolute inset-0" style={{ background: 'var(--mark)', opacity: FADE[d.level] }} />}</span>)}</div>)}</div></div>
    <p className="flex items-center gap-1.5 text-soft text-[0.875rem] mt-1.5">Less{FADE.map((f, i) => <span key={i} className="size-3 rounded-[2px] bg-sunk relative overflow-hidden" aria-hidden="true">{f > 0 && <span className="absolute inset-0" style={{ background: 'var(--mark)', opacity: f }} />}</span>)}More, up to two hours a day</p></figure>;
}
export function Studying({ go }: { go: (r: string) => void }) {
  const st = useStore(), today = dayKey(), f = useMemo(() => focus(st.list('study'), today), [st, today]);
  if (!st.list('study').length) return <div><p className="mb-4">Your focus time shows up here once you’ve done a block or two.</p><button className="btn btn-go" onClick={() => go('/study')}>Start one</button></div>;
  const pct = f.seen.of ? Math.round((f.seen.done / f.seen.of) * 100) : null;
  const facts: [string, string][] = [['Focus time', hm(f.mins)], ['Blocks', String(f.blocks)], ['Usual block', hm(f.average)], ['Longest', hm(f.longest)]];
  return (
    <div className="grid pc:grid-cols-2 gap-x-10 gap-y-9 items-start">
      <section className="min-w-0"><Weeks label="Focus time" data={f.weeks.map((w) => ({ w: w.w, v: w.mins }))} say={hm} /><YearMap /></section>
      <div className="grid gap-9 min-w-0">
        {f.next && <section className="panel"><h2 className="wide text-[1.375rem]">{f.next.to > f.next.from ? `Try ${f.next.to} minutes` : `Drop to ${f.next.to} minutes`}</h2><p className="mt-2 mb-3">{f.next.why}</p><button className="btn btn-go" onClick={() => go(`/study?mins=${f.next!.to}`)}>Set up {f.next.to} minutes</button></section>}
        <section><h2 className="h-sec mb-2">The last four weeks</h2><dl className="grid grid-cols-2 gap-x-6 border-y border-line">{facts.map(([k, v]) => <div key={k} className="py-2.5"><dt className="text-soft text-[0.9375rem]">{k}</dt><dd className="num text-[1.25rem]">{v}</dd></div>)}</dl>
          <ul className="grid gap-2 mt-4">
            {pct !== null && f.seen.of >= 3 && <li>You saw <b>{f.seen.done} of {f.seen.of}</b> blocks through to the end.</li>}
            {f.deep.blocks > 0 && <li><b>{hm(f.deep.mins)}</b> of it was deep focus, and you drifted {f.deep.strays === 0 ? 'not once' : f.deep.strays === 1 ? 'once' : f.deep.strays === 2 ? 'twice' : `${f.deep.strays} times`}{f.deep.strays > 0 && f.deep.mins >= 60 ? `, about ${Math.round((f.deep.strays / (f.deep.mins / 60)) * 10) / 10} an hour` : ''}.</li>}
            {f.best ? <li>You’re best at finishing blocks in the <b>{f.best.name}</b>: {f.best.done} of {f.best.of}. Put the hard stuff there.</li> : f.most && <li>Most of it happens in the <b>{f.most}</b>.</li>}
          </ul>
          <BySubject />
          {f.deep.blocks === 0 && f.blocks > 2 && <p className="text-soft mt-3">Deep focus holds back everything you haven’t approved. Choose it when you start a block.</p>}</section>
      </div>
    </div>
  );
}
