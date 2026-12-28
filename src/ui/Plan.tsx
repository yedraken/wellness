import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { addDays, dayKey, daysBetween, niceDay } from '../core/dates';
import { COLOURS, countdown, DEFAULT_TABLE, dueTopics, examPlan, HOWS, subjectProgress, upcomingExams, type How, type Slot } from '../core/revise';
import type { Subject, Topic } from '../core/types';
import { addSubject, addTopics, dropSubject, editSubject, reviewTopic, slots } from '../app/mind';
import { put, remove, restore, setProfile, uid, useStore } from '../app/store';
import { DayPicker, NumField, Page, Sheet, Switch, toast } from './bits';
import { Time } from './Reminders';

export const hm = (m: number) => { const x = Math.round(m); return x < 60 ? `${x} min` : `${Math.floor(x / 60)} h${x % 60 ? ` ${x % 60} min` : ''}`; };
export const Back = ({ to, name, go }: { to: string; name: string; go: (r: string) => void }) => <button type="button" className="btn btn-quiet btn-sm -ml-3 mb-1" onClick={() => go(to)}><ArrowLeft size={19} aria-hidden="true" />{name}</button>;
export const Tag = ({ s }: { s?: Pick<Subject, 'colour' | 'name'> }) => (s ? <span className="inline-flex items-center gap-1.5 min-w-0"><span className="size-3 rounded-[3px] shrink-0 border border-[var(--control)]" style={{ background: s.colour }} aria-hidden="true" /><span className="truncate">{s.name}</span></span> : null);
export const Bar = ({ v, of, label }: { v: number; of: number; label: string }) => <div className="h-2.5 rounded-full bg-sunk overflow-hidden" role="progressbar" aria-label={label} aria-valuenow={Math.min(v, of)} aria-valuemin={0} aria-valuemax={of}><div className="h-full rounded-full bg-link" style={{ width: `${Math.min(100, (v / of) * 100)}%` }} /></div>;

/** Subjects, exams and the week: everything you set up once and then leave alone. */
export function StudyPlan({ go }: { go: (r: string) => void }) {
  const st = useStore(), today = dayKey(), subjects = st.list('subject'), exams = upcomingExams(st.list('exam'), today), topics = st.list('topic'), study = st.list('study'), t = st.profile.timetable;
  const [name, setName] = useState(''), [edit, setEdit] = useState<string | null>(null), [exam, setExam] = useState(false);
  const add = () => { if (!name.trim()) return; addSubject(name); setName(''); };
  const set = (x: Partial<typeof DEFAULT_TABLE>) => setProfile({ timetable: { ...DEFAULT_TABLE, ...t, ...x } });
  const week = slots(), days = [...new Set(week.map((s) => s.day))];
  const cur = edit ? subjects.find((s) => s.id === edit) : undefined;
  return (
    <Page title="Plan your studying" back={<Back to="/study" name="Focus" go={go} />}>
      <div className="grid pc:grid-cols-2 gap-x-12 gap-y-9 items-start">
        <div className="grid gap-9 min-w-0">
          <section><h2 className="h-sec">Subjects</h2><p className="text-soft mb-3">Or projects, or anything you want to keep separate time for.</p>
            {subjects.length > 0 && <ul className="rows border-y border-line mb-3">{subjects.map((s) => { const p = subjectProgress(s.id, s, study, today), of = s.weekly ?? s.daily; return <li key={s.id}><button className="w-full text-left py-3 grid gap-1.5" onClick={() => setEdit(s.id)}><span className="flex items-baseline justify-between gap-3"><span className="font-semibold min-w-0"><Tag s={s} /></span><span className="text-soft shrink-0">{s.weekly ? `${hm(p.week)} of ${hm(s.weekly)} this week` : s.daily ? `${hm(p.today)} of ${hm(s.daily)} today` : `${hm(p.week)} this week`}</span></span>{of ? <Bar v={s.weekly ? p.week : p.today} of={of} label={`${s.name} goal`} /> : null}</button></li>; })}</ul>}
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}><input className="field flex-1 min-w-0" aria-label="Name of the subject" placeholder="Biology" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /><button className="btn" disabled={!name.trim()}>Add</button></form></section>
          <section><div className="flex items-center justify-between"><h2 className="h-sec">Exams and deadlines</h2><button className="btn btn-sm" disabled={!subjects.length} onClick={() => setExam(true)}><Plus size={17} aria-hidden="true" />Add</button></div>
            {!subjects.length && <p className="text-soft mt-1">Add a subject first, then put its exam dates in here.</p>}
            <ul className="grid gap-4 mt-3">{exams.map((e) => { const s = subjects.find((x) => x.id === e.subject), p = examPlan(e, topics, today); return (
              <li key={e.id} className="panel"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-semibold"><Tag s={s} /></h3><p className="text-soft">{e.name}, {niceDay(e.day, today)}</p></div><p className="wide text-[1.375rem] shrink-0">{countdown(p.days)}</p></div>
                {p.stages.length > 0 && <ol className="mt-3 grid gap-2.5">{p.stages.map((g) => <li key={g.id} className="grid grid-cols-[5.5rem_1fr] gap-3"><span className="text-soft text-[0.9375rem]">{g.from === g.to ? niceDay(g.from, today) : g.from === today ? `Until ${niceDay(g.to, today).replace(/^[A-Z][a-z]+day$/, (x) => x.toLowerCase())}` : `From ${niceDay(g.from, today).replace(/^(Tomorrow)$/, 'tomorrow')}`}</span><span><span className="font-medium">{g.name}</span><span className="block text-soft text-[0.9375rem]">{g.what}</span></span></li>)}</ol>}
                {p.left > 0 && p.days > 1 && <p className="mt-3">{p.tight ? `${p.left} topics is a lot for the time left. Pick the ones worth the most marks and let the rest go.` : `About ${p.perWeek} new topic${p.perWeek === 1 ? '' : 's'} a week gets you through them all.`}</p>}
                <button className="btn btn-quiet btn-sm -ml-3 mt-1" onClick={() => { remove(e.id); toast('Exam removed', () => restore(e.id)); }}>Remove</button></li>); })}</ul></section>
        </div>
        <section className="min-w-0"><div className="flex items-center justify-between gap-4"><div><h2 className="h-sec">Your timetable</h2><p className="text-soft">Shares out the week by your goals, and leans towards whichever exam’s closest.</p></div><Switch label="Your timetable" on={!!t?.on} onChange={(on) => { if (on && !subjects.length) { toast('Add a subject first'); return; } set({ on }); }} /></div>
          {t?.on && <div className="mt-4 grid gap-4">
            <DayPicker label="Study days" days={t.days} onChange={(d) => (d.length ? set({ days: d }) : toast('Keep at least one day'))} />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3"><label className="text-soft">Start at<Time label="Start at" value={t.time} onChange={(time) => set({ time })} /></label><label className="text-soft">Minutes a day<NumField className="field mt-0 text-ink" value={t.mins} min={5} max={480} onChange={(v) => v && set({ mins: Math.round(v) })} /></label><label className="text-soft">Each block<select className="field text-ink" value={t.block} onChange={(e) => set({ block: Number(e.target.value) })}>{[15, 25, 50].map((n) => <option key={n} value={n}>{n} min</option>)}</select></label></div>
            <Week days={days} slots={week} subjects={subjects} topics={topics} />
            <p className="text-soft text-[0.9375rem]">Missed one? Nothing piles up. Tomorrow’s stays as it is.</p></div>}
          <div className="mt-6"><button className="btn w-full" onClick={() => go('/study/topics')}>Topics and spaced revision</button></div>
        </section>
      </div>
      {cur && <Sheet title={cur.name} onClose={() => setEdit(null)}><div className="grid gap-5">
        <label>Name<input className="field mt-1" value={cur.name} maxLength={40} onChange={(e) => editSubject(cur.id, { name: e.target.value })} /></label>
        <div><p className="mb-2">Colour</p><div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Colour">{COLOURS.map((c, i) => <button key={c} type="button" role="radio" aria-checked={c === cur.colour} aria-label={['Blue', 'Red', 'Green', 'Yellow', 'Purple', 'Orange', 'Teal', 'Pink'][i]} className="size-11 rounded-lg border-2" style={{ background: c, borderColor: c === cur.colour ? 'var(--ink)' : 'transparent', boxShadow: c === cur.colour ? 'inset 0 0 0 3px var(--ground)' : undefined }} onClick={() => editSubject(cur.id, { colour: c })} />)}</div></div>
        <div className="grid grid-cols-2 gap-3"><label>Minutes a week<NumField className="field mt-1" value={cur.weekly} max={5000} placeholder="None" onChange={(v) => editSubject(cur.id, { weekly: v ? Math.round(v) : undefined })} /></label><label>Minutes a day<NumField className="field mt-1" value={cur.daily} max={960} placeholder="None" onChange={(v) => editSubject(cur.id, { daily: v ? Math.round(v) : undefined })} /></label></div>
        <p className="text-soft">Goals are for you to aim at. Nothing happens if you miss them.</p>
        <button className="btn btn-bad" onClick={() => { const undo = dropSubject(cur.id); setEdit(null); toast(`${cur.name} removed. What you’ve studied is kept`, undo); }}>Remove this subject</button></div></Sheet>}
      {exam && <AddExam subjects={subjects} onClose={() => setExam(false)} />}
    </Page>
  );
}
function Week({ days, slots: l, subjects, topics }: { days: string[]; slots: Slot[]; subjects: (Subject & { id: string })[]; topics: (Topic & { id: string })[] }) {
  if (!days.length) return <p className="text-soft">Nothing to plan yet.</p>;
  return <ul className="rows border-y border-line">{days.map((d) => <li key={d} className="py-2.5 grid grid-cols-[5.5rem_1fr] gap-3"><span className="font-medium">{niceDay(d).replace(/,? \d+ \w+$/, '')}</span><ul className="grid gap-1.5 min-w-0">{l.filter((s) => s.day === d).map((s) => { const q = topics.find((x) => x.id === s.topic); return <li key={s.n} className={`flex gap-3 min-w-0 ${s.done ? 'text-soft line-through' : ''}`}><span className="num shrink-0 w-12">{s.time}</span><span className="min-w-0"><Tag s={subjects.find((x) => x.id === s.subject)} />{q && <span className="block text-soft text-[0.9375rem] truncate">{q.name}</span>}</span></li>; })}</ul></li>)}</ul>;
}
function AddExam({ subjects, onClose }: { subjects: (Subject & { id: string })[]; onClose: () => void }) {
  const [subject, setSubject] = useState(subjects[0]?.id ?? ''), [name, setName] = useState(''), [day, setDay] = useState(addDays(dayKey(), 28)), [topics, setTopics] = useState('');
  return <Sheet title="Add an exam or deadline" onClose={onClose}><form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (day < dayKey()) { toast('Pick a day that’s still to come'); return; } put(uid(), 'exam', { subject, name: name.trim() || 'Exam', day }); const n = addTopics(topics, subject).length; onClose(); toast(n ? `Added, with ${n} topic${n === 1 ? '' : 's'} to get through` : 'Added'); }}>
    <label>Subject<select className="field mt-1" value={subject} onChange={(e) => setSubject(e.target.value)}>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
    <label>What is it?<input className="field mt-1" value={name} maxLength={60} placeholder="Paper 1" onChange={(e) => setName(e.target.value)} /></label>
    <label>When?<input type="date" className="field mt-1" value={day} min={dayKey()} onChange={(e) => e.target.value && setDay(e.target.value)} /></label>
    <label>Topics to cover, one on each line. Optional<textarea className="field mt-1 !min-h-28 py-2" value={topics} maxLength={4000} placeholder={'Cell structure\nOsmosis\nEnzymes'} onChange={(e) => setTopics(e.target.value)} /></label>
    <button className="btn btn-go">Add it</button></form></Sheet>;
}

/** Things to learn, and when each is due another look. */
export function Topics({ go }: { go: (r: string) => void }) {
  const st = useStore(), today = dayKey(), all = st.list('topic'), subjects = st.list('subject'), due = dueTopics(all, today);
  const later = all.filter((t) => t.due && t.due > today).sort((a, b) => (a.due! < b.due! ? -1 : 1)), fresh = all.filter((t) => !t.last).sort((a, b) => a.updatedAt - b.updatedAt);
  const [open, setOpen] = useState<string | null>(null), [text, setText] = useState(''), [subject, setSubject] = useState(''), [more, setMore] = useState(false);
  const row = (t: (typeof all)[number], side: string) => <li key={t.id} className="flex items-center gap-2"><button className="flex-1 min-w-0 text-left py-2.5" onClick={() => setOpen(t.id)}><span className="block font-medium break-words">{t.name}</span><span className="flex gap-2 text-soft text-[0.9375rem] min-w-0">{t.subject && <Tag s={subjects.find((s) => s.id === t.subject)} />}<span className="shrink-0">{side}</span></span></button><button className="icon-btn" aria-label={`Delete ${t.name}`} onClick={() => { remove(t.id); toast('Topic deleted', () => restore(t.id)); }}><Trash2 size={18} /></button></li>;
  const late = (t: (typeof all)[number]) => { const n = daysBetween(t.due!, today); return n ? `${n} day${n === 1 ? '' : 's'} late, and that’s fine` : 'Due today'; };
  return (
    <Page title="Topics" back={<Back to="/study" name="Focus" go={go} />}>
      <div className="grid pc:grid-cols-2 gap-x-12 gap-y-9 items-start">
        <section className="min-w-0"><h2 className="wide text-[1.375rem]">{due.length ? `${due.length} to go over` : 'Nothing due today'}</h2><p className="text-soft mt-1 mb-3">{all.length ? 'Looking again just as you start to forget is what makes things stick. The gaps get longer each time: a day, 3 days, a week, a fortnight, a month, two months.' : 'Add what you’re learning. Once you’ve gone over something, it comes back a day later, then after longer and longer gaps.'}</p>
          {due.length > 0 && <ul className="rows border-y border-line">{due.map((t) => row(t, late(t)))}</ul>}
          {later.length > 0 && <><h3 className="h-sec mt-7 mb-1">Coming back round</h3><ul className="rows border-y border-line">{later.slice(0, more ? 200 : 6).map((t) => row(t, niceDay(t.due!)))}</ul>{later.length > 6 && <button className="btn btn-quiet btn-sm -ml-3" onClick={() => setMore(!more)}>{more ? 'Show fewer' : `Show all ${later.length}`}</button>}</>}</section>
        <section className="min-w-0"><h2 className="h-sec mb-2">Add topics</h2><form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); const n = addTopics(text, subject || undefined).length; if (n) { setText(''); toast(`${n} added`); } }}>{subjects.length > 0 && <label>Subject<select className="field mt-1" value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">None</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}<label>One on each line<textarea className="field mt-1 !min-h-24 py-2" value={text} maxLength={4000} onChange={(e) => setText(e.target.value)} /></label><button className="btn" disabled={!text.trim()}>Add</button></form>
          {fresh.length > 0 && <><h3 className="h-sec mt-7">Not started</h3><p className="text-soft mb-1">Tap one when you’ve been over it for the first time.</p><ul className="rows border-y border-line">{fresh.map((t) => row(t, 'New'))}</ul></>}</section>
      </div>
      {open && all.some((t) => t.id === open) && <GoOver id={open} onClose={() => setOpen(null)} />}
    </Page>
  );
}
/** Active recall: get it out of your head before you look at it. */
export function GoOver({ id, onClose }: { id: string; onClose: () => void }) {
  const st = useStore(), t = st.get('topic', id), past = st.list('recall').filter((r) => r.topic === id).sort((a, b) => b.at - a.at)[0];
  const [text, setText] = useState(''), [show, setShow] = useState(false);
  if (!t) return null;
  const done = (how: How) => { if (text.trim()) put(uid(), 'recall', { day: dayKey(), at: Date.now(), text: text.trim(), topic: id, ...(t.subject ? { subject: t.subject } : {}) }); const due = reviewTopic(id, how); onClose(); toast(`Back again ${niceDay(due!).replace(/^T/, 't')}`); };
  return <Sheet title={t.name} onClose={onClose}>
    <p className="mb-3">Without looking: what do you remember? Say it out loud or write it here, then open your notes and see what you missed.</p>
    <label><span className="sr-only">What you remember</span><textarea className="field !min-h-32 py-2" value={text} maxLength={6000} onChange={(e) => setText(e.target.value)} placeholder="Everything you can think of, in any order" /></label>
    {past && (show ? <p className="panel mt-3 whitespace-pre-wrap break-words"><span className="block text-soft text-[0.9375rem]">What you wrote {niceDay(past.day).toLowerCase()}</span>{past.text}</p> : <button className="btn btn-quiet btn-sm -ml-3 mt-1" onClick={() => setShow(true)}>See what you wrote last time</button>)}
    <p className="font-medium mt-5 mb-2">How did that go?</p><div className="grid grid-cols-3 gap-2">{HOWS.map((h) => <button key={h.id} className="btn !px-1" onClick={() => done(h.id)}>{h.name}</button>)}</div>
  </Sheet>;
}
