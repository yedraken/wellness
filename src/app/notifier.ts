import { totalOf } from '../core/loosen';
import { activeGoal } from './stretch';
import { LocalNotifications } from '@capacitor/local-notifications';
import { activeMinutes } from '../core/cardio';
import { addDays, dayKey, weekStart } from '../core/dates';
import { exercise } from '../core/exercises';
import { ACTION_NAMES, ACTIONS, holdDuring, planNotifications, MINDS, PLAYING_ID, REST_ID, STUDY_ID, STUDY_IDS, whenText, WORKOUT_ID, type ActionId, type Planned } from '../core/notify';
import { focusRounds, type Running } from '../core/pomodoro';
import { recovery } from '../core/recover';
import { neediest, weekly, yours } from '../core/stretch';
import { prs } from '../core/stats';
import { MUSCLES, muscleName } from '../core/types';
import { desk, looking, onLook } from './desk';
import { canNotify, isAndroid, local } from './platform';
import { mindContext } from './mind';
import { myRewards } from './rewards';
import { isSample, onWrite, state } from './store';
import { lastSafe } from './sync';

export type Permission = 'granted' | 'denied' | 'ask' | 'unsupported';
type Snooze = Omit<Planned, 'route'> & { route: string };
interface Handler { go(route: string): void; act(a: ActionId, n: { type: string; route: string }): void }

let handler: Handler | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let plan: Planned[] = [];
let exact = false;
const listeners = new Set<() => void>();
export const onPlan = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const upcoming = () => plan;

// Imported directly on purpose. A Capacitor plugin answers to any method name, `then` included, so returning one
// from a promise makes JavaScript try to await it, and it hangs forever.
const ln = LocalNotifications;
const enabledHere = () => local.get('notify.on', false);

export async function permission(): Promise<Permission> {
  if (!canNotify) return 'unsupported';
  if (isAndroid) { const { display } = await ln.checkPermissions(); return display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'ask'; }
  if (desk) return 'granted'; // Windows has its own switch for this, under Settings > System > Notifications
  return Notification.permission === 'default' ? 'ask' : Notification.permission;
}
export async function turnOn(): Promise<Permission> {
  if (!canNotify) return 'unsupported';
  const p = isAndroid ? (await ln.requestPermissions()).display === 'granted' : !!desk || (await Notification.requestPermission()) === 'granted';
  local.set('notify.on', p);
  await replan();
  return p ? 'granted' : 'denied';
}
export async function turnOff() { local.set('notify.on', false); await replan(); }
export const isOn = enabledHere;

/** On Android 12+, on-the-minute alarms are a separate permission. */
export async function exactAllowed(): Promise<boolean> {
  if (!isAndroid) return true;
  try { return (await ln.checkExactNotificationSetting()).exact_alarm === 'granted'; } catch { return true; }
}
export async function askExact() { await ln.changeExactNotificationSetting(); exact = await exactAllowed(); await replan(); }

function bests(): Record<string, string[]> {
  const s = state().sessions.filter((x) => x.status === 'done');
  const out: Record<string, string[]> = {};
  const from = dayKey(Date.now() - 2 * 86_400_000);
  for (const x of s) if (x.day >= from) { const b = prs(x, s).map((r) => `${exercise(r.exercise).name}: ${r.text}`); if (b.length) (out[x.day] ??= []).push(...b); }
  return out;
}
/** When everything your last workout trained will have recovered. */
function ready(now: number) {
  const st = state(), last = st.sessions.find((s) => s.status === 'done');
  if (!last || st.active || now - last.start > 5 * 86_400_000) return null;
  const r = recovery(st.sessions, st.list('cardio'), st.list('sore'), now);
  const ms = MUSCLES.map((m) => m.id).filter((m) => last.slots.some((l) => exercise(l.exercise).primary.includes(m)));
  const at = Math.max(0, ...ms.map((m) => r[m].readyAt ?? 0));
  return at > now ? { at, names: ms.map((m) => muscleName(m).toLowerCase()) } : null;
}
/**
 * What's already gone off today, worked out from the plan that was in place when it was due. The phone doesn't say, and without
 * this each new plan would think the day's allowance was untouched.
 */
type Sent = { key: string; at: number; type: Planned['type'] };
const gone = (now: number) => local.get<Sent[]>('due', []).filter((n) => n.at <= now && dayKey(n.at) === dayKey(now));
function remember(next: Planned[], now: number) {
  const on = enabledHere() && !isSample(), day = dayKey(now), was = gone(now);
  local.set('due', on || was.length ? [...was, ...(on ? next.filter((n) => dayKey(n.at) === day && !String(n.key).startsWith('snooze:')).map(({ key, at, type }) => ({ key, at, type })) : [])] : null);
}
/** The words that leave the app. Without details, nothing in them says what you're studying, how you slept or what you weigh. */
const worded = <T extends { title: string; body: string; plain?: Planned['plain'] }>(n: T): T => (state().notify.details || !n.plain ? n : { ...n, ...n.plain });
function compute(): Planned[] {
  const st = state(), now = Date.now(), today = dayKey(now);
  if (!st.profile.setupDone) return [];
  const water = st.list('water').filter((w) => w.day === today);
  const rw = st.profile.noRewards ? null : myRewards(now), prefix = `bag:${today}:`;
  const fg = activeGoal(), goal = fg && fg.week < fg.goal.perWeek && fg.done < totalOf(fg.goal) ? { name: fg.goal.name, n: fg.done + 1, of: totalOf(fg.goal) } : undefined;
  const mind = mindContext(now);
  const p = planNotifications({
    goal, mind, breaths: mind.breaths, meditations: mind.meditations, sent: gone(now),
    now, profile: st.profile, settings: st.notify, sessions: st.training, active: activeMinutes(st.list('cardio'), weekStart(today)), ready: ready(now), rewards: rw && { days: rw.run.days, spares: rw.run.spares, today: rw.run.today, opened: st.list('bag').filter((b) => b.id.startsWith(prefix)).map((b) => b.id.slice(prefix.length)), left: rw.challenges.filter((c) => !c.done).length, done: rw.challenges.filter((c) => c.done).length },
    fuelDays: new Set([...st.list('fuel').map((f) => f.day), ...st.list('meal').map((m) => m.day)]), bodyDays: new Set(st.list('body').filter((b) => b.kg).map((b) => b.day)),
    mindDays: new Set(st.list('mind').map((m) => m.day)), waterToday: water.reduce((a, w) => a + w.ml, 0),
    studyDays: new Set(st.list('study').map((m) => m.day)), stretchDays: new Set(st.list('stretch').map((m) => m.day)), tight: neediest(st.profile.tight ?? [], weekly(st.list('stretch'), addDays(today, -6))).map((a) => yours([a])), lastDrink: water.length ? Math.max(...water.map((w) => w.updatedAt)) : undefined, bests: bests(), lastBackup: lastSafe(),
  });
  // Through every focus round still to come, with the breaks between them left open. While you're locked in nothing tempting rings,
  // whatever you've chosen to let through.
  const s = local.get<(Running & { hold: boolean }) | null>('study', null), rounds = focusRounds(s), quiet = holdDuring(p, rounds, s?.hold ? undefined : (n) => !['bag', 'streak', 'challenge'].includes(n.type));
  const skipped = local.get<{ type: string; day: string }[]>('skips', []).filter((x) => x.day === today).map((x) => x.type);
  return [...quiet.filter((n) => !skipped.includes(n.type) || dayKey(n.at) !== today), ...local.get<Snooze[]>('snoozes', []).filter((s) => s.at > now)].sort((a, b) => a.at - b.at);
}

const MIND = new Set<string>(MINDS);
const channelOf = (t: string) => (MIND.has(t) && !['breathe', 'winddown'].includes(t) ? 'mind' : t === 'rest' || t === 'studyend' ? 'rest' : ['workout', 'prep', 'nudge', 'week', 'unfinished', 'comeback', 'records', 'recovery', 'ready', 'cardio', 'stretch'].includes(t) ? 'training' : ['water', 'food', 'weigh', 'move'].includes(t) ? 'habits' : ['bag', 'streak', 'challenge'].includes(t) ? 'rewards' : t === 'custom' ? 'own' : 'gentle');
const native = (n: Omit<Planned, 'type'> & { type: string }) => ({
  id: n.id, title: n.title, body: n.body, channelId: channelOf(n.type), actionTypeId: n.type, extra: { type: n.type, route: n.route },
  smallIcon: 'ic_stat_wellness', iconColor: '#1F55C4', autoCancel: true,
  // Without the exact-alarm permission, asking for an exact time would open a system settings page every
  // time we schedule. So only ask for one when it's already allowed; otherwise Android picks a nearby minute.
  isExactNotification: exact, schedule: { at: new Date(n.at), allowWhileIdle: true },
});

let lastSent = '';
let busy = Promise.resolve();
export function replan(): Promise<void> {
  const now = Date.now();
  plan = compute(); remember(plan, now);
  listeners.forEach((f) => f());
  if (!isAndroid) { armWeb(); return Promise.resolve(); }
  busy = busy.then(async () => {
    const want = enabledHere() && !isSample() && (await permission()) === 'granted' ? plan : [];
    const sig = JSON.stringify([exact, !!state().notify.details, want]);
    if (sig === lastSent) return;
    const keep = new Set(want.map((n) => n.id));
    const { notifications } = await ln.getPending();
    const gone = notifications.filter((n) => n.id !== REST_ID && !(n.id >= STUDY_ID && n.id < STUDY_ID + STUDY_IDS) && n.id !== PLAYING_ID && n.id !== WORKOUT_ID && !keep.has(n.id)).map((n) => ({ id: n.id }));
    if (gone.length) await ln.cancel({ notifications: gone });
    const soon = want.filter((n) => n.at > Date.now() + 500);
    if (soon.length) await ln.schedule({ notifications: soon.map((n) => native(worded(n))) });
    lastSent = sig;
  }).catch((e) => console.warn('scheduling failed', e));
  return busy;
}

// ── PC: wait for the next one, then show it. The Windows app does it itself, even with its window closed. A browser
// does it through the service worker, so its buttons work.
const allowed = () => !!desk || Notification.permission === 'granted';
let webTimer: ReturnType<typeof setTimeout> | undefined;
function armWeb() {
  clearTimeout(webTimer);
  if (!canNotify || !enabledHere() || isSample() || !allowed()) return;
  const now = Date.now();
  const shown = new Set(local.get<string[]>('shown', []));
  const next = plan.find((n) => !shown.has(`${n.key}@${n.at}`));
  if (!next) return;
  webTimer = setTimeout(() => {
    if (Date.now() >= next.at - 500) {
      const k = `${next.key}@${next.at}`;
      const seen = local.get<string[]>('shown', []); // another tab may have shown it
      if (!seen.includes(k)) { local.set('shown', [...seen, k].slice(-200)); if (Date.now() - next.at < 15 * 60_000) void show(worded(next)); }
      void replan();
    } else armWeb();
  }, Math.min(Math.max(0, next.at - now), 60_000));
}
async function show(n: { title: string; body: string; type: string; route: string; key?: string }): Promise<boolean> {
  const room = desk ? 4 : Math.max(2, (window.Notification as unknown as { maxActions?: number } | undefined)?.maxActions ?? 2);
  const actions = (ACTIONS[n.type as keyof typeof ACTIONS] ?? []).slice(0, room).map((a) => ({ id: a as string, title: ACTION_NAMES[a] }));
  try {
    if (desk) return await desk.notify({ title: n.title, body: n.body, type: n.type, route: n.route, key: n.key ?? n.type, actions });
    const reg = await navigator.serviceWorker?.getRegistration();
    const opts = { body: n.body, tag: n.key ?? n.type, icon: 'icon-192.png', badge: 'badge.png', vibrate: [120, 60, 120], data: { type: n.type, route: n.route, title: n.title, body: n.body }, actions: actions.map((a) => ({ action: a.id, title: a.title })) };
    if (reg) await reg.showNotification(n.title, opts as NotificationOptions);
    else { const x = new Notification(n.title, { body: n.body, icon: 'icon-192.png' }); x.onclick = () => { window.focus(); handler?.go(n.route); }; }
    return true;
  } catch (e) { console.warn('notification failed', e); return false; }
}

export async function sendTest(): Promise<boolean> {
  const n = { title: 'Reminders are working', body: 'This is what they’ll look like.', type: 'custom', route: '/reminders' };
  if (!isAndroid) return show(n);
  try { await ln.schedule({ notifications: [{ ...native({ ...n, id: 3, key: 'test', type: 'custom', at: Date.now() + 5000 }) }] }); return true; } catch { return false; }
}

/** The rest timer rings a second late as a notification; if you're looking at the app, it's cancelled first and the app beeps. */
export async function restStart(endsAt: number, next: string) {
  if (!state().notify.types.rest.on || !enabledHere() || isSample()) return;
  if (isAndroid) {
    try { await ln.schedule({ notifications: [{ ...native({ id: REST_ID, key: 'rest', type: 'rest', at: endsAt + 1000, title: 'Rest’s over', body: next, route: '/train' }) }] }); } catch { /* the in-app timer still runs */ }
  }
}
export async function restStop() { if (isAndroid) try { await ln.cancel({ notifications: [{ id: REST_ID }] }); } catch { /* nothing to cancel */ } }
export function restOver(next: string) {
  if (!isAndroid && !looking() && enabledHere() && state().notify.types.rest.on && canNotify && allowed()) void show({ title: 'Rest’s over', body: next, type: 'rest', route: '/train', key: 'rest' });
}

/** Leave the app mid-workout and there's a quiet line in the notifications that takes you straight back. It goes when you do. */
async function wayBack() {
  if (!isAndroid) return;
  const a = state().active, show = !looking() && !!a && enabledHere() && !isSample() && state().notify.types.unfinished.on;
  try {
    if (!show) { await ln.cancel({ notifications: [{ id: WORKOUT_ID }] }); return; }
    const sets = a.slots.flatMap((l) => (l.skipped ? l.sets.filter((s) => s.done) : l.sets)), done = sets.filter((s) => s.done).length;
    await ln.schedule({ notifications: [{ id: WORKOUT_ID, title: 'Your workout’s still going', body: `${done} of ${sets.length} sets done. Tap to carry on.`, channelId: 'workout', extra: { type: 'workout', route: '/session' }, smallIcon: 'ic_stat_wellness', iconColor: '#1F55C4', autoCancel: true }] });
  } catch { /* the bar in the app still takes you back */ }
}

/** The end of each study block and break still to come. Like the rest timer: a second late, and dropped if you're looking at the app. */
let studyIds: number[] = [];
let studyQueue = Promise.resolve();
export function studyAlarms(list: { at: number; title: string; body: string }[]): Promise<void> {
  if (!isAndroid) return Promise.resolve();
  studyQueue = studyQueue.then(async () => {
    const on = enabledHere() && !isSample() ? list.filter((x) => x.at > Date.now()).slice(0, STUDY_IDS) : [];
    const ids = on.map((_, i) => STUDY_ID + i), gone = (studyIds.length ? studyIds : Array.from({ length: STUDY_IDS }, (_, i) => STUDY_ID + i)).filter((i) => !ids.includes(i));
    if (gone.length) await ln.cancel({ notifications: gone.map((id) => ({ id })) });
    if (on.length) await ln.schedule({ notifications: on.map((x, i) => native({ id: ids[i], key: 'studyend', type: 'studyend', at: x.at + 1000, title: x.title, body: x.body, route: '/study' })) });
    studyIds = ids.length ? ids : [];
  }).catch(() => { /* the in-app timer still runs */ });
  return studyQueue;
}
export function studyOver(title: string, body: string) {
  if (!isAndroid && !looking() && enabledHere() && canNotify && allowed()) void show({ title, body, type: 'studyend', route: '/study', key: 'studyend' });
}

/** Eight this evening, or in an hour if it's already gone eight. */
const tonight = () => { const d = new Date(), at = new Date(d); at.setHours(20, 0, 0, 0); return at.getTime() - d.getTime() > 10 * 60_000 ? (at.getTime() - d.getTime()) / 60_000 : 60; };
export function skipToday(type: string) { const day = dayKey(); local.set('skips', [...local.get<{ type: string; day: string }[]>('skips', []).filter((x) => x.day === day && x.type !== type), { type, day }]); void replan(); }
export function snooze(n: { type: string; title: string; body: string; route: string }, minutes = 30) {
  const at = Date.now() + minutes * 60_000;
  const s: Snooze = { id: 500 + (Math.floor(at / 1000) % 400), key: `snooze:${n.type}:${at}`, type: n.type as Planned['type'], at, title: n.title, body: n.body, route: n.route };
  local.set('snoozes', [...local.get<Snooze[]>('snoozes', []).filter((x) => x.at > Date.now() && x.type !== s.type), s]);
  void replan();
  return whenText(at, Date.now());
}

function received(action: string, data: { type?: string; route?: string; title?: string; body?: string }) {
  const n = { type: data.type ?? 'custom', route: data.route ?? '/', title: data.title ?? '', body: data.body ?? '' };
  if (action === 'snooze') { snooze(n); return; }
  if (action === 'later') { snooze(n, 10); return; }
  if (action === 'tonight') { snooze(n, tonight()); return; }
  if (action === 'skip') { skipToday(n.type); return; }
  if (action && action in ACTION_NAMES) handler?.act(action as ActionId, n); else handler?.go(n.route);
}

export async function startNotifier(h: Handler): Promise<void> {
  handler = h;
  onWrite(() => { clearTimeout(timer); timer = setTimeout(() => void replan(), 1200); });
  onLook(() => { if (looking()) void refresh(); void wayBack(); });
  if (isAndroid) {
    try {
        await Promise.all([
        ln.createChannel({ id: 'playing', name: 'Sounds playing', description: 'Shown while a sound is on, with a Stop button', importance: 2 }),
        ln.createChannel({ id: 'workout', name: 'Workout in progress', description: 'A silent way back to your workout while you’re in another app', importance: 2 }),
        ln.createChannel({ id: 'rest', name: 'Timers', description: 'Rest between sets, study blocks and breaks', importance: 5, vibration: true, visibility: 1 }),
        ln.createChannel({ id: 'training', name: 'Training', description: 'Training days, kit and new bests', importance: 4, vibration: true }),
        ln.createChannel({ id: 'habits', name: 'Food, water and movement', importance: 3 }),
        ln.createChannel({ id: 'rewards', name: 'Gym bags, streaks and challenges', importance: 3 }),
        ln.createChannel({ id: 'gentle', name: 'Breathing, recaps and backups', importance: 2 }),
        ln.createChannel({ id: 'mind', name: 'Studying, mood and sleep', description: 'Kept off the lock screen if your phone hides sensitive notifications', importance: 3, visibility: 0 }),
        ln.createChannel({ id: 'own', name: 'Your own reminders', importance: 4, vibration: true }),
      ]);
      // Android has room for three buttons. Tapping the reminder itself starts it, so that's the one that goes.
      await ln.registerActionTypes({ types: Object.entries(ACTIONS).filter(([, a]) => a.length).map(([id, a]) => ({ id, actions: (a.length > 3 ? a.filter((x) => x !== 'go') : a).map((x) => ({ id: x, title: ACTION_NAMES[x] })) })) });
      await ln.addListener('localNotificationActionPerformed', (e) => received(e.actionId === 'tap' ? '' : e.actionId, { ...(e.notification.extra as object), title: e.notification.title, body: e.notification.body }));
    } catch (e) { console.warn('notifications unavailable', e); }
  } else if (desk) { desk.onNotify((e) => received(e.action, e.data)); desk.onWake(() => void replan()); }
  else {
    if (canNotify) navigator.serviceWorker?.addEventListener('message', (e: MessageEvent) => { if (e.data?.from === 'notify') received(e.data.action, e.data.data ?? {}); });
    // Opened from a notification while the app was closed.
    const q = new URLSearchParams(location.search);
    if (q.has('n')) { try { const d = JSON.parse(q.get('n')!); received(q.get('a') ?? '', d); } catch { /* ignore */ } history.replaceState(null, '', location.pathname + location.hash); }
  }
  await refresh(); void wayBack();
}
async function refresh() { if (isAndroid) exact = await exactAllowed(); await replan(); }
