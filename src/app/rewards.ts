import { useSyncExternalStore } from 'react';
import { dayKey } from '../core/dates';
import { rewards, roll, type Bag, type Rewards } from '../core/rewards';
import { item } from '../core/plates';
import { desk, looking, onLook } from './desk';
import { pop } from './sound';
import { onWrite, put, setProfile, state, type State } from './store';

let memo: { st: State; min: number; r: Rewards } | null = null;
export function myRewards(now = Date.now()): Rewards {
  const st = state(), min = Math.floor(now / 60_000);
  if (memo?.st === st && memo.min === min) return memo.r;
  const r = rewards({ visits: st.list('visit'), bags: st.list('bag'), sessions: st.sessions, cardio: st.list('cardio'), stretch: st.list('stretch'), mind: st.list('mind'), study: st.list('study'), water: st.list('water'), sore: st.list('sore'), waterTarget: st.profile.waterTarget }, now);
  memo = { st, min, r };
  return r;
}
export const rewardsOn = () => !state().profile.noRewards;

/** Opens a bag. The same bag on two devices is one entry, so it can't pay out twice. */
export function openBag(id: string): Bag | null {
  const r = myRewards();
  if (!r.ready.some((b) => b.id === id)) return null;
  const got: Bag = { day: dayKey(), at: Date.now(), ...roll(r.owned, r.dry, id === 'bag:welcome') };
  put(id, 'bag', got);
  return got;
}
export const MAX_ON = 7;
export const isWorn = (id: string) => { const p = state().profile; return p.bar === id || !!p.plates?.includes(id); };
/** Puts something you've found on your bar, or takes it off. There's room for seven plates, one for each day. */
export function wear(id: string) {
  const p = state().profile, on = isWorn(id);
  if (item(id)?.bar) setProfile({ bar: on ? undefined : id });
  else setProfile({ plates: on ? p.plates!.filter((x) => x !== id) : [...(p.plates ?? []), id].slice(-MAX_ON) });
}

// ── Saying well done. Held back while you're mid-workout, stretching, breathing or studying, then shown when you're out.
export type Cheer = { key: number; kind: 'chalk' | 'challenge' | 'level' | 'trophy' | 'day'; title: string; body?: string; big?: boolean };
let queue: Cheer[] = [], key = 0, held = false, before: Rewards | null = null;
const NONE: Cheer[] = [];
const subs = new Set<() => void>();
const say = (c: Omit<Cheer, 'key'>) => { queue = [...queue.filter((q) => q.kind !== 'chalk'), { ...c, key: ++key }]; subs.forEach((f) => f()); };
export const useCheers = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => (held ? NONE : queue));
/** While a bag's being opened: they'd be hidden behind it. */
export const holdCheers = (v: boolean) => { held = v; subs.forEach((f) => f()); };
export const heard = (k: number) => { queue = queue.filter((c) => c.key !== k); subs.forEach((f) => f()); };

/** For the end of a sleep session: whatever's earned waits, and nothing makes a sound. */
let mute = false;
export function quietly<T>(f: () => T): T { mute = true; try { return f(); } finally { mute = false; } }
function compare(mine: boolean) {
  const a = before, r = (before = myRewards());
  if (!a || !mine || !rewardsOn()) return;
  const more = r.chalk - a.chalk, bag = r.opened > a.opened, arrived = r.run.today && !a.run.today;
  if (arrived) say({ kind: 'day', title: r.run.days === 1 ? (r.run.best > 1 ? 'Good to have you back' : 'Day 1') : `Day ${r.run.days} in a row`, body: r.run.covered ? `A spare day covered you. +${more} chalk` : r.run.days === 1 && r.run.best > 1 ? `Your best is ${r.run.best} days. +${more} chalk` : `+${more} chalk` });
  for (const c of r.challenges) if (c.done && !a.challenges.find((x) => x.id === c.id)?.done) say({ kind: 'challenge', title: 'Challenge done', body: c.text });
  if (r.swept && !a.swept) say({ kind: 'challenge', title: 'All three done', body: 'There’s an extra bag for you.', big: true });
  for (const t of r.trophies) if (t.have >= t.need && (a.trophies.find((x) => x.id === t.id)?.have ?? 0) < t.need) say({ kind: 'trophy', title: `Trophy: ${t.name}`, body: t.about });
  if (r.level.level > a.level.level) say({ kind: 'level', title: `Level ${r.level.level}`, body: r.level.rank === a.level.rank ? 'There’s a bag for you.' : `You’re now: ${r.level.rank.toLowerCase()}. There’s a bag for you.`, big: true });
  else if (more > 0 && !bag && !arrived) { say({ kind: 'chalk', title: `+${more} chalk` }); }
  if (more > 0 && !bag && !mute) pop();
}
/** Opening the app is what counts, so starting quietly by the clock doesn't. */
function visit() {
  const st = state(), day = dayKey();
  if (!st.profile.setupDone || !rewardsOn() || !looking() || st.get('visit', `visit:${day}`)) return;
  put(`visit:${day}`, 'visit', { day, at: Date.now() });
}
export function startRewards() {
  before = myRewards();
  onWrite((mine) => { compare(mine); queueMicrotask(visit); });
  onLook(visit);
  if (desk) void desk.look().then(() => visit()); else visit();
  setInterval(visit, 60_000); // past midnight with the app open
}
