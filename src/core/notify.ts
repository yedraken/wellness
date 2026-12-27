import { addDays, at, dayKey, daysBetween, fromKey, mins, weekStart } from './dates';
import { nextPlanDay, sessionsIn, streak, weeklyTarget, counted, lastSessionDay } from './stats';
import { plan } from './plans';
import { SLOTS, type SlotId } from './rewards';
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
  | 'water' | 'food' | 'weigh' | 'breathe' | 'winddown' | 'move' | 'recap' | 'backup' | 'study' | 'cardio' | 'ready' | 'stretch' | 'bag' | 'streak' | 'challenge';

export interface TypeSetting { on: boolean; time?: string; from?: string; to?: string; every?: number; days?: number[] }
export interface Custom { id: string; title: string; time: string; days: number[]; on: boolean }
export interface NotifySettings {
  types: Record<NotifyType, TypeSetting>;
  quiet: { on: boolean; from: string; to: string };
  /** Most automatic reminders in a day. Your own reminders and the rest timer don't count. */
  cap: number;
  custom: Custom[];
}
export type Preset = 'few' | 'plenty' | 'all';

export interface TypeInfo { id: NotifyType; name: string; about: string; group: string; fields: ('time' | 'window' | 'every' | 'days')[] }
export const TYPE_INFO: TypeInfo[] = [
  { id: 'workout', group: 'Training', name: 'Training time', about: 'On your training days, with what’s up today', fields: ['time'] },
  { id: 'prep', group: 'Training', name: 'Pack your kit', about: 'The evening before a training day', fields: ['time'] },
  { id: 'nudge', group: 'Training', name: 'Still time today', about: 'If you haven’t trained yet, offers the 15-minute version', fields: ['time'] },
  { id: 'rest', group: 'Training', name: 'Rest timer', about: 'Buzzes when it’s time for the next set', fields: [] },
  { id: 'unfinished', group: 'Training', name: 'Workout left open', about: 'If you stop logging for 45 minutes', fields: [] },
  { id: 'week', group: 'Training', name: 'Week’s nearly over', about: 'Saturday and Sunday, if you can still hit your target', fields: ['time'] },
  { id: 'records', group: 'Training', name: 'New bests', about: 'The morning after you set one', fields: ['time'] },
  { id: 'recovery', group: 'Training', name: 'Rest days', about: 'A gentle idea the day after training', fields: ['time'] },
  { id: 'ready', group: 'Training', name: 'Muscles ready again', about: 'Once, when everything from your last workout has recovered', fields: ['window'] },
  { id: 'cardio', group: 'Training', name: 'Cardio', about: 'Skipped once you’ve done 150 active minutes that week', fields: ['time', 'days'] },
  { id: 'stretch', group: 'Training', name: 'Stretch', about: 'For whichever tight spot has had the least time. Skipped if you’ve already stretched', fields: ['time', 'days'] },
  { id: 'comeback', group: 'Training', name: 'Welcome back', about: 'After 5, 10 and 20 days away, never more', fields: ['time'] },
  { id: 'water', group: 'Food and body', name: 'Water', about: 'Stops once you reach your target', fields: ['window', 'every'] },
  { id: 'food', group: 'Food and body', name: 'Log calories and protein', about: 'Only if you haven’t yet', fields: ['time'] },
  { id: 'weigh', group: 'Food and body', name: 'Weigh-in', about: 'Same time each week gives the clearest trend', fields: ['time', 'days'] },
  { id: 'move', group: 'Food and body', name: 'Stand and move', about: 'Every hour or so on workdays', fields: ['window', 'every'] },
  { id: 'study', group: 'Mind', name: 'Study time', about: 'A nudge to start one block. Skipped if you’ve already studied', fields: ['time', 'days'] },
  { id: 'breathe', group: 'Mind', name: 'Breathing break', about: 'Skipped if you’ve already done one', fields: ['time'] },
  { id: 'winddown', group: 'Mind', name: 'Wind down', about: 'A cue to put the phone away', fields: ['time'] },
  { id: 'bag', group: 'Rewards', name: 'Gym bags', about: 'When each one turns up: morning, midday, afternoon and evening', fields: [] },
  { id: 'streak', group: 'Rewards', name: 'Keep your run going', about: 'In the evening, if you haven’t opened Wellness that day', fields: ['time'] },
  { id: 'challenge', group: 'Rewards', name: 'Nearly there', about: 'If you’ve started today’s challenges and not finished', fields: ['time'] },
  { id: 'recap', group: 'Looking after things', name: 'Weekly recap', about: 'Sunday evening', fields: ['time'] },
  { id: 'backup', group: 'Looking after things', name: 'Back up your data', about: 'If nothing’s been backed up for two weeks', fields: ['time'] },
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
};
const ON: Record<Preset, NotifyType[]> = {
  few: ['workout', 'rest', 'unfinished', 'week', 'comeback', 'backup'],
  plenty: ['workout', 'rest', 'unfinished', 'week', 'comeback', 'backup', 'prep', 'nudge', 'records', 'water', 'food', 'weigh', 'breathe', 'recap', 'ready', 'stretch', 'bag', 'streak', 'challenge'],
  all: TYPE_INFO.map((t) => t.id),
};
export const CAPS: Record<Preset, number> = { few: 3, plenty: 13, all: 20 };
export const PRESETS: { id: Preset; name: string; about: string }[] = [
  { id: 'few', name: 'A few', about: 'Training days and the rest timer' },
  { id: 'plenty', name: 'Plenty', about: 'Adds gym bags, water, food, stretching, breathing, weigh-ins and new bests' },
  { id: 'all', name: 'Everything', about: 'Adds cardio, study time, moving, rest days and wind-down' },
];
/** Switches types on and off but keeps any times you've changed. */
export function applyPreset(preset: Preset, cur?: NotifySettings): NotifySettings {
  const types = {} as Record<NotifyType, TypeSetting>;
  for (const t of TYPE_INFO) types[t.id] = { ...BASE[t.id], ...cur?.types[t.id], on: ON[preset].includes(t.id) };
  return { types, quiet: cur?.quiet ?? { on: true, from: '22:00', to: '07:00' }, cap: CAPS[preset], custom: cur?.custom ?? [] };
}
export function presetOf(s: NotifySettings): Preset | null {
  return (['few', 'plenty', 'all'] as Preset[]).find((p) => TYPE_INFO.every((t) => s.types[t.id].on === ON[p].includes(t.id))) ?? null;
}

/** Settings saved before a type existed: it follows whichever of the three you were on, or is on if you'd made your own mix. */
export function catchUp(n: NotifySettings): NotifySettings {
  const known = TYPE_INFO.filter((t) => n.types[t.id]);
  if (known.length === TYPE_INFO.length) return n;
  const p = (['few', 'plenty', 'all'] as Preset[]).find((x) => known.every((t) => n.types[t.id].on === ON[x].includes(t.id))) ?? 'plenty';
  const types = Object.fromEntries(TYPE_INFO.map((t) => [t.id, { ...BASE[t.id], ...(n.types[t.id] ?? { on: ON[p].includes(t.id) }) }])) as NotifySettings['types'];
  return { ...n, types, cap: n.cap === { few: 3, plenty: 9, all: 16 }[p] ? CAPS[p] : n.cap };
}

export type ActionId = 'start' | 'lazy' | 'snooze' | 'water' | 'food' | 'breathe' | 'study' | 'open' | 'cardio' | 'build' | 'stretch';
export const ACTION_NAMES: Record<ActionId, string> = {
  start: 'Start', lazy: '15-min version', snooze: 'In 30 min', water: 'Add 250 ml', food: 'Log it', breathe: 'Breathe', study: 'Start', open: 'Open', cardio: 'Log it', build: 'Build one', stretch: 'Start',
};
export const ACTIONS: Record<NotifyType | 'custom', ActionId[]> = {
  workout: ['start', 'lazy', 'snooze'], nudge: ['lazy', 'snooze'], week: ['start', 'lazy'], comeback: ['lazy', 'start'], water: ['water', 'snooze'],
  food: ['food', 'snooze'], breathe: ['breathe', 'snooze'], winddown: ['breathe'], recovery: ['breathe'], study: ['study', 'snooze'], unfinished: ['open'],
  cardio: ['cardio', 'snooze'], ready: ['start', 'build'], stretch: ['stretch', 'snooze'], prep: [], rest: [], records: [], weigh: ['snooze'], move: [], recap: [], backup: [], bag: [], streak: [], challenge: [], custom: ['snooze'],
};
export interface Planned { id: number; key: string; type: NotifyType | 'custom'; at: number; title: string; body: string; route: string }

export interface NotifyContext {
  now: number;
  profile: Profile;
  settings: NotifySettings;
  sessions: Session[];
  fuelDays: Set<string>;
  bodyDays: Set<string>;
  mindDays: Set<string>;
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
}

/** Stable positive 31-bit id, clear of the reserved low numbers. */
export function idFor(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return ((h >>> 0) % 2_000_000_000) + 1000;
}
export const REST_ID = 1;
export const PLAYING_ID = 2;
export const STUDY_ID = 10; // and the ones after it, one for each change still to come
export const STUDY_IDS = 24;
/** While you're studying, everything except your own reminders waits. Held ones are dropped, not saved up. */
export const hold = (list: Planned[], until: number) => list.filter((n) => n.at >= until || n.type === 'custom');

export function inQuiet(d: Date, q: NotifySettings['quiet']): boolean {
  if (!q.on || q.from === q.to) return false;
  const m = d.getHours() * 60 + d.getMinutes(), a = mins(q.from), b = mins(q.to);
  return a < b ? m >= a && m < b : m >= a || m < b;
}

// When there's a daily cap, the ones lower down this list go first.
const PRIORITY: NotifyType[] = ['workout', 'week', 'nudge', 'comeback', 'food', 'weigh', 'records', 'recap', 'ready', 'streak', 'prep', 'cardio', 'stretch', 'challenge', 'bag', 'study', 'breathe', 'winddown', 'backup', 'water', 'recovery', 'move'];
const HORIZON = 7;
/** When a bag's reminder goes off: a while after it turns up, at a civilised time. */
const BAG_AT: Record<SlotId, string> = { morning: '08:15', midday: '12:15', afternoon: '15:30', evening: '18:30' };
const pick = (list: string[], seed: string) => list[idFor(seed) % list.length];

export function planNotifications(c: NotifyContext): Planned[] {
  const { settings: s, profile: p, sessions } = c;
  const T = s.types;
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

  for (let i = 0; i < HORIZON; i++) {
    const d = addDays(today, i);
    const cand: Planned[] = [];
    const add = (type: NotifyType, time: string, title: string, body: string, route = '/', n = 0) => {
      const key = `${type}:${d}:${n}`;
      cand.push({ id: idFor(key), key, type, at: at(d, time).getTime(), title, body, route });
    };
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
        if (need > 0 && need <= left && !did) add('week', T.week.time!, need === 1 ? 'One more hits your week' : `${need} more hits your week`, 'Any session counts, including a lazy one.', '/train');
      }
    }
    if (T.records.on) {
      const b = c.bests[addDays(d, -1)];
      if (b?.length) add('records', T.records.time!, b.length === 1 ? 'New best yesterday' : `${b.length} new bests yesterday`, b.slice(0, 3).join('. ') + '.', '/progress');
    }

    if (T.water.on && !(i === 0 && c.waterToday >= p.waterTarget)) {
      const every = Math.max(30, T.water.every!);
      let n = 0;
      for (let m = mins(T.water.from!); m <= mins(T.water.to!); m += every, n++) {
        const time = `${Math.floor(m / 60)}:${m % 60}`;
        if (i === 0 && c.lastDrink && at(d, time).getTime() - c.lastDrink < 45 * 60_000 && at(d, time).getTime() > c.now) continue;
        add('water', time, 'Time for some water', i === 0 && c.waterToday ? `${litres(c.waterToday)} of ${litres(p.waterTarget)} so far.` : pick(['A glass now beats a litre at bedtime.', 'Top up your bottle.', 'Have a few good gulps.'], `${d}${n}`), '/food', n);
      }
    }
    if (T.move.on && [1, 2, 3, 4, 5].includes(fromKey(d).getDay())) {
      let n = 0;
      for (let m = mins(T.move.from!); m <= mins(T.move.to!); m += Math.max(30, T.move.every!), n++) add('move', `${Math.floor(m / 60)}:${m % 60}`, 'Stand up for a minute', pick(['Ten band pull-aparts if there’s one nearby.', 'Walk to the furthest kettle.', 'Roll your shoulders and look out of a window.', 'Ten slow squats, then sit back down.'], `${d}${n}`), '/', n);
    }
    if (T.food.on && !c.fuelDays.has(d)) add('food', T.food.time!, 'Copy over today’s food', 'Calories and protein from your food app. Takes five seconds.', '/food');
    if (T.weigh.on && !c.bodyDays.has(d) && (T.weigh.days ?? []).includes(fromKey(d).getDay())) add('weigh', T.weigh.time!, 'Weigh-in day', 'Before breakfast if you can. One number doesn’t matter; the trend does.', '/progress');
    if (T.breathe.on && !c.mindDays.has(d)) add('breathe', T.breathe.time!, 'Take three minutes', pick(['In for four, out for six. That’s all.', 'Slow your breathing and let your shoulders drop.'], d), '/breathe');
    if (T.study.on && !c.studyDays?.has(d) && (T.study.days ?? []).includes(fromKey(d).getDay())) add('study', T.study.time!, 'Just five minutes?', 'Pick one thing and start small. You can stop after that.', '/study');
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
    if (T.winddown.on) add('winddown', T.winddown.time!, 'Time to wind down', 'Sleep does more for your lifts than one more scroll.', '/breathe');
    if (T.recap.on && fromKey(d).getDay() === 0) {
      const wk = sessionsIn(weekStart(d), sessions).length, target = weeklyTarget(p), st = streak(sessions, target, d);
      add('recap', T.recap.time!, 'Your week in review', weekStart(d) === weekStart(today) && wk ? `${wk} of ${target} sessions done${wk >= target && st.weeks > 1 ? `, ${st.weeks} weeks in a row` : ''}.` : 'See what you did and what’s next.', '/progress');
    }
    if (T.backup.on) {
      const from = c.lastBackup ? dayKey(c.lastBackup) : done.reduce<string | null>((a, x) => (!a || x.day < a ? x.day : a), null);
      const due = from ? addDays(from, 14) : null;
      if (due && (d === due || (due < d && daysBetween(due, d) % 7 === 0))) add('backup', T.backup.time!, 'Back up your training log', 'It’s only on this device at the moment. Two taps in Settings.', '/settings');
    }

    out.push(...thin(cand, s));
  }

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
      if (!inQuiet(time, s.quiet)) out.push({ id: idFor(key), key, type: 'comeback', at: time.getTime(), title, body, route: '/train?place=lazy' });
    });
  }
  if (T.unfinished.on && active) {
    const t = new Date(active.lastTouch + 45 * 60_000);
    out.push({ id: idFor('unfinished'), key: 'unfinished', type: 'unfinished', at: t.getTime(), title: 'Still training?', body: 'Your workout’s open. Finish it to save your numbers.', route: '/train' });
  }
  for (let i = 0; i < HORIZON; i++) {
    const d = addDays(today, i);
    for (const r of s.custom) if (r.on && r.days.includes(fromKey(d).getDay())) {
      const key = `custom:${r.id}:${d}`;
      out.push({ id: idFor(key), key, type: 'custom', at: at(d, r.time).getTime(), title: r.title, body: 'Your own reminder', route: '/' });
    }
  }
  return out.filter((n) => n.at > c.now + 1000).sort((a, b) => a.at - b.at);
}

const litres = (ml: number) => `${(ml / 1000).toFixed(ml % 1000 && ml % 100 ? 2 : 1)} litres`;
/** Interval reminders follow quiet hours. A time you set yourself is kept, even late at night. */
const FOLLOWS_QUIET = new Set<NotifyType>(['bag', 'water', 'move', 'ready', 'week', 'recovery', 'records', 'backup', 'recap', 'nudge']);

/** Applies quiet hours, spacing and the daily cap to a whole day, so re-planning at 3pm doesn't hand out a fresh allowance. */
function thin(list: Planned[], s: NotifySettings): Planned[] {
  const kept: Planned[] = [];
  const rank = (n: Planned) => PRIORITY.indexOf(n.type as NotifyType);
  for (const n of list.filter((x) => !(FOLLOWS_QUIET.has(x.type as NotifyType) && inQuiet(new Date(x.at), s.quiet))).sort((a, b) => rank(a) - rank(b) || a.at - b.at)) {
    if (kept.length >= s.cap) break;
    if ((n.type === 'water' || n.type === 'move') && kept.some((k) => Math.abs(k.at - n.at) < 20 * 60_000)) continue;
    kept.push(n);
  }
  return kept;
}

export function whenText(t: number, now: number): string {
  const d = dayKey(t), n = daysBetween(dayKey(now), d);
  const time = new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return n === 0 ? time : n === 1 ? `Tomorrow, ${time}` : `${new Date(t).toLocaleDateString('en-GB', n < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'short' })}, ${time}`;
}
