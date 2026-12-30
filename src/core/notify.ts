import { addDays, at, dayKey, daysBetween, fromKey, hhmm, mins, weekStart } from './dates';
import { nextPlanDay, sessionsIn, streak, weeklyTarget, counted, lastSessionDay } from './stats';
import { plan } from './plans';
import { SLOTS, type SlotId } from './rewards';
import { clockHour } from './revise';
import { bedOn, wakeOn } from './sleep';
import type { Profile, Session } from './types';

/**
 * Everything the app might remind you about, worked out ahead of time.
 *
 * This file is pure: state in, a list of dated reminders out. The Android app hands that list to the
 * phone's own alarm system, so they arrive with the app closed. A browser can only show them while the
 * app is open. Each change (a set logged, a drink added) re-plans, so finished things go quiet.
 */
export type NotifyType =
  | 'workout' | 'prep' | 'nudge' | 'week' | 'unfinished' | 'rest' | 'recovery' | 'records' | 'comeback'
  | 'water' | 'food' | 'weigh' | 'breathe' | 'winddown' | 'move' | 'recap' | 'backup' | 'study' | 'cardio' | 'ready' | 'stretch' | 'bag' | 'streak' | 'challenge' | MindType;
/** The ones that came with Mind. */
export type MindType =
  | 'checkin' | 'intention' | 'studyprep' | 'window' | 'revision' | 'carry' | 'reset' | 'screen' | 'meditate' | 'calm' | 'evening' | 'dump'
  | 'bedtime' | 'nightmix' | 'sleeplog' | 'mindweek' | 'milestone' | 'mindback';

export interface TypeSetting {
  on: boolean; time?: string; from?: string; to?: string; every?: number; days?: number[];
  /** More times in the same day, for things you'd like to do more than once. */
  times?: string[];
  /** Follows your bedtime and wake-up time. On until you pick a time yourself. */
  auto?: boolean;
  /** Uses the hours you finish the most study blocks in, once there's enough to go on. */
  smart?: boolean;
}
/** Each part of the app gets its own allowance, so a busy one can't crowd out the rest. */
export type Budget = 'training' | 'food' | 'mind' | 'rewards' | 'other';
export const BUDGETS: { id: Budget; name: string }[] = [{ id: 'training', name: 'Training' }, { id: 'food', name: 'Food and body' }, { id: 'mind', name: 'Mind' }, { id: 'rewards', name: 'Rewards' }];
/** What changes in a particular kind of week. */
export type SeasonId = 'exam' | 'holiday' | 'weekend';
export interface Season { mute: NotifyType[]; add: NotifyType[]; /** Nothing automatic before this. */ notBefore?: string; cap?: number }
export interface Custom { id: string; title: string; time: string; days: number[]; on: boolean }
export interface NotifySettings {
  types: Record<NotifyType, TypeSetting>;
  quiet: { on: boolean; from: string; to: string };
  /** Most automatic reminders in a day. Your own reminders and the rest timer don't count. */
  cap: number;
  custom: Custom[];
  budgets?: Partial<Record<Budget, number>>;
  /** Show names, numbers and topics in the notification itself. Off unless you ask, because lock screens are public. */
  details?: boolean;
  /** Exam season or a holiday, until a day or until you end it. */
  season?: { id: 'exam' | 'holiday'; until?: string };
  /** Easier Saturdays and Sundays. */
  weekend?: boolean;
  /** Your changes to what each season does. */
  seasons?: Partial<Record<SeasonId, Season>>;
}
export type Preset = 'few' | 'plenty' | 'all';

export interface TypeInfo { id: NotifyType; name: string; about: string; group: string; budget: Budget; fields: ('time' | 'times' | 'window' | 'every' | 'days' | 'smart')[] }
export const TYPE_INFO: TypeInfo[] = [
  { id: 'workout', group: 'Training', budget: 'training', name: 'Training time', about: 'On your training days, with what’s up today', fields: ['time'] },
  { id: 'prep', group: 'Training', budget: 'training', name: 'Pack your kit', about: 'The evening before a training day', fields: ['time'] },
  { id: 'nudge', group: 'Training', budget: 'training', name: 'Still time today', about: 'If you haven’t trained yet, offers the 15-minute version', fields: ['time'] },
  { id: 'rest', group: 'Training', budget: 'training', name: 'Rest timer', about: 'Buzzes when it’s time for the next set', fields: [] },
  { id: 'unfinished', group: 'Training', budget: 'training', name: 'Workout left open', about: 'A way back to it while you’re in another app, and a nudge if you stop logging for 45 minutes', fields: [] },
  { id: 'week', group: 'Training', budget: 'training', name: 'Week’s nearly over', about: 'Saturday and Sunday, if you can still hit your target', fields: ['time'] },
  { id: 'records', group: 'Training', budget: 'training', name: 'New bests', about: 'The morning after you set one', fields: ['time'] },
  { id: 'recovery', group: 'Training', budget: 'training', name: 'Rest days', about: 'A gentle idea the day after training', fields: ['time'] },
  { id: 'ready', group: 'Training', budget: 'training', name: 'Muscles ready again', about: 'Once, when everything from your last workout has recovered', fields: ['window'] },
  { id: 'cardio', group: 'Training', budget: 'training', name: 'Cardio', about: 'Skipped once you’ve done 150 active minutes that week', fields: ['time', 'days'] },
  { id: 'stretch', group: 'Training', budget: 'training', name: 'Stretch', about: 'For whichever tight spot has had the least time. Skipped if you’ve already stretched', fields: ['time', 'days'] },
  { id: 'comeback', group: 'Training', budget: 'training', name: 'Welcome back', about: 'After 5, 10 and 20 days away, never more', fields: ['time'] },
  { id: 'water', group: 'Food and body', budget: 'food', name: 'Water', about: 'Stops once you reach your target', fields: ['window', 'every'] },
  { id: 'food', group: 'Food and body', budget: 'food', name: 'Log calories and protein', about: 'Only if you haven’t yet', fields: ['time'] },
  { id: 'weigh', group: 'Food and body', budget: 'food', name: 'Weigh-in', about: 'Same time each week gives the clearest trend', fields: ['time', 'days'] },
  { id: 'move', group: 'Food and body', budget: 'food', name: 'Stand and move', about: 'Every hour or so on workdays', fields: ['window', 'every'] },
  { id: 'study', group: 'Studying', budget: 'mind', name: 'Study time', about: 'A nudge to start one block. Skipped if you’ve already studied, or if your timetable covers it', fields: ['time', 'smart', 'days'] },
  { id: 'studyprep', group: 'Studying', budget: 'mind', name: 'Study starts soon', about: 'Ten minutes before each session in your timetable', fields: [] },
  { id: 'window', group: 'Studying', budget: 'mind', name: 'Your best focus time', about: 'When you usually finish the most blocks. Needs a couple of weeks of studying to go on', fields: ['days'] },
  { id: 'revision', group: 'Studying', budget: 'mind', name: 'Revision due', about: 'When topics are ready for another look', fields: ['time'] },
  { id: 'carry', group: 'Studying', budget: 'mind', name: 'Pick it back up', about: 'If you left something unfinished yesterday', fields: ['time'] },
  { id: 'screen', group: 'Studying', budget: 'mind', name: 'Look away', about: 'Halfway through the breaks between focus blocks', fields: [] },
  { id: 'milestone', group: 'Studying', budget: 'mind', name: 'Hours studied', about: 'When you pass 5, 10 or 20 hours in a week', fields: ['time'] },
  { id: 'checkin', group: 'Mind', budget: 'mind', name: 'Morning check-in', about: 'How are you feeling? One tap', fields: ['time'] },
  { id: 'intention', group: 'Mind', budget: 'mind', name: 'One thing for today', about: 'Pick the thing that matters most', fields: ['time'] },
  { id: 'breathe', group: 'Mind', budget: 'mind', name: 'Breathing break', about: 'Skipped once you’ve done one. Meditating doesn’t count, and you can have several', fields: ['times'] },
  { id: 'meditate', group: 'Mind', budget: 'mind', name: 'Meditation', about: 'A few minutes, or the next day of your programme. Skipped once you’ve done it', fields: ['times'] },
  { id: 'reset', group: 'Mind', budget: 'mind', name: 'Mental reset', about: 'A minute away from everything', fields: ['window', 'every'] },
  { id: 'calm', group: 'Mind', budget: 'mind', name: 'After a workout', about: 'A short cooldown for your head, 15 minutes after you finish', fields: [] },
  { id: 'evening', group: 'Mind', budget: 'mind', name: 'Evening reflection', about: 'What went well today?', fields: ['time'] },
  { id: 'mindweek', group: 'Mind', budget: 'mind', name: 'Your Mind report', about: 'Sunday: when you focused best, and how the week felt', fields: ['time'] },
  { id: 'mindback', group: 'Mind', budget: 'mind', name: 'Five minutes is enough', about: 'After 4 and 10 days without studying or a session, never more', fields: ['time'] },
  { id: 'sleeplog', group: 'Sleep', budget: 'mind', name: 'How did you sleep?', about: 'Soon after you wake up', fields: ['time'] },
  { id: 'dump', group: 'Sleep', budget: 'mind', name: 'Empty your head', about: 'Write down anything that’s still going round, before bed', fields: ['time'] },
  { id: 'bedtime', group: 'Sleep', budget: 'mind', name: 'Bedtime’s coming', about: 'Half an hour before. Needs a bedtime, which you set under Mind > Sleep', fields: [] },
  { id: 'nightmix', group: 'Sleep', budget: 'mind', name: 'Night sounds', about: 'Your night-time mix, ready to play', fields: ['time'] },
  { id: 'winddown', group: 'Sleep', budget: 'mind', name: 'Wind down', about: 'A cue to put the phone away. Not needed if “Bedtime’s coming” is on', fields: ['time'] },
  { id: 'bag', group: 'Rewards', budget: 'rewards', name: 'Gym bags', about: 'When each one turns up: morning, midday, afternoon and evening', fields: [] },
  { id: 'streak', group: 'Rewards', budget: 'rewards', name: 'Keep your run going', about: 'In the evening, if you haven’t opened Wellness that day', fields: ['time'] },
  { id: 'challenge', group: 'Rewards', budget: 'rewards', name: 'Nearly there', about: 'If you’ve started today’s challenges and not finished', fields: ['time'] },
  { id: 'recap', group: 'Looking after things', budget: 'other', name: 'Weekly recap', about: 'Sunday evening', fields: ['time'] },
  { id: 'backup', group: 'Looking after things', budget: 'other', name: 'Back up your data', about: 'If nothing’s been backed up for two weeks', fields: ['time'] },
];

const BASE: Record<NotifyType, TypeSetting> = {
  workout: { on: true, time: '17:00' }, prep: { on: true, time: '20:30' }, nudge: { on: true, time: '19:30' }, week: { on: true, time: '11:00' },
  unfinished: { on: true }, rest: { on: true }, recovery: { on: true, time: '10:30' }, records: { on: true, time: '09:00' }, comeback: { on: true, time: '17:30' },
  water: { on: true, from: '09:00', to: '20:00', every: 120 }, food: { on: true, time: '20:15' }, weigh: { on: true, time: '07:30', days: [1] },
  breathe: { on: true, time: '13:00' }, winddown: { on: true, time: '22:15' }, move: { on: true, from: '09:30', to: '17:00', every: 90 },
  study: { on: true, time: '16:00', days: [1, 2, 3, 4, 5] },
  ready: { on: true, from: '08:30', to: '20:00' }, cardio: { on: true, time: '10:00', days: [6] }, stretch: { on: true, time: '21:00', days: [0, 1, 2, 3, 4, 5, 6] },
  bag: { on: true }, streak: { on: true, time: '20:00' }, challenge: { on: true, time: '19:00' },
  recap: { on: true, time: '18:30' }, backup: { on: true, time: '12:00' },
  checkin: { on: true, time: '08:15' }, intention: { on: true, time: '08:45' }, studyprep: { on: true }, window: { on: true, days: [1, 2, 3, 4, 5] }, revision: { on: true, time: '16:30' }, carry: { on: true, time: '15:45' },
  reset: { on: true, from: '10:30', to: '16:30', every: 180 }, screen: { on: true }, meditate: { on: true, time: '18:00' }, calm: { on: true }, evening: { on: true, time: '20:30' }, dump: { on: true, time: '21:30' },
  bedtime: { on: true }, nightmix: { on: true, time: '22:20' }, sleeplog: { on: true, time: '07:45' }, mindweek: { on: true, time: '17:30' }, milestone: { on: true, time: '19:15' }, mindback: { on: true, time: '17:00' },
};
/** How much of Mind you'd like to hear from. Each one adds to the last. */
export type MindLevel = 'off' | 'light' | 'balanced' | 'frequent';
const LIGHT: NotifyType[] = ['breathe', 'studyprep', 'revision', 'bedtime', 'mindweek'];
const BALANCED: NotifyType[] = [...LIGHT, 'study', 'checkin', 'sleeplog', 'evening', 'window', 'calm', 'carry', 'milestone', 'meditate'];
export const MINDS: NotifyType[] = TYPE_INFO.filter((t) => t.budget === 'mind').map((t) => t.id);
export const MIND_LEVELS: { id: MindLevel; name: string; budget: number; types: NotifyType[] }[] = [
  { id: 'off', name: 'Off', budget: 0, types: [] }, { id: 'light', name: 'Light', budget: 2, types: LIGHT }, { id: 'balanced', name: 'Balanced', budget: 4, types: BALANCED }, { id: 'frequent', name: 'Frequent', budget: 6, types: MINDS },
];
const ON: Record<Preset, NotifyType[]> = {
  few: ['workout', 'rest', 'unfinished', 'week', 'comeback', 'backup'],
  plenty: ['workout', 'rest', 'unfinished', 'week', 'comeback', 'backup', 'prep', 'nudge', 'records', 'water', 'food', 'weigh', 'recap', 'ready', 'stretch', 'bag', 'streak', 'challenge', ...LIGHT],
  all: TYPE_INFO.map((t) => t.id),
};
export const CAPS: Record<Preset, number> = { few: 3, plenty: 13, all: 20 };
const SHARE: Record<Preset, Partial<Record<Budget, number>>> = { few: { training: 3, food: 2, mind: 2, rewards: 1 }, plenty: { training: 5, food: 6, mind: 2, rewards: 4 }, all: { training: 7, food: 12, mind: 6, rewards: 6 } };
export const PRESETS: { id: Preset; name: string; about: string }[] = [
  { id: 'few', name: 'A few', about: 'Training days and the rest timer. Three a day at most' },
  { id: 'plenty', name: 'Plenty', about: 'Adds gym bags, water, food, stretching, breathing, weigh-ins and new bests. Up to 13 a day' },
  { id: 'all', name: 'Everything', about: 'Adds cardio, studying, moving, check-ins, sleep and more. Up to 20 a day' },
];
/** Switches types on and off but keeps any times you've changed, and anything else you've set. */
export function applyPreset(preset: Preset, cur?: NotifySettings): NotifySettings {
  const types = {} as Record<NotifyType, TypeSetting>;
  for (const t of TYPE_INFO) types[t.id] = { ...BASE[t.id], ...cur?.types[t.id], on: ON[preset].includes(t.id) };
  return { ...cur, types, quiet: cur?.quiet ?? { on: true, from: '22:00', to: '07:00' }, cap: CAPS[preset], budgets: SHARE[preset], custom: cur?.custom ?? [] };
}
/** Which of the three you're on. Mind has its own dial, so turning that doesn't count as making your own mix. */
export function presetOf(s: NotifySettings): Preset | null {
  return (['few', 'plenty', 'all'] as Preset[]).find((p) => TYPE_INFO.every((t) => t.budget === 'mind' || s.types[t.id].on === ON[p].includes(t.id))) ?? null;
}
export function applyMind(level: MindLevel, s: NotifySettings): NotifySettings {
  const l = MIND_LEVELS.find((x) => x.id === level)!, types = { ...s.types };
  for (const id of MINDS) types[id] = { ...types[id], on: l.types.includes(id) };
  // There has to be room for them in the day as a whole.
  return { ...s, types, budgets: { ...s.budgets, mind: l.budget }, cap: Math.max(s.cap, l.budget ? l.budget + 3 : 0) };
}
export const mindLevelOf = (s: NotifySettings): MindLevel | null => MIND_LEVELS.find((l) => MINDS.every((id) => s.types[id].on === l.types.includes(id)))?.id ?? null;

/** Settings saved before a type existed: it follows whichever of the three you were on, or is on if you'd made your own mix. */
export function catchUp(n: NotifySettings): NotifySettings {
  const known = TYPE_INFO.filter((t) => n.types[t.id]);
  if (known.length === TYPE_INFO.length) return n;
  const p = (['few', 'plenty', 'all'] as Preset[]).find((x) => known.every((t) => n.types[t.id].on === ON[x].includes(t.id))) ?? 'plenty';
  // Mind's came later and there are a lot of them. Unless you'd asked for everything, only the ones that answer something you've set up join in.
  const joins = (id: NotifyType) => (NEW_MIND.includes(id) && p !== 'all' ? p === 'plenty' && ['studyprep', 'revision', 'bedtime'].includes(id) : ON[p].includes(id));
  const types = Object.fromEntries(TYPE_INFO.map((t) => [t.id, { ...BASE[t.id], ...(n.types[t.id] ?? { on: joins(t.id) }) }])) as NotifySettings['types'];
  return { ...n, types, cap: n.cap === { few: 3, plenty: 9, all: 16 }[p] ? CAPS[p] : n.cap };
}

/** Before 1.10 everyone began on Plenty, and it wasn't written down until you changed something. They stay where they were. */
export function oldDefault(): NotifySettings { const n = applyPreset('plenty'); return catchUp({ ...n, types: Object.fromEntries(Object.entries(n.types).filter(([id]) => !NEW_MIND.includes(id as NotifyType))) as NotifySettings['types'] }); }

const NEW_MIND: NotifyType[] = MINDS.filter((x) => !['study', 'breathe', 'winddown'].includes(x));

// ── Exam season, holidays and weekends
/** The rest timer and an open workout are about what you're doing right now, so nothing mutes them. */
const ALWAYS: NotifyType[] = ['rest', 'unfinished'];
const inBudget = (b: Budget) => TYPE_INFO.filter((t) => t.budget === b && !ALWAYS.includes(t.id)).map((t) => t.id);
export const SEASONS: Record<SeasonId, Season> = {
  exam: { mute: ['prep', 'nudge', 'week', 'records', 'recovery', 'ready', 'cardio', 'move', ...inBudget('rewards')], add: ['studyprep', 'revision', 'carry', 'bedtime'] },
  holiday: { mute: [...inBudget('training'), ...inBudget('food'), ...inBudget('mind'), ...inBudget('rewards'), 'backup', 'recap'], add: [] },
  weekend: { mute: ['study', 'window', 'intention', 'move', 'reset'], add: [], notBefore: '09:00' },
};
export const seasonRule = (s: NotifySettings, id: SeasonId): Season => s.seasons?.[id] ?? SEASONS[id];
/** Which one a day falls in, if any. A season you've chosen beats the weekend. */
export function seasonOn(s: NotifySettings, day: string): SeasonId | null {
  if (s.season && (!s.season.until || day <= s.season.until)) return s.season.id;
  return s.weekend && [0, 6].includes(fromKey(day).getDay()) ? 'weekend' : null;
}
/** Turns a whole part of the app off or on within a season. */
export const muteBudget = (r: Season, b: Budget, mute: boolean): Season => ({ ...r, mute: mute ? [...new Set([...r.mute, ...inBudget(b)])] : r.mute.filter((t) => !inBudget(b).includes(t)), add: mute ? r.add.filter((t) => !inBudget(b).includes(t)) : r.add });
export const mutes = (r: Season, b: Budget) => inBudget(b).every((t) => r.mute.includes(t));

export type ActionId = 'start' | 'lazy' | 'snooze' | 'water' | 'food' | 'breathe' | 'study' | 'open' | 'cardio' | 'build' | 'stretch' | 'go' | 'later' | 'tonight' | 'skip';
export const ACTION_NAMES: Record<ActionId, string> = {
  start: 'Start', lazy: '15-min version', snooze: 'In 30 min', water: 'Add 250 ml', food: 'Log it', breathe: 'Breathe', study: 'Start', open: 'Open', cardio: 'Log it', build: 'Build one', stretch: 'Start',
  go: 'Start now', later: '10 minutes later', tonight: 'Tonight', skip: 'Skip today',
};
const FULL: ActionId[] = ['go', 'later', 'tonight', 'skip'];
export const ACTIONS: Record<NotifyType | 'custom', ActionId[]> = {
  workout: ['start', 'lazy', 'snooze'], nudge: ['lazy', 'snooze'], week: ['start', 'lazy'], comeback: ['lazy', 'start'], water: ['water', 'snooze'],
  food: ['food', 'snooze'], breathe: FULL, winddown: ['breathe'], recovery: ['breathe'], study: FULL, unfinished: ['open'],
  cardio: ['cardio', 'snooze'], ready: ['start', 'build'], stretch: ['stretch', 'snooze'], prep: [], rest: [], records: [], weigh: ['snooze'], move: [], recap: [], backup: [], bag: [], streak: [], challenge: [], custom: ['snooze'],
  studyprep: ['go', 'later', 'skip'], window: FULL, revision: FULL, carry: FULL, meditate: FULL, calm: ['go', 'later', 'skip'], checkin: ['go', 'later', 'skip'], intention: ['go', 'later', 'skip'], evening: ['go', 'later', 'skip'], dump: ['go', 'later', 'skip'],
  sleeplog: ['go', 'later', 'skip'], bedtime: ['go', 'later', 'skip'], nightmix: ['go', 'later', 'skip'], reset: ['go', 'later', 'skip'], mindback: ['go', 'tonight', 'skip'], screen: [], mindweek: [], milestone: [],
};
/** Ones that do their job without opening the app. */
export const SILENT_ACTIONS: ActionId[] = ['snooze', 'water', 'later', 'tonight', 'skip'];
export interface Planned { id: number; key: string; type: NotifyType | 'custom'; at: number; title: string; body: string; route: string; /** What to show instead when details are hidden. Only for ones that would give something away. */ plain?: { title: string; body: string } }

export interface NotifyContext {
  now: number;
  profile: Profile;
  settings: NotifySettings;
  sessions: Session[];
  fuelDays: Set<string>;
  bodyDays: Set<string>;
  mindDays: Set<string>;
  /** Breathing and meditating are separate things to be reminded about. How many of each you've done today. */
  breaths?: number;
  meditations?: number;
  studyDays?: Set<string>;
  stretchDays?: Set<string>;
  /** The tight spots that have had the least time this week, by name. */
  tight?: string[];
  /** The flexibility goal you're on, if there's a session left to do this week. */
  goal?: { name: string; n: number; of: number };
  /** Active minutes so far this week. */
  active?: number;
  /** When the muscles from your last workout will all have recovered, and what to call them. */
  ready?: { at: number; names: string[] } | null;
  /** Null when rewards are switched off. */
  rewards?: { days: number; spares: number; today: boolean; /** Today's timed bags you've already opened. */ opened: string[]; left: number; done: number } | null;
  waterToday: number;
  lastDrink?: number;
  /** Bests set, by day. */
  bests: Record<string, string[]>;
  lastBackup: number | null;
  /** Reminders that have already gone off today. They've used up their part of the allowance. */
  sent?: { key: string; at: number; type: Planned['type'] }[];
  mind?: MindContext;
}
export interface MindContext {
  moodDays: Set<string>; sleepDays: Set<string>; eveningDays: Set<string>; intentionDays: Set<string>; dumpDays: Set<string>;
  /** Sessions in your timetable still to do. */
  slots: { day: string; time: string; mins: number; subject: string; topic?: string }[];
  /** The day each topic is due another look. */
  due: string[];
  carry: { task: string } | null;
  window: { from: number; to: number } | null;
  milestone: { hours: number; day: string } | null;
  /** When you finished training today, unless you've already wound down since. */
  trainedAt: number | null;
  /** The last day you studied, meditated or breathed, if you've done it at least three times. */
  lastDay: string | null;
  /** The middle of each study break still to come. */
  breaks: number[];
  programme: { name: string; day: number; of: number } | null;
  nightMix: string | null;
  chains: { id: string; name: string; time: string; days: number[]; mins: number }[];
}
const NO_MIND: MindContext = { moodDays: new Set(), sleepDays: new Set(), eveningDays: new Set(), intentionDays: new Set(), dumpDays: new Set(), slots: [], due: [], carry: null, window: null, milestone: null, trainedAt: null, lastDay: null, breaks: [], programme: null, nightMix: null, chains: [] };

/** Stable positive 31-bit id, clear of the reserved low numbers. */
export function idFor(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return ((h >>> 0) % 2_000_000_000) + 1000;
}
export const REST_ID = 1;
export const PLAYING_ID = 2;
/** The way back to your workout while you're in another app. 3 is the test. */
export const WORKOUT_ID = 4;
export const STUDY_ID = 10; // and the ones after it, one for each change still to come
export const STUDY_IDS = 24;
/** While you're studying, everything except your own reminders waits. Held ones are dropped, not saved up. */
export const hold = (list: Planned[], until: number) => list.filter((n) => n.at >= until || n.type === 'custom');
/** The same for every focus round still to come, with the breaks between them left open. A minute either side, so nothing lands on the bell. */
export const holdDuring = (list: Planned[], rounds: [number, number][], keep: (n: Planned) => boolean = (n) => n.type === 'custom') => list.filter((n) => keep(n) || !rounds.some(([a, b]) => n.at >= a - 60_000 && n.at < b + 60_000));

export function inQuiet(d: Date, q: NotifySettings['quiet']): boolean {
  if (!q.on || q.from === q.to) return false;
  const m = d.getHours() * 60 + d.getMinutes(), a = mins(q.from), b = mins(q.to);
  return a < b ? m >= a && m < b : m >= a || m < b;
}

// When there's a daily cap, the ones lower down this list go first.
const PRIORITY: NotifyType[] = ['workout', 'unfinished', 'studyprep', 'week', 'bedtime', 'nudge', 'comeback', 'revision', 'food', 'weigh', 'sleeplog', 'study', 'checkin', 'records', 'calm', 'recap', 'mindweek', 'ready', 'evening', 'meditate', 'carry', 'streak', 'prep', 'cardio', 'stretch', 'window', 'intention', 'milestone', 'challenge', 'bag', 'breathe', 'dump', 'nightmix', 'winddown', 'mindback', 'backup', 'water', 'recovery', 'reset', 'screen', 'move'];
const budgetOf = new Map(TYPE_INFO.map((t) => [t.id, t.budget]));
/** Minutes from waking up or going to bed, for reminders that follow your sleep times. */
const FOLLOW: Partial<Record<NotifyType, ['wake' | 'bed', number]>> = { sleeplog: ['wake', 10], checkin: ['wake', 25], intention: ['wake', 60], evening: ['bed', -120], dump: ['bed', -50], bedtime: ['bed', -30], winddown: ['bed', -20], nightmix: ['bed', -5] };
/** The time a reminder goes off on a day, as minutes after that day's midnight. A bedtime of half past midnight belongs to the evening before. */
export function timeOn(type: NotifyType, t: TypeSetting, d: string, sleep: Profile['sleep']): number | null {
  const f = FOLLOW[type];
  if (f && sleep && (t.auto !== false || !t.time)) { const m = mins(f[0] === 'wake' ? wakeOn(sleep, d) : bedOn(sleep, d)); return (f[0] === 'bed' && m < 720 ? m + 1440 : m) + f[1]; }
  return t.time ? mins(t.time) : null;
}
export const timesOf = (t: TypeSetting): string[] => [...new Set([t.time!, ...(t.times ?? [])])].sort();
const HORIZON = 7;
/** When a bag's reminder goes off: a while after it turns up, at a civilised time. */
const BAG_AT: Record<SlotId, string> = { morning: '08:15', midday: '12:15', afternoon: '15:30', evening: '18:30' };
const pick = (list: string[], seed: string) => list[idFor(seed) % list.length];

export function planNotifications(c: NotifyContext): Planned[] {
  const { settings: s, profile: p, sessions } = c, M = c.mind ?? NO_MIND;
  const today = dayKey(c.now);
  const done = counted(sessions);
  const trained = new Set(done.map((x) => x.day));
  const active = sessions.find((x) => x.status === 'active');
  const out: Planned[] = [];
  const isTrain = (d: string) => p.trainDays.includes(fromKey(d).getDay());

  // Which plan day falls on which upcoming training day.
  const pl = plan(p.plan);
  let idx = pl.list.findIndex((d) => d.id === nextPlanDay(p, sessions).id);
  const names = new Map<string, string>();
  for (let i = 0; i <= HORIZON; i++) {
    const d = addDays(today, i);
    if (isTrain(d) && !(i === 0 && trained.has(d))) { names.set(d, pl.list[idx % pl.list.length].name); idx++; }
  }

  // Everything automatic goes through here a day at a time, so nothing gets round the limits.
  const byDay = new Map<string, Planned[]>();
  for (let i = 0; i < HORIZON; i++) {
    const d = addDays(today, i), cand: Planned[] = [], season = seasonOn(s, d), rule = season ? seasonRule(s, season) : null;
    byDay.set(d, cand);
    const T = !rule ? s.types : (Object.fromEntries(Object.entries(s.types).map(([id, t]) => [id, rule.mute.includes(id as NotifyType) ? { ...t, on: false } : rule.add.includes(id as NotifyType) ? { ...t, on: true } : t])) as NotifySettings['types']);
    const add = (type: NotifyType, time: string | number, title: string, body: string, route = '/', n = 0, plain?: Planned['plain']) => {
      const key = `${type}:${d}:${n}`, m = typeof time === 'number' ? time : mins(time), early = rule?.notBefore && m < mins(rule.notBefore);
      cand.push({ id: idFor(key), key, type, at: early ? at(d, rule!.notBefore!).getTime() + n * 60_000 : at(addDays(d, Math.floor(m / 1440)), hhmm(m)).getTime(), title, body, route, ...(plain ? { plain } : {}) });
    };
    const when = (type: NotifyType) => timeOn(type, T[type], d, p.sleep) ?? 0;
    const did = trained.has(d) || (i === 0 && !!active);
    const name = names.get(d);

    if (T.workout.on && name && !did) add('workout', T.workout.time!, `${name} today`, pick(['Your plan’s ready. First set’s the hardest one.', 'Everything’s set up for the kit you’ve got.', 'Start with the warm-up and see how it goes.'], d), '/train');
    if (T.nudge.on && name && !did) add('nudge', T.nudge.time!, 'Still time for 15 minutes', 'Bands, no setup, and it counts the same towards your week.', '/train?place=lazy');
    if (T.prep.on && names.has(addDays(d, 1))) add('prep', T.prep.time!, `Tomorrow: ${names.get(addDays(d, 1))}`, 'Pack your kit, bottle and a band now.', '/train');
    if (T.recovery.on && !isTrain(d) && (i === 0 ? trained.has(addDays(d, -1)) : isTrain(addDays(d, -1)))) add('recovery', T.recovery.time!, 'Rest day', pick(['A walk and a decent dinner is the whole job today.', 'Muscle gets built today, not yesterday. Take it easy.', 'Five minutes of slow breathing is plenty.'], d), '/breathe');

    if (T.week.on) {
      const dow = (fromKey(d).getDay() + 6) % 7; // Monday = 0
      if (dow >= 5 && weekStart(d) === weekStart(today)) {
        const need = weeklyTarget(p) - sessionsIn(weekStart(d), sessions).length;
        const left = 7 - dow;
        if (need > 0 && need <= left && !did) add('week', T.week.time!, need === 1 ? 'One more hits your week' : `${need} more hits your week`, 'Any session counts, including a 15-minute one.', '/train');
      }
    }
    if (T.records.on) {
      const b = c.bests[addDays(d, -1)];
      if (b?.length) add('records', T.records.time!, b.length === 1 ? 'New best yesterday' : `${b.length} new bests yesterday`, b.slice(0, 3).join('. ') + '.', '/progress', 0, { title: 'New bests yesterday', body: 'Open Wellness to see which.' });
    }

    if (T.water.on && !(i === 0 && c.waterToday >= p.waterTarget)) {
      const every = Math.max(30, T.water.every!);
      let n = 0;
      for (let m = mins(T.water.from!); m <= mins(T.water.to!); m += every, n++) {
        const time = `${Math.floor(m / 60)}:${m % 60}`;
        if (i === 0 && c.lastDrink && at(d, time).getTime() - c.lastDrink < 45 * 60_000 && at(d, time).getTime() > c.now) continue;
        add('water', time, 'Time for some water', i === 0 && c.waterToday ? `${litres(c.waterToday)} of ${litres(p.waterTarget)} so far.` : pick(['A glass now beats a litre at bedtime.', 'Top up your bottle.', 'Have a few good gulps.'], `${d}${n}`), '/food', n, { title: 'Time for some water', body: 'Top up your bottle.' });
      }
    }
    if (T.move.on && [1, 2, 3, 4, 5].includes(fromKey(d).getDay())) {
      let n = 0;
      for (let m = mins(T.move.from!); m <= mins(T.move.to!); m += Math.max(30, T.move.every!), n++) add('move', `${Math.floor(m / 60)}:${m % 60}`, 'Stand up for a minute', pick(['Ten band pull-aparts if there’s one nearby.', 'Walk to the furthest kettle.', 'Roll your shoulders and look out of a window.', 'Ten slow squats, then sit back down.'], `${d}${n}`), '/', n);
    }
    if (T.food.on && !c.fuelDays.has(d)) add('food', T.food.time!, 'Copy over today’s food', 'Calories and protein from your food app. Takes five seconds.', '/food');
    if (T.weigh.on && !c.bodyDays.has(d) && (T.weigh.days ?? []).includes(fromKey(d).getDay())) add('weigh', T.weigh.time!, 'Weigh-in day', 'Before breakfast if you can. One number doesn’t matter; the trend does.', '/progress', 0, { title: 'Wellness', body: 'Something for you to log.' });
    const dow = fromKey(d).getDay(), first = i === 0;
    // Several a day: each one you do ticks off the next time, not all of them.
    const left = (t: TypeSetting, done: number) => timesOf(t).slice(first ? done : 0);
    if (T.breathe.on) left(T.breathe, c.breaths ?? (c.mindDays.has(d) ? 1 : 0)).forEach((time) => add('breathe', time, 'Take three minutes', pick(['In for four, out for six. That’s all.', 'Slow your breathing and let your shoulders drop.', 'Two minutes of guided breathing. Sit back and follow it.'], `${d}${time}`), '/breathe/cooldown', mins(time)));
    if (T.meditate.on) left(T.meditate, c.meditations ?? 0).forEach((time) => add('meditate', time, M.programme ? `Day ${M.programme.day} of ${M.programme.of}` : 'Your five minutes is ready', M.programme ? `${M.programme.name}. It’s a short one.` : 'Sit down, press start, and let it do the talking.', M.programme ? '/mind/programme' : '/breathe/breathfocus', mins(time)));
    if (T.reset.on && ![0, 6].includes(dow)) { let n = 0; for (let m = mins(T.reset.from!); m <= mins(T.reset.to!); m += Math.max(45, T.reset.every!), n++) add('reset', m, 'Take a minute', pick(['Away from everything. Look at something far off.', 'Three slow breaths, all the way out.', 'Unclench your jaw. Drop your shoulders.'], `${d}${n}`), '/breathe/sigh', n); }

    const sessionsToday = M.slots.filter((x) => x.day === d);
    if (T.studyprep.on) sessionsToday.forEach((x, n) => add('studyprep', mins(x.time) - 10, `${x.subject} in 10 minutes`, x.topic ? `${x.topic}, for ${x.mins} minutes. Get your things ready.` : `${x.mins} minutes. Get your things ready.`, '/study?slot=next', n, { title: 'Study starts in 10 minutes', body: 'Get your things ready.' }));
    if (T.study.on && !c.studyDays?.has(d) && !sessionsToday.length && (T.study.days ?? []).includes(dow)) add('study', T.study.smart && M.window ? M.window.from * 60 : T.study.time!, 'Just five minutes?', 'Pick one thing and start small. You can stop after that.', '/study');
    if (T.window.on && M.window && !c.studyDays?.has(d) && !sessionsToday.length && !(T.study.on && T.study.smart) && (T.window.days ?? []).includes(dow)) add('window', M.window.from * 60, 'This is your good time', `You finish the most study blocks between ${clockHour(M.window.from)} and ${clockHour(M.window.to)}. Room for one?`, '/study');
    if (T.revision.on) { const n = M.due.filter((x) => x <= d).length; if (n) add('revision', T.revision.time!, n === 1 ? 'A topic’s ready for another look' : `${n} topics are ready for another look`, 'A few minutes now saves an hour later.', '/study/topics', 0, { title: 'Revision due', body: 'A few minutes now saves an hour later.' }); }
    if (T.carry.on && M.carry && !c.studyDays?.has(d) && i < 2) add('carry', T.carry.time!, 'Pick up where you left off?', `You were on: ${M.carry.task}`, '/study', 0, { title: 'Pick up where you left off?', body: 'It’s waiting for you, with your last block already set up.' });
    if (T.screen.on && first) M.breaks.forEach((t, n) => { const x = new Date(t); add('screen', x.getHours() * 60 + x.getMinutes(), 'Look out of a window', 'Something far away, for twenty seconds. Then blink a few times.', '/study', n); });
    if (T.milestone.on && M.milestone?.day === d) add('milestone', T.milestone.time!, `${M.milestone.hours} hours this week`, 'That’s how much you’ve studied since Monday. Nicely done.', '/mind/report', 0, { title: 'A good week so far', body: 'Open Wellness to see it.' });

    if (T.checkin.on && !M.moodDays.has(d)) add('checkin', when('checkin'), 'How are you feeling this morning?', 'One tap, and you’re done.', '/mind');
    if (T.intention.on && !M.intentionDays.has(d)) add('intention', when('intention'), 'What’s the one thing today?', 'Pick it now and the rest is extra.', '/journal?new=intention');
    if (T.calm.on && first && M.trainedAt) { const x = new Date(M.trainedAt + 15 * 60_000); if (dayKey(x) === d) add('calm', x.getHours() * 60 + x.getMinutes(), 'A short cooldown for your head?', 'Three minutes, sitting down.', '/breathe/aftergym'); }
    if (T.evening.on && !M.eveningDays.has(d)) add('evening', when('evening'), 'What went well today?', 'One line’s plenty.', '/journal?new=evening');
    if (T.dump.on && !M.dumpDays.has(d)) add('dump', when('dump'), 'Anything still going round your head?', 'Put it down here, and pick it up tomorrow if you need to.', '/journal?new=dump');
    if (T.sleeplog.on && !M.sleepDays.has(d)) add('sleeplog', when('sleeplog'), 'How did you sleep?', 'Rate last night. It takes five seconds.', '/sleep');
    if (T.bedtime.on && p.sleep) add('bedtime', when('bedtime'), 'Half an hour until bed', pick(['Lights down, charger out of reach.', 'Good time to start your bedtime routine.', 'Finish what you’re watching, then that’s it.'], d), '/sleep/night');
    if (T.nightmix.on) add('nightmix', when('nightmix'), 'Ready for your night sounds?', M.nightMix ? `${M.nightMix}, fading out by itself.` : 'Pick something quiet. It fades out by itself.', '/sleep/night');
    if (T.mindweek.on && dow === 0) add('mindweek', T.mindweek.time!, 'Your Mind report’s ready', 'When you focused best, and how the week felt.', '/mind/report');
    if (T.mindback.on && M.lastDay && [4, 10].includes(daysBetween(M.lastDay, d))) add('mindback', T.mindback.time!, 'Five minutes is enough', 'To get going again. One block, or one sit-down, whichever’s easier.', '/mind');
    if (T.cardio.on && (T.cardio.days ?? []).includes(fromKey(d).getDay()) && !(weekStart(d) === weekStart(today) && (c.active ?? 0) >= 150)) add('cardio', T.cardio.time!, 'Get your heart going', weekStart(d) === weekStart(today) && c.active ? `${Math.round(c.active)} of 150 active minutes so far. A brisk walk counts.` : 'Twenty minutes of anything. A brisk walk counts.', '/train/cardio');
    if (T.stretch.on && !c.stretchDays?.has(d) && (T.stretch.days ?? []).includes(fromKey(d).getDay())) {
      const t = c.tight ?? [];
      if (c.goal) add('stretch', T.stretch.time!, c.goal.name, `Session ${c.goal.n} of ${c.goal.of}. The quick one’s about five minutes.`, '/flow/goal');
      else add('stretch', T.stretch.time!, t.length ? 'Ten minutes to loosen up' : 'Stretch before bed?', t.length ? `Least time this week: ${t.slice(0, 2).join(' and ')}.` : 'Five minutes on the floor while the telly’s on counts.', t.length ? '/flow/mine' : '/flow/bed');
    }
    if (T.ready.on && c.ready && !did) {
      // In the small hours is no use to anyone, so it waits for the morning.
      const from = at(d, T.ready.from!).getTime(), to = at(d, T.ready.to!).getTime(), was = at(addDays(d, -1), T.ready.to!).getTime();
      if (c.ready.at > was && c.ready.at <= to) {
        const t = new Date(Math.max(from, c.ready.at)), n = c.ready.names;
        add('ready', `${t.getHours()}:${t.getMinutes()}`, 'You’ve recovered', `Your ${n.slice(0, 3).join(', ').replace(/, ([^,]+)$/, ' and $1')} ${n.length > 3 ? 'and the rest are' : 'should be'} ready to go again.`, '/train/recovery');
      }
    }
    const w = c.rewards;
    if (w && T.bag.on) SLOTS.forEach((s, n) => { if (!(i === 0 && w.opened.includes(s.id))) add('bag', BAG_AT[s.id], `Your ${s.name.toLowerCase()}’s here`, pick(['There’s something in it. Ten seconds to find out.', `It’s there until ${s.to % 12 || 12}${s.to < 12 ? 'am' : 'pm'}.`, 'Could be chalk, could be a new plate.', 'One tap to open it.'], `${d}${n}`), '/rewards?open=1', n); });
    // Only today and tomorrow: nobody knows yet how long the run will be after that.
    if (w && T.streak.on && w.days > 0 && (i === 0 ? !w.today : i === 1)) add('streak', T.streak.time!, `Day ${w.days + (i === 1 && !w.today ? 2 : 1)} is waiting`, w.spares ? 'Open Wellness and it counts. If you can’t today, a spare covers you.' : 'Open Wellness and it counts. Two seconds will do.', '/');
    if (w && T.challenge.on && i === 0 && w.done > 0 && w.left > 0) add('challenge', T.challenge.time!, w.left === 1 ? 'One challenge to go' : `${w.left} challenges to go`, 'Finish all three today and there’s an extra bag.', '/rewards');
    if (T.winddown.on && !(T.bedtime.on && p.sleep)) add('winddown', when('winddown'), 'Time to wind down', 'Sleep does more for your lifts than one more scroll.', '/breathe');
    if (T.recap.on && fromKey(d).getDay() === 0) {
      const wk = sessionsIn(weekStart(d), sessions).length, target = weeklyTarget(p), st = streak(sessions, target, d);
      add('recap', T.recap.time!, 'Your week in review', weekStart(d) === weekStart(today) && wk ? `${wk} of ${target} sessions done${wk >= target && st.weeks > 1 ? `, ${st.weeks} weeks in a row` : ''}.` : 'See what you did and what’s next.', '/progress');
    }
    if (T.backup.on) {
      const from = c.lastBackup ? dayKey(c.lastBackup) : done.reduce<string | null>((a, x) => (!a || x.day < a ? x.day : a), null);
      const due = from ? addDays(from, 14) : null;
      if (due && (d === due || (due < d && daysBetween(due, d) % 7 === 0))) add('backup', T.backup.time!, 'Back up your training log', 'It’s only on this device at the moment. Two taps in Settings.', '/settings');
    }

  }
  const T = s.types, onDay = (d: string) => { let l = byDay.get(d); if (!l) byDay.set(d, (l = [])); return l; };
  const off = (type: NotifyType, d: string) => { const x = seasonOn(s, d); return !!x && seasonRule(s, x).mute.includes(type); };

  if (T.comeback.on) {
    const last = lastSessionDay(sessions);
    const msgs: [number, string, string][] = [
      [5, 'Your bands are still where you left them', 'Fifteen minutes gets you going again.'],
      [10, 'Pick it up where you left off', 'We’ll start you a little lighter, so it feels good.'],
      [20, 'Whenever you’re ready', 'Your plan and your numbers are saved. This is the last reminder like this.'],
    ];
    if (last) msgs.forEach(([n, title, body]) => {
      const d = addDays(last, n), key = `comeback:${d}:0`;
      const time = at(d, T.comeback.time!);
      if (!inQuiet(time, s.quiet) && !off('comeback', d)) onDay(d).push({ id: idFor(key), key, type: 'comeback', at: time.getTime(), title, body, route: '/train?place=lazy' });
    });
  }
  if (T.unfinished.on && active) {
    const t = new Date(active.lastTouch + 45 * 60_000);
    onDay(dayKey(t)).push({ id: idFor('unfinished'), key: 'unfinished', type: 'unfinished', at: t.getTime(), title: 'Still training?', body: 'Your workout’s open. Finish it to save your numbers.', route: '/train' });
  }
  for (const [d, cand] of byDay) { const x = seasonOn(s, d); out.push(...thin(cand, s, (x && seasonRule(s, x).cap) ?? s.cap, (c.sent ?? []).filter((n) => dayKey(n.at) === d), c.now)); }
  // Yours: times you set for a routine or a reminder of your own always ring, and don't count.
  for (let i = 0; i < HORIZON; i++) {
    const d = addDays(today, i);
    for (const r of M.chains) if (r.days.includes(fromKey(d).getDay())) {
      const key = `chain:${r.id}:${d}`;
      out.push({ id: idFor(key), key, type: 'custom', at: at(d, r.time).getTime(), title: r.name, body: `Your routine, ${r.mins} minutes`, route: `/routine/${r.id}` });
    }
    for (const r of s.custom) if (r.on && r.days.includes(fromKey(d).getDay())) {
      const key = `custom:${r.id}:${d}`;
      out.push({ id: idFor(key), key, type: 'custom', at: at(d, r.time).getTime(), title: r.title, body: 'Your own reminder', route: '/' });
    }
  }
  return out.filter((n) => n.at > c.now + 1000).sort((a, b) => a.at - b.at);
}

const litres = (ml: number) => `${(ml / 1000).toFixed(ml % 1000 && ml % 100 ? 2 : 1)} litres`;
/** Interval reminders follow quiet hours. A time you set yourself is kept, even late at night. */
const FOLLOWS_QUIET = new Set<NotifyType>(['bag', 'water', 'move', 'ready', 'week', 'recovery', 'records', 'backup', 'recap', 'nudge', 'reset', 'window', 'mindweek', 'mindback', 'milestone', 'carry']);

/**
 * Applies quiet hours, spacing, each part's allowance and the daily cap to a whole day. Ones that have already gone off come
 * first, so re-planning at 3pm doesn't hand out a fresh allowance, however many times the plan has changed since breakfast.
 */
function thin(list: Planned[], s: NotifySettings, cap: number, sent: NonNullable<NotifyContext['sent']>, now: number): Planned[] {
  const kept: Planned[] = [], rank = (n: Planned) => PRIORITY.indexOf(n.type as NotifyType), used = new Map<Budget, number>();
  const counts = sent.filter((n) => n.type !== 'custom' && n.type !== 'rest'), gone = new Set(counts.map((n) => n.key));
  const spend = (t: Planned['type']) => { const b = budgetOf.get(t as NotifyType)!; used.set(b, (used.get(b) ?? 0) + 1); };
  counts.forEach((n) => spend(n.type));
  for (const n of list.filter((x) => !(gone.has(x.key) && x.at <= now) && !(FOLLOWS_QUIET.has(x.type as NotifyType) && inQuiet(new Date(x.at), s.quiet))).sort((a, b) => rank(a) - rank(b) || a.at - b.at)) {
    if (kept.length + counts.length >= cap) break;
    if ((used.get(budgetOf.get(n.type as NotifyType)!) ?? 0) >= (s.budgets?.[budgetOf.get(n.type as NotifyType)!] ?? 99)) continue;
    if (['water', 'move', 'reset'].includes(n.type) && kept.some((k) => Math.abs(k.at - n.at) < 20 * 60_000)) continue;
    kept.push(n); spend(n.type);
  }
  return kept;
}

export function whenText(t: number, now: number): string {
  const d = dayKey(t), n = daysBetween(dayKey(now), d);
  const time = new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return n === 0 ? time : n === 1 ? `Tomorrow, ${time}` : `${new Date(t).toLocaleDateString('en-GB', n < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'short' })}, ${time}`;
}
