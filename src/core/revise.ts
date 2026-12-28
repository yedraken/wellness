import { addDays, daysBetween, fromKey, hhmm, mins, weekStart } from './dates';
import type { Exam, Profile, Study, Subject, Topic } from './types';

/** Everything about getting through a pile of studying: subjects, exams, spaced reviews, and a week that lays itself out. */
type Id<T> = T & { id: string };
export const COLOURS = ['#1F55C4', '#C8322B', '#1E8A4C', '#F2B807', '#6B4BA3', '#D9691E', '#0E8C8C', '#C2438B'];
const minutes = (l: Study[]) => Math.round(l.reduce((a, s) => a + s.secs, 0) / 60);

// ── Spaced reviews
/** Days until the next look, longer each time it goes well. Spacing beats cramming; the exact gaps matter much less than having them. */
export const GAPS = [1, 3, 7, 14, 30, 60];
export type How = 0 | 1 | 2;
export const HOWS: { id: How; name: string }[] = [{ id: 0, name: 'Struggled' }, { id: 1, name: 'Got most' }, { id: 2, name: 'Easy' }];
/** After looking at a topic. Struggling starts it again; finding it easy skips a gap. It always comes round once more before an exam. */
export function reviewed(t: Topic, how: How, today: string, exam?: string): Topic {
  const first = !t.last, stage = how === 0 ? 0 : first ? how - 1 : Math.min(GAPS.length - 1, t.stage + how);
  let due = addDays(today, GAPS[stage]);
  const eve = exam ? addDays(exam, -1) : null;
  if (eve && eve > today && due > eve) due = eve;
  return { ...t, stage, due, last: today, times: t.times + 1 };
}
export const dueTopics = <T extends Topic>(l: T[], today: string): T[] => l.filter((t) => t.due && t.due <= today).sort((a, b) => (a.due! < b.due! ? -1 : a.due! > b.due! ? 1 : a.stage - b.stage));

// ── Exams, worked back from the day
export const upcomingExams = <T extends Exam>(l: T[], today: string): T[] => l.filter((e) => e.day >= today).sort((a, b) => (a.day < b.day ? -1 : 1));
export const nextExam = (subject: string | undefined, l: Exam[], today: string) => upcomingExams(l.filter((e) => e.subject === subject), today)[0];
export interface Stage { id: 'learn' | 'test' | 'light'; from: string; to: string; name: string; what: string }
export interface ExamPlan { days: number; stages: Stage[]; left: number; /** New topics to start each week to be through them in time. */ perWeek: number; tight: boolean }
/** The last two days are for going over things, the five before are for past papers, and everything until then is for learning. */
export function examPlan(e: Exam, topics: Topic[], today: string): ExamPlan {
  const days = daysBetween(today, e.day), left = topics.filter((t) => t.subject === e.subject && !t.last).length, stages: Stage[] = [];
  const L = days >= 4 ? 2 : 1, light = addDays(e.day, -L), test = addDays(e.day, -Math.max(L, days >= 10 ? 7 : days >= 5 ? 4 : 1));
  if (test > today) stages.push({ id: 'learn', from: today, to: addDays(test, -1), name: 'Learn it', what: left ? `Start your ${left === 1 ? 'last topic' : `${left} remaining topics`}, and go back over the others as they come due.` : 'Go back over topics as they come due, hardest first.' });
  if (light > test && light > today) stages.push({ id: 'test', from: test > today ? test : today, to: addDays(light, -1), name: 'Test yourself', what: 'Past papers and questions, timed. Look up what you missed, then try it again.' });
  if (e.day > today) stages.push({ id: 'light', from: light > today ? light : today, to: addDays(e.day, -1), name: 'Go over it', what: 'Short recall only. Pack your bag and get to bed on time: sleep is part of revising.' });
  const learn = Math.max(1, daysBetween(today, test > today ? test : e.day));
  const perWeek = left ? Math.ceil(left / Math.max(1, learn / 7)) : 0;
  return { days, stages, left, perWeek, tight: left > 0 && left / learn > 1 };
}
export const countdown = (days: number) => (days < 0 ? 'Done' : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : days < 21 ? `${days} days` : `${Math.floor(days / 7)} weeks`);

// ── Goals for each subject
export interface Progress { today: number; week: number; daily?: number; weekly?: number }
export function subjectProgress(id: string, s: Subject, l: Study[], today: string): Progress {
  const mine = l.filter((x) => x.subject === id), w = weekStart(today);
  return { today: minutes(mine.filter((x) => x.day === today)), week: minutes(mine.filter((x) => x.day >= w && x.day <= today)), daily: s.daily, weekly: s.weekly };
}

// ── A week that lays itself out
export interface Slot { day: string; time: string; mins: number; subject: string; topic?: string; /** Position in the day. */ n: number; done: boolean }
type Table = NonNullable<Profile['timetable']>;
export const DEFAULT_TABLE: Table = { on: true, days: [1, 2, 3, 4, 5], time: '16:00', mins: 60, block: 25 };
export const breakAfter = (block: number) => (block <= 15 ? 3 : block <= 30 ? 5 : 10);
/** How much of the week a subject should get: what you've asked for, and more as its exam gets close. */
export function pull(id: string, s: Subject, exams: Exam[], day: string): number {
  const mine = exams.filter((e) => e.subject === id), next = nextExam(id, exams, day);
  if (mine.length && !next && !s.weekly && !s.daily) return 0; // the exam's been and gone
  const base = s.weekly ?? (s.daily ? s.daily * 5 : 120), d = next ? daysBetween(day, next.day) : 99;
  return next && d === 0 ? 0 : base * (d <= 2 ? 4 : d <= 28 ? 1 + (28 - d) / 13 : 1);
}
/**
 * The next seven days of studying. Each week is dealt out from its Monday, so what you see on Wednesday for Friday is what
 * it said on Monday. The subject furthest behind its share goes next, and never the same one twice running if there's a choice.
 */
export function timetable(t: Table | undefined, subjects: Id<Subject>[], exams: Exam[], topics: Id<Topic>[], study: Study[], today: string): Slot[] {
  if (!t?.on || !subjects.length || !t.days.length) return [];
  const list = [...subjects].sort((a, b) => (a.id < b.id ? -1 : 1)), per = Math.max(1, Math.min(8, Math.round(t.mins / t.block))), end = addDays(today, 6), out: Slot[] = [];
  for (let w = weekStart(today); w <= end; w = addDays(w, 7)) {
    const had = new Map(list.map((s) => [s.id, 0])); let last = '';
    for (let i = 0; i < 7; i++) {
      const day = addDays(w, i);
      if (!t.days.includes(fromKey(day).getDay())) continue;
      const pulls = new Map(list.map((s) => [s.id, pull(s.id, s, exams, day)])), any = list.filter((s) => pulls.get(s.id)! > 0);
      if (!any.length) continue;
      for (let n = 0; n < per; n++) {
        const behind = (s: Id<Subject>) => had.get(s.id)! / pulls.get(s.id)!, pick = [...any].sort((a, b) => Number(a.id === last && any.length > 1) - Number(b.id === last && any.length > 1) || behind(a) - behind(b) || pulls.get(b.id)! - pulls.get(a.id)!)[0];
        had.set(pick.id, had.get(pick.id)! + 1); last = pick.id;
        if (day >= today && day <= end) out.push({ day, time: hhmm(mins(t.time) + n * (t.block + breakAfter(t.block))), mins: t.block, subject: pick.id, n, done: false });
      }
    }
  }
  // Topics: whatever's due by then, then the next one you haven't started.
  const used = new Set<string>(), did = new Map<string, number>();
  study.filter((s) => s.day === today && s.subject && s.secs >= 300).forEach((s) => did.set(s.subject!, (did.get(s.subject!) ?? 0) + 1));
  return out.map((x) => {
    const n = did.get(x.subject) ?? 0, done = x.day === today && n > 0; if (done) did.set(x.subject, n - 1);
    const mine = topics.filter((q) => q.subject === x.subject && !used.has(q.id)), q = done ? undefined : dueTopics(mine, x.day)[0] ?? mine.filter((y) => !y.last).sort((a, b) => (a.made < b.made ? -1 : a.made > b.made ? 1 : a.name < b.name ? -1 : 1))[0];
    if (q) used.add(q.id);
    return { ...x, done, ...(q ? { topic: q.id } : {}) };
  });
}

// ── Picking things back up
export interface Left { id: string; task: string; subject?: string; day: string }
/** Things you named and didn't finish in the last week, newest first. Today's are still in front of you, so they're left out. */
export function unfinished(l: Id<Study>[], today: string, max = 4): Left[] {
  const seen = new Map<string, Id<Study>>();
  for (const s of [...l].sort((a, b) => b.start - a.start)) if (s.task && !seen.has(s.task.toLowerCase())) seen.set(s.task.toLowerCase(), s);
  return [...seen.values()].filter((s) => !s.finished && s.day < today && s.day >= addDays(today, -7)).slice(0, max).map((s) => ({ id: s.id, task: s.task!, subject: s.subject, day: s.day }));
}

// ── The year at a glance
export interface Heat { weeks: { day: string; mins: number; level: 0 | 1 | 2 | 3 | 4 }[][]; days: number; run: number; best: number }
export const levelOf = (m: number): 0 | 1 | 2 | 3 | 4 => (m <= 0 ? 0 : m < 25 ? 1 : m < 60 ? 2 : m < 120 ? 3 : 4);
export function heatmap(l: Study[], today: string, weeks = 53): Heat {
  const by = new Map<string, number>(); l.forEach((s) => by.set(s.day, (by.get(s.day) ?? 0) + s.secs / 60));
  const from = addDays(weekStart(today), -7 * (weeks - 1)), out: Heat['weeks'] = [];
  let days = 0, best = 0, n = 0;
  for (let w = 0; w < weeks; w++) out.push(Array.from({ length: 7 }, (_, i) => addDays(from, w * 7 + i)).filter((d) => d <= today).map((day) => { const m = Math.round(by.get(day) ?? 0); if (m > 0) { days++; n++; best = Math.max(best, n); } else if (day !== today) n = 0; return { day, mins: m, level: levelOf(m) }; }));
  return { weeks: out, days, run: n, best };
}

// ── What seems to suit you. Patterns in your own log, not proof that anything caused anything.
export interface SoundStat { name: string; done: number; of: number; pct: number; up: number; down: number }
export const SILENCE = 'Silence';
/** How many blocks you saw through with each sound on. Only blocks with a set length can be cut short, so only those count. */
export function bySound(l: Study[], today: string, least = 5, days = 90): SoundStat[] {
  const m = new Map<string, Study[]>();
  for (const s of l) if (s.sound !== undefined && s.mins && s.day > addDays(today, -days) && s.day <= today) { const k = s.sound || SILENCE; m.set(k, [...(m.get(k) ?? []), s]); }
  return [...m].filter(([, x]) => x.length >= least).map(([name, x]) => { const done = x.filter((s) => !s.early).length; return { name, done, of: x.length, pct: Math.round((done / x.length) * 100), up: x.filter((s) => s.helped === 1).length, down: x.filter((s) => s.helped === -1).length }; }).sort((a, b) => b.pct - a.pct || b.of - a.of);
}
export interface Window { from: number; to: number; done: number; of: number }
/** The two hours of the day you finish the most blocks in. Needs eight blocks to go on, and three in the window. */
export function bestWindow(l: Study[], today: string): Window | null {
  const r = l.filter((s) => s.day > addDays(today, -56) && s.day <= today && s.secs >= 600);
  if (r.length < 8) return null;
  let top: Window | null = null;
  for (let h = 5; h <= 21; h++) {
    const x = r.filter((s) => { const k = new Date(s.start).getHours(); return k >= h && k < h + 2; }), done = x.filter((s) => !s.early).length;
    if (done >= 3 && (!top || done > top.done || (done === top.done && done / x.length > top.done / top.of))) top = { from: h, to: h + 2, done, of: x.length };
  }
  return top;
}
export const clockHour = (h: number) => (h === 0 || h === 24 ? 'midnight' : h === 12 ? 'midday' : `${h % 12} ${h < 12 ? 'am' : 'pm'}`);
