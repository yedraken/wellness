import { isMeditation, programme, programmeDone } from '../core/breath';
import { chainMins, CHAINS, cleanStep, type Chain } from '../core/chain';
import { addDays, dayKey, fromKey, weekStart } from '../core/dates';
import { milestone, promptFor } from '../core/mind';
import type { MindContext } from '../core/notify';
import { breakMiddles, type Running } from '../core/pomodoro';
import { bestWindow, COLOURS, dueTopics, nextExam, reviewed, timetable, unfinished, type How, type Slot } from '../core/revise';
import { mixName } from '../core/sounds';
import type { JournalSort, SleepLog, Subject } from '../core/types';
import { ambient } from './ambient';
import { local } from './platform';
import { put, remove, restore, setProfile, state, uid } from './store';

// ── Checking in
export function checkIn(v: number): string { const id = uid(); put(id, 'mood', { day: dayKey(), at: Date.now(), v }); return id; }
/** Today's latest. Changing your mind within ten minutes changes that one rather than adding another. */
export const moodNow = () => state().list('mood').filter((m) => m.day === dayKey()).sort((a, b) => b.at - a.at)[0];
export function setMoodNow(v: number) { const m = moodNow(); if (m && Date.now() - m.at < 10 * 60_000) put(m.id, 'mood', { day: m.day, at: m.at, v }); else checkIn(v); }

// ── Journal
export function write(sort: JournalSort, text: string, prompt = promptFor(sort)): string { const id = uid(); put(id, 'journal', { day: dayKey(), at: Date.now(), sort, text: text.trim(), ...(sort === 'free' ? {} : { prompt }) }); return id; }
export const intentionToday = () => state().list('journal').filter((j) => j.sort === 'intention' && j.day === dayKey()).sort((a, b) => b.at - a.at)[0];

// ── Sleep
export const saveSleep = (s: SleepLog) => put(`sleep:${s.day}`, 'sleep', s);

// ── Subjects, exams and topics
export function addSubject(name: string): string { const id = uid(), n = state().list('subject').length; put(id, 'subject', { name: name.trim(), colour: COLOURS[n % COLOURS.length] }); return id; }
export function editSubject(id: string, x: Partial<Subject>) { const s = state().get('subject', id); if (s) put(id, 'subject', { ...s, ...x }); }
/** Takes its exams and topics with it. What you studied stays, under no subject. */
export function dropSubject(id: string): () => void {
  const st = state(), gone = [id, ...st.list('exam').filter((e) => e.subject === id).map((e) => e.id), ...st.list('topic').filter((t) => t.subject === id).map((t) => t.id)];
  gone.forEach(remove); return () => gone.forEach(restore);
}
export const addTopics = (text: string, subject?: string) => text.split(/[\n,;]+/).map((x) => x.trim().slice(0, 80)).filter(Boolean).map((name) => { const id = uid(); put(id, 'topic', { name, made: dayKey(), stage: 0, times: 0, ...(subject ? { subject } : {}) }); return id; });
export function reviewTopic(id: string, how: How): string | undefined {
  const st = state(), t = st.get('topic', id); if (!t) return;
  const today = dayKey(), next = reviewed(t, how, today, nextExam(t.subject, st.list('exam'), today)?.day); put(id, 'topic', next); return next.due;
}
export const dueNow = () => dueTopics(state().list('topic'), dayKey());
/** The next seven days of your timetable. */
export function slots(): Slot[] { const st = state(); return timetable(st.profile.timetable, st.list('subject'), st.list('exam'), st.list('topic'), st.list('study'), dayKey()); }
export const nextSlot = () => slots().find((s) => s.day === dayKey() && !s.done);
export const leftOver = () => { const off = local.get<string[]>('study.let', []); return unfinished(state().list('study'), dayKey(), 6).filter((x) => !off.includes(x.id)).slice(0, 4); };
/** Not bothered about finishing that one after all. */
export const letGo = (id: string) => local.set('study.let', [...local.get<string[]>('study.let', []), id].slice(-50));

// ── Meditation programme
export function programmeNow() { const p = state().profile.programme, x = programme(p?.id); if (!p || !x) return null; const logs = state().list('mind'), done = programmeDone(p, logs); return { p: x, done, start: p.start, today: logs.some((l) => l.prog === x.id && l.day === dayKey() && l.day >= p.start) }; }
export const startProgramme = (id?: string) => setProfile({ programme: id ? { id, start: dayKey() } : undefined });

// ── Routines
export type OwnChain = Chain & { id: string; own?: boolean };
export const chains = (): OwnChain[] => { const mine = state().list('chain').map((c) => ({ id: c.id, name: c.name, about: c.about, steps: (c.steps ?? []).map(cleanStep), at: c.at, made: c.made, own: true })).sort((a, b) => (a.made ?? 0) - (b.made ?? 0)); return [...mine, ...CHAINS]; };
export const findChain = (id?: string) => chains().find((c) => c.id === id);
export function saveChain(c: OwnChain): string { const id = c.own ? c.id : uid(); put(id, 'chain', { name: c.name.trim() || 'My routine', ...(c.about ? { about: c.about } : {}), steps: c.steps, ...(c.at ? { at: c.at } : {}), made: c.made ?? Date.now() }); return id; }

/** Everything the reminders need to know about Mind. */
export function mindContext(now: number): MindContext & { breaths: number; meditations: number } {
  const st = state(), today = dayKey(now), days = (l: { day: string }[]) => new Set(l.map((x) => x.day)), j = (s: JournalSort) => days(st.list('journal').filter((x) => x.sort === s));
  const study = st.list('study'), mind = st.list('mind'), subjects = new Map(st.list('subject').map((s) => [s.id, s.name])), topics = new Map(st.list('topic').map((t) => [t.id, t.name]));
  const last = st.sessions.filter((s) => s.status === 'done' && s.day === today).map((s) => s.end ?? s.start).sort((a, b) => b - a)[0], since = mind.filter((m) => m.day === today), calmed = last ? st.list('mind').some((m) => m.day === today && m.updatedAt > last) : false;
  const used = [...study.map((s) => s.day), ...mind.map((m) => m.day)].sort(), p = programmeNow(), run = local.get<Running | null>('study', null);
  return {
    moodDays: days(st.list('mood')), sleepDays: days(st.list('sleep')), eveningDays: j('evening'), intentionDays: j('intention'), dumpDays: j('dump'),
    slots: slots().filter((s) => !s.done).map((s) => ({ day: s.day, time: s.time, mins: s.mins, subject: subjects.get(s.subject) ?? 'Studying', ...(s.topic ? { topic: topics.get(s.topic) } : {}) })),
    due: st.list('topic').flatMap((t) => (t.due ? [t.due] : [])), carry: leftOver()[0] ?? null, window: bestWindow(study, today), milestone: milestone(study, weekStart(today), today),
    trainedAt: last && !calmed ? last : null, lastDay: used.length >= 3 ? used[used.length - 1] : null, breaks: breakMiddles(run),
    programme: p && !p.today && p.done < p.p.days.length ? { name: p.p.name, day: p.done + 1, of: p.p.days.length } : null, nightMix: Object.keys(ambient().mixes.night).length ? mixName(ambient().mixes.night) : null,
    chains: chains().filter((c) => c.own && c.at?.on).map((c) => ({ id: c.id, name: c.name, time: c.at!.time, days: c.at!.days, mins: chainMins(c) })),
    breaths: since.filter((m) => !isMeditation(m.what)).length, meditations: since.filter((m) => isMeditation(m.what)).length,
  };
}
/** Which night to ask about: this morning's until the evening, then nothing. */
export const lastNight = () => { const d = dayKey(); return new Date().getHours() < 4 ? addDays(d, -1) : d; };
export const isWeekendNight = (d: string) => [5, 6].includes(fromKey(d).getDay());
