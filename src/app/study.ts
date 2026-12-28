import { dayKey } from '../core/dates';
import { focusRounds, next, schedule, type Phase, type Rounds } from '../core/pomodoro';
import { mixName } from '../core/sounds';
import { ambient, play, stayAwake, stop } from './ambient';
import { desk, looking, onLook } from './desk';
import { countPull, DEFAULT_SITES, hold, startGuard, type Stray } from './guard';
import { replan, studyAlarms, studyOver } from './notifier';
import { local } from './platform';
import { bell, buzz, wakeSound } from './sound';
import { put, state, uid } from './store';

/** off: nothing changes. quiet: other reminders are held. deep: only approved apps and sites open, too. */
export type Level = 'off' | 'quiet' | 'deep';
/** Kept outside the interface and saved, so a reload or a closed tab doesn't lose your place. */
export interface StudyRun {
  phase: Phase;
  task: string;
  mins: number; // length of a focus block; 0 = open-ended
  brk: number;
  rounds: Rounds | null; // a Pomodoro set, or null for single blocks
  started: number;
  ran: number; // ms done before the last pause
  since: number | null; // null while paused
  ends: number | null; // null while paused or open-ended
  total: number; // seconds in this phase
  round: number;
  level: Level;
  hold: boolean;
  away: boolean; // studying on paper or a computer, so this phone needs nothing
  strays: number;
  strayed?: number; // how many of those were in earlier blocks
  done: number; // focus seconds finished in this sitting
  rec?: string;
  subject?: string;
  topic?: string;
  sound?: string; // what was playing when the block began; '' for nothing
  chain?: boolean; // part of a routine, which decides what happens afterwards
}
export const LENGTHS = [5, 15, 25, 50, 0] as const;
export const breakFor = (mins: number) => (mins === 5 ? 2 : mins === 15 ? 3 : mins === 25 ? 5 : 10);

let run = local.get<StudyRun | null>('study', null);
let stray: Stray | null = null;
let tm: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
export const onStudy = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const getStudy = () => run;
export const getStray = () => stray;
export const clearStray = () => { stray = null; tell(); };
export const elapsed = (r: StudyRun, now = Date.now()) => (r.ran + (r.since ? now - r.since : 0)) / 1000;
export const remaining = (r: StudyRun, now = Date.now()) => Math.max(0, r.ends ? (r.ends - now) / 1000 : r.total - elapsed(r, now));
const going = (r: StudyRun | null): r is StudyRun => !!r && (r.phase === 'focus' || r.phase === 'break');

function set(r: StudyRun | null, ringing = false) {
  run = r; local.set('study', r); if (!r || r.phase !== 'focus') stray = null;
  tell(); arm(); void replan();
  // The ring for what just ended is due in a second. If you're not looking, let it land before replacing the list.
  if (ringing) setTimeout(alarms, 3000); else alarms();
  stayAwake(!going(r) || !r.since ? '' : r.phase === 'break' ? 'Break' : r.rounds ? `Round ${r.round} of ${r.rounds.rounds}` : 'Studying');
  const w = windows(r);
  void hold(w.length ? { windows: w, title: r!.task || 'Studying', sites: (r!.subject ? state().get('subject', r!.subject)?.sites : undefined) ?? state().profile.sites ?? DEFAULT_SITES, subject: r!.subject, away: r!.away, quiet: local.get('study.dnd', true) } : null);
}
/** When deep focus should be holding, now and in the rounds to come, so breaks open up and rounds close again with nobody watching. */
export const windows = (r: StudyRun | null): [number, number][] => (r?.level === 'deep' ? focusRounds(r) : []);
function arm() { clearTimeout(tm); if (run?.ends) tm = setTimeout(tick, Math.min(60_000, Math.max(0, run.ends - Date.now()))); }
function tick() { if (run?.ends && Date.now() >= run.ends - 50) turnOver(run.ends); else arm(); }

const words = (into: 'focus' | 'break' | 'complete', round: number, mins: number, r: StudyRun): [string, string] =>
  into === 'break' ? ['That’s your block done', `Take ${mins} minutes away from the screen.`]
    : into === 'complete' ? ['That’s the whole set done', `${r.rounds?.rounds ?? round} rounds. Go and do something else.`]
      : r.rounds ? [`Round ${round} of ${r.rounds.rounds}`, named(r) ? `Back to: ${r.task}` : 'Back to it.'] : ['Break’s over', named(r) ? `Back to: ${r.task}` : 'Ready for another one?'];
/** What you're studying only goes in a notification if you've said details can. */
const named = (r: StudyRun) => !!r.task && !!state().notify.details;
/** Hands the phone every ring still to come, so they arrive even if it has put the app to sleep. */
function alarms() {
  if (!going(run) || !run.ends) { void studyAlarms([]); return; }
  const r = run, list = r.rounds ? schedule(r.phase as 'focus' | 'break', r.round, r.ends!, r.rounds) : [{ at: r.ends!, into: r.phase === 'focus' ? 'break' as const : 'focus' as const, round: r.round, mins: r.brk }];
  void studyAlarms(list.map((x) => { const [title, body] = words(x.into, x.round, x.mins, r); return { at: x.at, title, body }; }));
}
const phase = (r: StudyRun, p: 'focus' | 'break', mins: number, from: number, x: Partial<StudyRun> = {}): StudyRun => ({ ...r, phase: p, started: from, ran: 0, since: from, total: mins * 60, ends: mins ? from + mins * 60_000 : null, rec: undefined, ...(p === 'focus' ? { sound: Object.keys(ambient().mixes.study).length ? mixName(ambient().mixes.study) : '' } : {}), ...x });

/** Sound for the breaks, if you've asked for it. */
export const breakSounds = () => local.get('study.breakSounds', false);
export const setBreakSounds = (on: boolean) => local.set('study.breakSounds', on);
const restSound = (fade = 5) => { if (breakSounds() && Object.keys(ambient().mixes.break).length) play('break', fade); };
const hushBreak = () => { if (ambient().on && ambient().slot === 'break') stop(3); };

export function start(o: { task: string; mins: number; rounds?: Rounds | null; level: Level; away: boolean; subject?: string; topic?: string; chain?: boolean }) {
  wakeSound();
  const base = { task: o.task.trim(), mins: o.rounds?.focus ?? o.mins, brk: o.rounds?.short ?? breakFor(o.mins), rounds: o.rounds ?? null, round: 1, level: o.level, hold: o.level !== 'off', away: o.away, strays: 0, done: 0, ...(o.subject ? { subject: o.subject } : {}), ...(o.topic ? { topic: o.topic } : {}), ...(o.chain ? { chain: true } : {}) } as StudyRun;
  set(phase(base, 'focus', base.mins, Date.now())); play('study', 2.5);
}
/** Saves a focus block. Anything over a minute counts, however it ended. */
function log(r: StudyRun, secs: number): StudyRun {
  const s = Math.round(secs);
  if (s < 60) return { ...r, rec: undefined };
  const rec = uid();
  put(rec, 'study', { day: dayKey(r.started), start: r.started, secs: s, ...(r.task ? { task: r.task } : {}), ...(r.total ? { mins: Math.round(r.total / 60), ...(r.total - s > 30 ? { early: true } : {}) } : {}), ...(r.level === 'deep' ? { deep: true, strays: r.strays - (r.strayed ?? 0) } : {}), ...(r.subject ? { subject: r.subject } : {}), ...(r.topic ? { topic: r.topic } : {}), ...(r.sound !== undefined ? { sound: r.sound } : {}) });
  return { ...r, rec, done: r.done + s, strayed: r.strays };
}
/** A phase has run its full length. `at` is when it was due, so late timers don't push everything back. */
function turnOver(at: number, closed = false) {
  if (!going(run)) return;
  const seen = looking(), was = run.phase as 'focus' | 'break';
  let r = was === 'focus' ? log(run, run.total) : run;
  const n = r.rounds ? next(was, r.round, r.rounds) : null;
  if (was === 'focus' && ambient().on && ambient().slot === 'study') stop(4);
  const [title, body] = words(n?.phase ?? (was === 'focus' ? 'break' : 'focus'), n?.round ?? r.round, n?.mins ?? r.brk, r);
  if (!closed) { bell(); buzz([250, 120, 250]); if (!seen) studyOver(title, body); }
  // Carry straight on if asked to, unless the app was shut: then you may not have been there at all.
  if (n && n.phase !== 'complete' && r.rounds!.auto && !closed) {
    const rec = r.rec; r = phase(r, n.phase, n.mins, at, { round: n.round, brk: r.brk, rec }); set(r, !seen);
    if (n.phase === 'focus') { if (Object.keys(ambient().mixes.study).length) play('study', 3); else hushBreak(); } else restSound();
    return;
  }
  if (was === 'break') hushBreak();
  set({ ...r, phase: n?.phase === 'complete' ? 'complete' : was === 'focus' ? 'over' : 'rested', brk: n?.phase === 'break' ? n.mins : r.brk, ran: r.total * 1000, since: null, ends: null }, !seen && !closed);
}
export function endBlock() { if (run?.phase !== 'focus') return; const secs = elapsed(run); if (ambient().slot === 'study') stop(3); set({ ...log(run, secs), phase: 'over', ran: secs * 1000, since: null, ends: null }); }
export function pause() { if (going(run) && run.since) { if (['study', 'break'].includes(ambient().slot)) stop(0.8); set({ ...run, ran: run.ran + Date.now() - run.since, since: null, ends: null }); } }
export function resume() { if (!going(run) || run.since) return; wakeSound(); const now = Date.now(); set({ ...run, since: now, ends: run.total ? now + run.total * 1000 - run.ran : null }); if (run!.phase === 'focus') play('study'); else restSound(2); }
export function more(mins: number) { if (run?.ends) set({ ...run, ends: run.ends + mins * 60_000, total: run.total + mins * 60 }); }
export function takeBreak() { if (!run) return; wakeSound(); set(phase(run, 'break', run.brk, Date.now(), { rec: run.rec })); restSound(); }
/** The next focus block: the next round of a set, or simply another one. */
export function again() {
  if (!run) return; wakeSound();
  const over = !run.rounds || run.phase === 'complete' || run.round >= run.rounds.rounds && run.phase !== 'focus';
  set(phase(run, 'focus', run.mins, Date.now(), { round: run.rounds && over ? 1 : run.round + 1, brk: run.rounds?.short ?? run.brk })); if (Object.keys(ambient().mixes.study).length) play('study', 2.5); else hushBreak();
}
export function quit() { if (['study', 'break'].includes(ambient().slot)) stop(); set(null); }
/** Did what was playing help? Kept with the block, so sounds can be compared later. */
export function rateSound(helped: -1 | 0 | 1) { const x = run?.rec ? state().get('study', run.rec) : undefined; if (x) { put(run!.rec!, 'study', { ...x, helped }); tell(); } }
export function markFinished() { const s = run?.rec ? state().get('study', run.rec) : undefined; if (s) put(run!.rec!, 'study', { ...s, finished: true }); if (run) set({ ...run, task: '' }); }
export const parkThought = (text: string) => put(uid(), 'thought', { day: dayKey(), text: text.trim() });

/** Called once the saved data is open. Finishes a block that ended while the app was shut. */
export function startStudyClock(go: (r: string) => void) {
  startGuard({
    strayed: (s) => { if (run?.phase !== 'focus') return; countPull(s, dayKey()); stray = s; run = { ...run, strays: run.strays + 1 }; local.set('study', run); tell(); go('/study'); },
    stopped: () => { if (run?.phase === 'focus' && run.level === 'deep') set({ ...run, level: 'quiet' }); },
  });
  if (run?.ends && Date.now() >= run.ends) turnOver(run.ends, Date.now() - run.ends > 90_000); else if (run) set(run); else void hold(null, true);
}
onLook(() => { if (looking()) tick(); });
desk?.onWake(() => tick());
