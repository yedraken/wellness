import { addDays, dayKey, daysBetween } from './dates';
import { ITEMS, item, TIERS, tierOf, type Tier } from './plates';
import { volume } from './overload';
import { working } from './progress';
import { counted } from './stats';
import type { Cardio, Mind, Session, Sore, Study, Water } from './types';
import type { StretchLog } from './stretch';

/**
 * Rewards for turning up. Almost everything is worked out from what's already logged, so it can't drift, it syncs by
 * itself, and training you did before any of this existed counts too. Only two things are saved: the days you opened
 * the app, and the bags you've opened.
 *
 * What it won't do: reward eating less, weighing less, drinking past your target, or a second workout in a day. The
 * bags shut at night. A missed day is covered by a spare, and coming back after a gap gets you a bag, not a telling-off.
 */
export interface Visit { day: string; at: number }
export interface Bag { /** The day it was opened. */ day: string; at: number; /** What was in it: a plate or bar, or chalk. */ item?: string; chalk: number; tier: Tier }

export interface Log { visits: Visit[]; bags: (Bag & { id: string })[]; sessions: Session[]; cardio: Cardio[]; stretch: StretchLog[]; mind: Mind[]; study: Study[]; water: Water[]; sore: Sore[]; waterTarget: number }

// ── One day, added up
export interface Day { trained: boolean; workoutMins: number; cardio: number; stretch: number; breathe: number; study: number; water: number; ticked: boolean; felt: boolean; bags: number; /** Deep focus blocks of 15 minutes or more, seen through. */ locked: number; /** Weight times reps. */ lifted: number }
const none = (): Day => ({ trained: false, workoutMins: 0, cardio: 0, stretch: 0, breathe: 0, study: 0, water: 0, ticked: false, felt: false, bags: 0, locked: 0, lifted: 0 });
export function days(l: Log): Map<string, Day> {
  const m = new Map<string, Day>();
  const on = (d: string) => { let x = m.get(d); if (!x) m.set(d, (x = none())); return x; };
  l.visits.forEach((v) => on(v.day));
  counted(l.sessions).forEach((s) => { const d = on(s.day); d.trained = true; d.workoutMins += Math.min(180, Math.max(1, ((s.end ?? s.start) - s.start) / 60_000)); d.lifted += s.slots.reduce((a, x) => a + volume(working(x)), 0); });
  l.cardio.forEach((c) => { on(c.day).cardio += c.mins; });
  l.stretch.forEach((s) => { on(s.day).stretch += s.secs / 60; });
  l.mind.forEach((s) => { on(s.day).breathe += s.secs / 60; });
  l.study.forEach((s) => { const d = on(s.day); d.study += s.secs / 60; if (s.finished) d.ticked = true; if (s.deep && !s.early && s.secs >= 890) d.locked++; });
  l.water.forEach((w) => { on(w.day).water += w.ml; });
  l.sore.forEach((s) => { on(dayKey(s.at)).felt = true; });
  l.bags.forEach((b) => { on(b.day).bags++; });
  return m;
}
/** Chalk for what you did in a day. Each thing has a ceiling, so one good session beats grinding. */
export const earned = (d: Day, waterTarget: number): number => (d.trained ? 60 : 0) + Math.min(40, Math.floor(d.cardio)) + Math.min(30, Math.floor(d.stretch) * 2) + Math.min(20, Math.floor(d.breathe) * 5) + Math.min(120, Math.floor(d.study)) + Math.min(30, d.locked * 15) + Math.floor(Math.min(d.water, waterTarget) / 250) * 2;

// ── Turning up
export interface Run { days: number; best: number; spares: number; /** Yesterday (or before) was covered by a spare. */ covered: boolean; /** Days missed before today's return. */ away: number; today: boolean }
export const MAX_SPARES = 2;
/** Days in a row you've opened the app. Seven in a row earns a spare, which covers a missed day by itself. */
export function run(visits: Visit[], today: string): Run & { each: Map<string, number> } {
  const list = [...new Set(visits.map((v) => v.day))].filter((d) => d <= today).sort(), each = new Map<string, number>();
  let n = 0, best = 0, spares = 1, covered = false, away = 0, last = '';
  const gap = (d: string) => {
    const missed = daysBetween(last, d) - 1;
    covered = false; away = 0;
    if (missed <= 0) return;
    if (missed <= spares) { spares -= missed; covered = true; } else { away = missed; n = 0; spares = 1; }
  };
  for (const d of list) { if (last) gap(d); n++; if (n % 7 === 0) spares = Math.min(MAX_SPARES, spares + 1); best = Math.max(best, n); each.set(d, n); last = d; }
  const here = last === today;
  if (last && !here) { const was = n; gap(today); if (away) { return { days: 0, best, spares, covered: false, away, today: false, each }; } n = was; }
  return { days: n, best, spares, covered, away, today: here, each };
}
/** Opening the app: 5 chalk on day one, rising to 30 from day six. */
export const visitChalk = (n: number) => 5 * Math.min(6, Math.max(1, n));

// ── Levels
export const costOf = (level: number) => Math.min(600, 60 + 30 * (level - 1));
const RANKS = ['Fresh chalk', 'Warm-up set', 'Regular', 'Working set', 'Plate loader', 'Spotter', 'Heavy hitter', 'Iron regular', 'Gym fixture', 'Record holder', 'Hall of famer', 'Living legend'];
export interface Level { level: number; into: number; need: number; rank: string }
export function levelOf(chalk: number): Level {
  let level = 1, left = Math.max(0, chalk);
  while (left >= costOf(level)) { left -= costOf(level); level++; }
  return { level, into: left, need: costOf(level), rank: RANKS[Math.min(RANKS.length - 1, Math.floor((level - 1) / 4))] };
}

// ── Bags. Four a day that are there for a while, and ones you earn, which wait for you.
export const SLOTS = [{ id: 'morning', name: 'Morning bag', from: 5, to: 11 }, { id: 'midday', name: 'Midday bag', from: 11, to: 15 }, { id: 'afternoon', name: 'Afternoon bag', from: 15, to: 18 }, { id: 'evening', name: 'Evening bag', from: 18, to: 22 }] as const;
export type SlotId = (typeof SLOTS)[number]['id'];
export const bagId = (day: string, what: string) => `bag:${day}:${what}`;
export interface Ready { id: string; name: string; why: string; /** Goes at this hour if it isn't opened. */ until?: number }
/** When the next timed bag turns up. */
export function nextBag(now: number): number {
  const d = new Date(now), h = d.getHours(), s = SLOTS.find((x) => x.from > h), day = dayKey(now);
  const [y, m, dd] = (s ? day : addDays(day, 1)).split('-').map(Number);
  return new Date(y, m - 1, dd, s ? s.from : SLOTS[0].from).getTime();
}
const KEEP = 14;

// ── Three small challenges a day, the same three on every device
export interface Challenge { id: string; text: string; have: number; need: number; unit: string; done: boolean; route: string }
type Make = { id: string; text: string; need: number; unit: string; route: string; have: (d: Day) => number };
const EASY: Make[] = [
  { id: 'bags2', text: 'Open two gym bags', need: 2, unit: '', route: '/rewards', have: (d) => d.bags },
  { id: 'feel', text: 'Say how one muscle feels', need: 1, unit: '', route: '/train/recovery', have: (d) => (d.felt ? 1 : 0) },
  { id: 'breathe1', text: 'Breathe for one minute', need: 1, unit: 'min', route: '/breathe', have: (d) => d.breathe },
  { id: 'water', text: 'Log 750 ml of water', need: 750, unit: 'ml', route: '/food', have: (d) => d.water },
  { id: 'bags3', text: 'Open three gym bags', need: 3, unit: '', route: '/rewards', have: (d) => d.bags },
];
const BODY: Make[] = [
  { id: 'stretch5', text: 'Stretch for five minutes', need: 5, unit: 'min', route: '/train/stretch', have: (d) => d.stretch },
  { id: 'move15', text: 'Move for 15 minutes, any way you like', need: 15, unit: 'min', route: '/', have: (d) => d.workoutMins + d.cardio + d.stretch },
  { id: 'stretch8', text: 'Stretch for eight minutes', need: 8, unit: 'min', route: '/train/stretch', have: (d) => d.stretch },
];
const HEAD: Make[] = [
  { id: 'study15', text: 'Study for 15 minutes', need: 15, unit: 'min', route: '/study', have: (d) => d.study },
  { id: 'breathe3', text: 'Breathe for three minutes', need: 3, unit: 'min', route: '/breathe', have: (d) => d.breathe },
  { id: 'study25', text: 'Study for 25 minutes', need: 25, unit: 'min', route: '/study', have: (d) => d.study },
  { id: 'study5', text: 'Study for just five minutes', need: 5, unit: 'min', route: '/study', have: (d) => d.study },
];
export const CHALLENGE_CHALK = 15;
const daySeed = (k: string) => daysBetween('2026-01-01', k);
export function challenges(day: string, d: Day = none()): Challenge[] {
  const n = Math.abs(daySeed(day)), three = [EASY[n % EASY.length], BODY[(n + Math.floor(n / 3)) % BODY.length], HEAD[(n + Math.floor(n / 5)) % HEAD.length]];
  return three.map(({ have, ...c }) => { const h = have(d); return { ...c, have: Math.min(c.need, Math.floor(h)), done: h >= c.need }; });
}

// ── What's in a bag
export const PROMISE = 3;
/** Every third bag, at the latest, has something new in it for as long as there's something left to find. */
export function roll(owned: Set<string>, dry: number, first: boolean, rand: () => number = Math.random): Pick<Bag, 'item' | 'chalk' | 'tier'> {
  let r = rand() * 100, tier: Tier = 'common';
  for (const t of TIERS) { if (r < t.odds) { tier = t.id; break; } r -= t.odds; }
  if (first && tier === 'common') tier = 'rare';
  const left = ITEMS.filter((x) => !owned.has(x.id));
  if (left.length && (first || dry >= PROMISE - 1 || rand() < 0.45)) {
    // If there's none left at that rarity, take the nearest one below it, then above.
    const at = TIERS.findIndex((t) => t.id === tier), order = [...TIERS.slice(0, at + 1).reverse(), ...TIERS.slice(at + 1)];
    for (const t of order) { const l = left.filter((x) => x.tier === t.id); if (l.length) { const it = l[Math.min(l.length - 1, Math.floor(rand() * l.length))]; return { item: it.id, chalk: 5, tier: t.id }; } }
  }
  return { chalk: tierOf(tier).chalk, tier };
}
/** How many bags in a row had only chalk in them, newest first. */
export const dryRun = (bags: Bag[]) => { let n = 0; for (const b of [...bags].sort((a, c) => c.at - a.at)) { if (b.item) break; n++; } return n; };

// ── Trophies
export interface Trophy { id: string; name: string; about: string; have: number; need: number }
function trophies(l: Log, m: Map<string, Day>, r: Run, owned: Set<string>, swept: number): Trophy[] {
  const all = [...m.values()], sum = (f: (d: Day) => number) => Math.floor(all.reduce((a, d) => a + f(d), 0)), n = counted(l.sessions).length;
  const places = new Set(counted(l.sessions).map((s) => s.place)).size, wet = all.filter((d) => d.water >= l.waterTarget).length;
  const t = (id: string, name: string, about: string, have: number, need: number): Trophy => ({ id, name, about, have: Math.min(have, need), need });
  return [
    t('w1', 'First plate on', 'Finish a workout', n, 1), t('w10', 'Double figures', 'Finish 10 workouts', n, 10), t('w50', 'Half a hundred', 'Finish 50 workouts', n, 50), t('w100', 'The hundred club', 'Finish 100 workouts', n, 100),
    t('places', 'Works anywhere', 'Train in the gym, with bands, with no kit and on a lazy day', places, 4),
    t('d3', 'Three in a row', 'Open the app three days running', r.best, 3), t('d7', 'A full week', 'Seven days running', r.best, 7), t('d30', 'A full month', '30 days running', r.best, 30), t('d100', 'Part of the furniture', '100 days running', r.best, 100),
    t('st1', 'An hour looser', 'Stretch for an hour in all', sum((d) => d.stretch), 60), t('st10', 'Touching toes', 'Stretch for 10 hours in all', sum((d) => d.stretch), 600),
    t('s5', 'Head down', 'Study for 5 hours in all', sum((d) => d.study), 300), t('s50', 'Library regular', 'Study for 50 hours in all', sum((d) => d.study), 3000),
    t('l10', 'Locked in', 'See through 10 deep focus blocks', sum((d) => d.locked), 10), t('l50', 'Do not disturb', 'See through 50 deep focus blocks', sum((d) => d.locked), 50),
    t('t10', 'Double decker', 'Lift 12 tonnes in all, about one bus', Math.floor(sum((d) => d.lifted) / 1000), 12), t('t100', 'Blue whale', 'Lift 150 tonnes in all', Math.floor(sum((d) => d.lifted) / 1000), 150),
    t('b30', 'Deep breath', 'Breathe for 30 minutes in all', sum((d) => d.breathe), 30), t('h7', 'Well watered', 'Reach your water target on 7 days', wet, 7),
    t('c1', 'Clean sweep', 'Finish all three challenges in a day', swept, 1), t('c15', 'Clean sweeper', 'Do that on 15 days', swept, 15),
    t('p10', 'Starter set', 'Find 10 plates or bars', owned.size, 10), t('p25', 'Proper collection', 'Find 25', owned.size, 25), t('pall', 'Full rack', 'Find every one', owned.size, ITEMS.length),
    t('leg', 'One in a hundred, ish', 'Find a legendary', [...owned].some((x) => item(x)?.tier === 'legendary') ? 1 : 0, 1),
  ];
}

// ── All of it, for now
export interface Rewards { chalk: number; level: Level; run: Run; ready: Ready[]; next: number; challenges: Challenge[]; swept: boolean; owned: Set<string>; dry: number; trophies: Trophy[]; opened: number }
export function rewards(l: Log, now: number): Rewards {
  const today = dayKey(now), m = days(l), r = run(l.visits, today), start = l.visits.reduce<string | null>((a, v) => (!a || v.day < a ? v.day : a), null) ?? today;
  let before = 0, chalk = 0, swept = 0;
  const sweep = new Set<string>();
  for (const [d, x] of m) {
    if (d > today) continue; // another device's clock is ahead
    const e = earned(x, l.waterTarget); chalk += e;
    if (d < start) { before += e; continue; }
    const v = r.each.get(d); if (v) chalk += visitChalk(v);
    const done = challenges(d, x).filter((c) => c.done).length; chalk += done * CHALLENGE_CHALK;
    if (done === 3) { swept++; sweep.add(d); }
  }
  chalk += l.bags.reduce((a, b) => a + b.chalk, 0);
  const level = levelOf(chalk), had = new Set(l.bags.map((b) => b.id)), h = new Date(now).getHours();
  const owned = new Set(l.bags.flatMap((b) => (b.item && item(b.item) ? [b.item] : [])));
  const ready: Ready[] = [], add = (id: string, name: string, why: string, until?: number) => { if (!had.has(id)) ready.push({ id, name, why, ...(until ? { until } : {}) }); };
  if (l.visits.length) {
    add('bag:welcome', 'Welcome bag', 'Something good, to start you off');
    const s = SLOTS.find((x) => h >= x.from && h < x.to);
    if (s) add(bagId(today, s.id), s.name, 'For turning up', s.to);
    if (r.away >= 3 && r.today) add(bagId(today, 'back'), 'Welcome back bag', 'Good to see you');
    for (let i = 0; i < KEEP; i++) {
      const d = addDays(today, -i), x = m.get(d);
      if (d < start || !x) continue;
      if (x.trained) add(bagId(d, 'workout'), 'Workout bag', i ? 'For a workout you did' : 'For today’s workout');
      if (x.study >= 25) add(bagId(d, 'study'), 'Study bag', 'For 25 minutes of studying');
      if (x.stretch >= 8) add(bagId(d, 'stretch'), 'Stretch bag', 'For a good stretch');
      if (sweep.has(d)) add(bagId(d, 'sweep'), 'Clean sweep bag', 'For all three challenges');
    }
    for (let n = Math.max(2, levelOf(before).level + 1); n <= level.level; n++) add(`bag:level:${n}`, `Level ${n} bag`, `For reaching level ${n}`);
  }
  const { each: _each, ...now_ } = r;
  return { chalk, level, run: now_, ready, next: nextBag(now), challenges: challenges(today, m.get(today)), swept: sweep.has(today), owned, dry: dryRun(l.bags), trophies: trophies(l, m, now_, owned, swept), opened: l.bags.length };
}
