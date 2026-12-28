import { BookOpen, ChevronRight, Headphones, Moon, NotebookPen, Sparkles, Wind } from 'lucide-react';
import { useEffect } from 'react';
import { mindName } from '../core/breath';
import { chainMins } from '../core/chain';
import { addDays, dayKey, DAY_NAMES, daysBetween, fromKey, niceDay } from '../core/dates';
import { FACES, lowSpell, report, suggest } from '../core/mind';
import { upcomingExams } from '../core/revise';
import { chains, dueNow, intentionToday, leftOver, moodNow, nextSlot, programmeNow, setMoodNow } from '../app/mind';
import { put, useStore } from '../app/store';
import { arrows, Page, Switch } from './bits';
import { Back, hm } from './Plan';
import { MindDial } from './Reminders';

type Go = (r: string) => void;
/** Five faces. Words underneath, because faces mean different things to different people. */
export function MoodFaces({ value, onChange, label = 'How you feel' }: { value?: number; onChange: (v: number) => void; label?: string }) {
  return <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={label} onKeyDown={arrows}>{FACES.map((f, i) => <button key={f.v} type="button" role="radio" aria-checked={value === f.v} tabIndex={value === f.v || (value === undefined && !i) ? 0 : -1} className="grid justify-items-center gap-0.5 rounded-lg py-2 min-h-[4.25rem] border-[1.5px]" style={value === f.v ? { background: '#e9edef', color: '#23282c', borderColor: '#e9edef', fontWeight: 700 } : { borderColor: 'var(--control)' }} onClick={() => onChange(f.v)}><span className="text-[1.625rem] leading-none" aria-hidden="true">{f.face}</span><span className="text-[0.875rem]">{f.name}</span></button>)}</div>;
}
/** Said once, quietly, when it's been a rough patch or a rough moment. Never a pop-up. */
export const Kind = ({ long }: { long?: boolean }) => <p className="text-[0.9375rem]">{long ? 'It’s been a rough few days by the look of it. ' : ''}If it’s more than a bad day, telling someone helps: a friend, your GP, or Samaritans on <a href="tel:116123">116 123</a>, free at any hour in the UK and Ireland. If you’re in danger now, call 999.</p>;

export function MindHome({ go }: { go: Go }) {
  const st = useStore(), today = dayKey(), now = new Date(), mood = moodNow(), moods = st.list('mood'), exam = upcomingExams(st.list('exam'), today)[0], slot = nextSlot(), studied = Math.round(st.list('study').filter((s) => s.day === today).reduce((a, s) => a + s.secs, 0) / 60);
  const subject = slot ? st.get('subject', slot.subject)?.name : undefined, mins = slot ? Number(slot.time.slice(0, 2)) * 60 + Number(slot.time.slice(3)) - now.getHours() * 60 - now.getMinutes() : 0;
  const idea = suggest({ mood: mood?.v, hour: now.getHours(), due: dueNow().length, examIn: exam ? daysBetween(today, exam.day) : null, studied, left: leftOver()[0]?.task, trained: st.sessions.some((s) => s.day === today && s.status === 'done'), slot: slot && subject && mins < 60 ? { name: subject, mins: slot.mins } : null });
  const r = report(st.list('study'), st.list('mind'), moods, today), aim = intentionToday(), p = programmeNow(), low = lowSpell(moods, today), next = p && !p.today && p.done < p.p.days.length ? p.p.days[p.done] : null, mine = chains();
  const tiles = [['Focus', 'Study and deep work', '/study', BookOpen], ['Breathe', 'Guided breathing', '/breathe', Wind], ['Meditate', 'Guided sessions', '/meditate', Sparkles], ['Sleep', 'Your night routine', '/sleep', Moon], ['Sounds', 'Music and places', '/sounds', Headphones], ['Journal', 'Thoughts and reflection', '/journal', NotebookPen]] as const;
  return (
    <div>
      <header className="floor flecked px-4 pc:px-8 pt-5 pb-5"><div className="max-w-6xl pc:grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-12 items-center"><div><h1 className="h-page">Mind</h1><p className="text-soft mt-1 mb-3 pc:mb-0">{mood ? 'Changed since? Tap again.' : 'How are you feeling right now?'}</p></div><MoodFaces value={mood?.v} onChange={setMoodNow} label="How are you feeling right now?" /></div></header>
      <div className="px-4 pc:px-8 py-5 max-w-6xl grid pc:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-x-10 gap-y-7 items-start">
        <div className="grid gap-7 min-w-0 [&>*]:min-w-0">
          <section className="panel" aria-live="polite"><p className="text-soft">Suggested for you</p><h2 className="wide text-[1.5rem] mt-0.5">{idea.title}</h2><p className="mt-1.5 mb-4">{idea.about}</p><button className="btn btn-go w-full" onClick={() => go(idea.route)}>{idea.cta}</button>{(mood?.v === 1 || low) && <div className="mt-4 pt-3 border-t border-line"><Kind long={low} /></div>}</section>
          <nav aria-label="Mind"><ul className="grid grid-cols-2 sm:grid-cols-3 gap-2">{tiles.map(([n, about, to, I]) => <li key={to}><button className="w-full h-full text-left rounded-lg border-[1.5px] border-[var(--control)] p-3 min-h-[5.5rem]" onClick={() => go(to)}><I size={22} aria-hidden="true" className="mb-1.5" /><span className="block font-semibold">{n}</span><span className="block text-soft text-[0.9375rem] leading-snug">{about}</span></button></li>)}</ul></nav>
          <section><div className="flex items-center justify-between"><h2 className="h-sec">Routines</h2><button className="btn btn-quiet btn-sm -mr-3" onClick={() => go('/routines')}>All of them</button></div><p className="text-soft mb-1">Several things one after another, moving on by themselves.</p><ul className="rows border-y border-line">{mine.slice(0, 3).map((c) => <li key={c.id}><button className="w-full text-left py-3 flex items-center gap-3" onClick={() => go(`/routine/${c.id}`)}><span className="flex-1 min-w-0"><span className="block font-semibold">{c.name}</span><span className="block text-soft text-[0.9375rem] truncate">{c.steps.map((s) => s.name ?? s.kind).join(', ')}</span></span><span className="text-soft shrink-0">{chainMins(c)} min</span><ChevronRight size={18} aria-hidden="true" className="text-soft shrink-0" /></button></li>)}</ul></section>
        </div>
        <aside className="grid gap-7 min-w-0 [&>*]:min-w-0">
          <section><div className="flex items-center justify-between"><h2 className="h-sec">This week</h2><button className="btn btn-quiet btn-sm -mr-3" onClick={() => go('/mind/report')}>Your report</button></div><dl className="grid grid-cols-3 border-y border-line">{[['Focused', hm(r.focus)], ['Mindful', hm(r.mindful)], ['Check-ins', `${r.checkins}/7`]].map(([k, v]) => <div key={k} className="py-2.5"><dt className="text-soft text-[0.9375rem]">{k}</dt><dd className="num text-[1.1875rem]">{v}</dd></div>)}</dl></section>
          <section><h2 className="h-sec mb-1">One thing for today</h2>{aim ? <label className="flex items-center justify-between gap-4 py-1"><span className={`break-words min-w-0 ${aim.done ? 'line-through text-soft' : ''}`}>{aim.text}</span><Switch label="Done it" on={!!aim.done} onChange={(done) => { const { id, updatedAt: _u, ...x } = aim; put(id, 'journal', { ...x, done }); }} /></label> : <><p className="text-soft mb-2">What would make today feel worthwhile?</p><button className="btn btn-sm" onClick={() => go('/journal?new=intention')}>Pick it</button></>}</section>
          {p && <section><h2 className="h-sec">{p.p.name}</h2><p className="mt-1 mb-2">{next ? `Day ${p.done + 1} of ${p.p.days.length}: ${mindName(next.id).toLowerCase()}.` : p.today ? 'Today’s is done.' : 'You’ve done every day of it.'}</p>{next && <button className="btn btn-sm" onClick={() => go(`/breathe/${next.id}?mins=${next.mins}&prog=${p.p.id}`)}>Start, {next.mins} min</button>}</section>}
          <MindDial short />
          {exam && <section><h2 className="h-sec">Coming up</h2><button className="w-full text-left mt-1" onClick={() => go('/study/plan')}><span className="block font-medium">{st.get('subject', exam.subject)?.name}, {exam.name}</span><span className="text-soft">{niceDay(exam.day)}, {daysBetween(today, exam.day)} day{daysBetween(today, exam.day) === 1 ? '' : 's'} to go</span></button></section>}
        </aside>
      </div>
    </div>
  );
}

const Change = ({ now, was, say }: { now: number; was: number; say: (v: number) => string }) => (!was && !now ? null : <span className="block text-soft text-[0.9375rem]">{now === was ? 'Same as the week before' : `${say(Math.abs(now - was))} ${now > was ? 'more' : 'less'} than the week before`}</span>);
/** Seven days of focus, breathing and mood, and which patterns show up in them. */
export function MindReport({ go }: { go: Go }) {
  const st = useStore(), today = dayKey(), moods = st.list('mood'), r = report(st.list('study'), st.list('mind'), moods, today), max = Math.max(30, ...r.days.map((d) => d.mins));
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const byDay = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13)).map((d) => { const l = moods.filter((m) => m.day === d); return { d, v: l.length ? l.reduce((a, m) => a + m.v, 0) / l.length : null }; });
  return (
    <Page title="Your Mind report" back={<Back to="/mind" name="Mind" go={go} />} aside={<span className="text-soft">Last 7 days</span>}>
      <div className="grid pc:grid-cols-2 gap-x-12 gap-y-9 items-start">
        <div className="grid gap-9 min-w-0 [&>*]:min-w-0">
          <dl className="grid grid-cols-2 gap-x-6 border-y border-line"><div className="py-3"><dt className="text-soft">Focus time</dt><dd><span className="wide text-[1.625rem]">{hm(r.focus)}</span><Change now={r.focus} was={r.focusWas} say={hm} /></dd></div><div className="py-3"><dt className="text-soft">Mindful minutes</dt><dd><span className="wide text-[1.625rem]">{hm(r.mindful)}</span><Change now={r.mindful} was={r.mindfulWas} say={hm} /></dd></div></dl>
          <section><h2 className="h-sec mb-3">Focus by day</h2><ul className="grid grid-cols-7 gap-2">{r.days.map((d) => <li key={d.day} className="grid gap-1 text-center"><span className="text-soft text-[0.8125rem] h-5">{d.mins || ''}</span><span className="h-28 flex items-end border-b border-[var(--control)]" aria-hidden="true"><span className="w-full rounded-t-[4px]" style={{ height: d.mins ? `${Math.max(4, (d.mins / max) * 100)}%` : 0, background: 'var(--mark)' }} /></span><span className={`text-sm ${d.day === today ? 'font-bold' : 'text-soft'}`}>{DAY_NAMES[fromKey(d.day).getDay()]}<span className="sr-only">: {d.mins} minutes</span></span></li>)}</ul></section>
          {r.insight && <section className="panel"><h2 className="h-sec">A pattern in your log</h2><p className="mt-1.5">{r.insight}</p></section>}
        </div>
        <div className="grid gap-9 min-w-0 [&>*]:min-w-0">
          <section><h2 className="h-sec mb-1">Blocks seen through, by sound</h2>{r.sounds.length ? <><ul className="grid gap-3 mt-3">{r.sounds.map((s) => <li key={s.name}><span className="flex justify-between gap-3"><span className="font-medium min-w-0 truncate">{s.name}</span><span className="text-soft shrink-0">{s.done} of {s.of}, <b className="text-ink">{s.pct}%</b></span></span><span className="block h-3 rounded-full bg-sunk mt-1 overflow-hidden" aria-hidden="true"><span className="block h-full rounded-full bg-link" style={{ width: `${s.pct}%` }} /></span>{(s.up > 0 || s.down > 0) && <span className="text-soft text-[0.9375rem]">You said it helped {s.up} time{s.up === 1 ? '' : 's'}{s.down ? `, and didn’t ${s.down}` : ''}.</span>}</li>)}</ul><p className="text-soft text-[0.9375rem] mt-3">Over the last 90 days, for sounds you’ve used at least five times. It shows what tends to go together for you. It can’t say one caused the other.</p></> : <p className="text-soft">Use the same sound for five or more blocks and it’ll be compared here, silence included.</p>}</section>
          <section><h2 className="h-sec">Mood</h2>{r.mood ? <><p className="mt-1 mb-3">You’ve averaged <b>{r.mood} out of 5</b> over {r.checkins} day{r.checkins === 1 ? '' : 's'}{r.moodWas ? `, and ${r.moodWas} the week before` : ''}.</p><ul className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1 h-24 items-end" aria-label="Mood over the last two weeks">{byDay.map((x) => <li key={x.d} className="h-full flex items-end" title={x.v ? `${niceDay(x.d)}: ${FACES[Math.round(x.v) - 1].name}` : `${niceDay(x.d)}: no check-in`}><span className="sr-only">{niceDay(x.d)}: {x.v ? FACES[Math.round(x.v) - 1].name : 'no check-in'}</span><span className="w-full rounded-t-[3px]" style={x.v ? { height: `${x.v * 20}%`, background: 'var(--mark)' } : { height: 2, background: 'var(--line)' }} /></li>)}</ul></> : <p className="text-soft mt-1">Check in on the Mind screen and it adds up here.</p>}
            {r.lifted && <p className="mt-3">You felt better after <b>{r.lifted.up} of {r.lifted.of}</b> breathing and meditation sessions.</p>}{lowSpell(moods, today) && <div className="mt-3"><Kind long /></div>}</section>
          <div className="grid gap-2"><button className="btn" onClick={() => go('/progress/studying')}>Studying, week by week</button><button className="btn" onClick={() => go('/sleep')}>Sleep</button><button className="btn" onClick={() => go('/review')}>Your whole week, all together</button></div>
        </div>
      </div>
    </Page>
  );
}
