import { addDays, dayKey } from './dates';
import { focus } from './focus';
import { bySound, bestWindow, clockHour, SILENCE, type SoundStat } from './revise';
import type { Mind, MoodLog, Study } from './types';

/** The Mind home screen: what to suggest right now, and what the last week looked like. */
export const FACES = [{ v: 1, name: 'Rough', face: '😩' }, { v: 2, name: 'Low', face: '😔' }, { v: 3, name: 'Okay', face: '😐' }, { v: 4, name: 'Good', face: '🙂' }, { v: 5, name: 'Great', face: '😁' }];
export interface Idea { title: string; about: string; cta: string; route: string }
export interface Now { mood?: number; /** Hour of the day, 0 to 23. */ hour: number; due: number; examIn: number | null; studied: number; left?: string; trained: boolean; slot?: { name: string; mins: number } | null }
/** One idea at a time. How you feel comes first, then the time of day, then what's waiting. */
export function suggest(n: Now): Idea {
  const night = n.hour >= 21 || n.hour < 5, low = n.mood !== undefined && n.mood <= 2;
  if (n.mood === 1) return night ? { title: 'Put today down', about: 'A quiet session for letting go of it. It ends in silence.', cta: 'Start, 10 min', route: '/breathe/letgo' } : { title: 'Come back to the room', about: 'Five things you can see, four you can touch. It helps when everything’s too much.', cta: 'Start, 3 min', route: '/breathe/ground' };
  if (low) return night ? { title: 'Relax from the feet up', about: 'Nothing to do but lie there. It ends in silence.', cta: 'Start, 15 min', route: '/breathe/sleepbody' } : { title: 'Go easier on yourself', about: 'Five minutes on being as decent to yourself as you’d be to a friend.', cta: 'Start, 5 min', route: '/breathe/kind' };
  if (night) return { title: 'Get ready for bed', about: 'Dim the screen, pick something to listen to, and let it fade out by itself.', cta: 'Open night mode', route: '/sleep/night' };
  if (n.examIn === 0) return { title: 'Before you go in', about: 'Two minutes to steady yourself outside the room.', cta: 'Start, 3 min', route: '/breathe/preexam' };
  if (n.slot) return { title: n.slot.name, about: `Next in your timetable: ${n.slot.mins} minutes.`, cta: `Start focusing, ${n.slot.mins} min`, route: '/study?slot=next' };
  if (n.due > 0) return { title: n.due === 1 ? 'One topic to go over' : `${n.due} topics to go over`, about: 'They’re due another look today. A few minutes each.', cta: 'Go over them', route: '/study/topics' };
  if (n.left) return { title: 'Pick it back up', about: `You were on “${n.left}”.`, cta: 'Carry on with it', route: '/study' };
  if (n.trained && n.studied < 25) return { title: 'Let the workout soak in', about: 'A short sit-down for after training.', cta: 'Start, 5 min', route: '/breathe/aftergym' };
  if ((n.mood ?? 0) >= 4 && n.studied < 100) return { title: 'Make the most of it', about: 'You’re feeling good, so it’s a fine time for a longer block.', cta: 'Start focusing, 50 min', route: '/study?mins=50' };
  if (n.studied >= 100) return { title: 'That’s a lot of focus', about: 'You’ve earned a proper break. Two minutes of long breaths out.', cta: 'Start, 2 min', route: '/breathe/sigh' };
  return n.hour < 10 ? { title: 'Start the day on purpose', about: 'Three minutes to pick the one thing that matters.', cta: 'Start, 3 min', route: '/breathe/intend' } : { title: 'Find your focus', about: 'A 25-minute block, with something playing if you like.', cta: 'Start focusing, 25 min', route: '/study?mins=25' };
}

export interface Report {
  days: { day: string; mins: number }[];
  focus: number; focusWas: number; mindful: number; mindfulWas: number; checkins: number;
  mood: number | null; moodWas: number | null;
  /** How often you felt better after a session than before it. */
  lifted: { up: number; of: number } | null;
  sounds: SoundStat[];
  blocks: { done: number; of: number };
  /** One plain sentence about a pattern, or nothing. */
  insight: string | null;
}
const mean = (a: number[]) => (a.length ? Math.round((a.reduce((x, y) => x + y, 0) / a.length) * 10) / 10 : null);
export function report(study: Study[], mind: Mind[], moods: MoodLog[], today: string, days = 7): Report {
  const from = addDays(today, 1 - days), was = addDays(from, -days), now = (d: string) => d >= from && d <= today, then = (d: string) => d >= was && d < from, mins = (l: { secs: number }[]) => Math.round(l.reduce((a, x) => a + x.secs, 0) / 60);
  const s = study.filter((x) => now(x.day)), set = s.filter((x) => x.mins), rated = mind.filter((m) => m.day > addDays(today, -60) && m.day <= today && m.before && m.after), sounds = bySound(study, today);
  const w = bestWindow(study, today), top = sounds[0], f = focus(study, today);
  const bits = [
    top && sounds.length > 1 && top.pct - sounds[sounds.length - 1].pct >= 15 ? `You finished ${top.done} of your last ${top.of} blocks ${top.name === SILENCE ? 'in silence' : `with ${top.name.charAt(0).toLowerCase() + top.name.slice(1)} on`}.` : '',
    w ? `You finish the most blocks between ${clockHour(w.from)} and ${clockHour(w.to)}.` : f.most ? `Most of your studying happens in the ${f.most}.` : '',
  ].filter(Boolean);
  return {
    days: Array.from({ length: days }, (_, i) => addDays(from, i)).map((day) => ({ day, mins: mins(study.filter((x) => x.day === day)) })),
    focus: mins(s), focusWas: mins(study.filter((x) => then(x.day))), mindful: mins(mind.filter((x) => now(x.day))), mindfulWas: mins(mind.filter((x) => then(x.day))),
    checkins: new Set(moods.filter((m) => now(m.day)).map((m) => m.day)).size, mood: mean(moods.filter((m) => now(m.day)).map((m) => m.v)), moodWas: mean(moods.filter((m) => then(m.day)).map((m) => m.v)),
    lifted: rated.length >= 3 ? { up: rated.filter((m) => m.after! > m.before!).length, of: rated.length } : null,
    sounds, blocks: { done: set.filter((x) => !x.early).length, of: set.length }, insight: bits.length ? bits.join(' ') : null,
  };
}
/** Three or more of the last five days you checked in were rough or low. Worth saying something kind, and no more than that. */
export function lowSpell(moods: MoodLog[], today: string): boolean {
  const by = new Map<string, number[]>(); moods.filter((m) => m.day > addDays(today, -10) && m.day <= today).forEach((m) => by.set(m.day, [...(by.get(m.day) ?? []), m.v]));
  const last = [...by].sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 5).map(([, v]) => v.reduce((a, x) => a + x, 0) / v.length);
  return last.length >= 3 && last.filter((v) => v <= 2.2).length >= 3;
}
/** The hour marks in a week worth mentioning, and the day the last one was passed. */
export function milestone(study: Study[], monday: string, today: string): { hours: number; day: string } | null {
  let sum = 0, got: { hours: number; day: string } | null = null;
  for (const s of study.filter((x) => x.day >= monday && x.day <= today).sort((a, b) => a.start - b.start)) { const was = sum; sum += s.secs / 3600; for (const h of [5, 10, 20]) if (was < h && sum >= h) got = { hours: h, day: s.day }; }
  return got;
}
export const PROMPTS: Record<import('./types').JournalSort, { name: string; ask: string[]; place: string }> = {
  free: { name: 'Just write', ask: ['What’s on your mind?'], place: 'Anything at all' },
  evening: { name: 'Evening reflection', ask: ['What went well today?', 'What was harder than it needed to be?', 'What did you learn today?', 'Who made today better?', 'What would you do the same again?'], place: 'One line’s plenty' },
  good: { name: 'Good things', ask: ['Name something small that went right.', 'What made you laugh?', 'What are you glad you did?'], place: 'A hot drink counts' },
  dump: { name: 'Empty your head', ask: ['What’s still going round? Get all of it down.'], place: 'Jobs, worries, tomorrow, anything' },
  intention: { name: 'One thing for today', ask: ['What’s the one thing you want to get done today?'], place: 'Small enough to finish' },
};
export const promptFor = (sort: import('./types').JournalSort, day = dayKey()) => { const l = PROMPTS[sort].ask; return l[Number(day.slice(8)) % l.length]; };
