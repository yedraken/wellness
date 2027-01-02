import Dexie, { type Table } from 'dexie';
import { useSyncExternalStore } from 'react';
import { DEFAULT_BANDS, DEFAULT_GYM, readGym } from '../core/equipment';
import { setOwnExercises } from '../core/exercises';
import { incomingChanges, merge, scrub } from '../core/merge';
import { applyPreset, catchUp, oldDefault, type NotifySettings } from '../core/notify';
import { setOwnPlans, type Plan } from '../core/plans';
import { sampleRecords } from '../core/sample';
import { setOwnMixes } from '../core/sounds';
import { withCardio } from '../core/stats';
import type { Exercise, ExPref, Kind, KindMap, Profile, Rec, Session } from '../core/types';
import { isPreview, local } from './platform';

class DB extends Dexie {
  records!: Table<Rec, string>;
  constructor() { super('wellness'); this.version(1).stores({ records: 'id, kind, updatedAt' }); }
}
let db: DB | null = null;
let recs = new Map<string, Rec>();
let version = 0;
let clock = 0; // never goes backwards, even if another device's clock is ahead of ours
let sample = false;
const subs = new Set<() => void>();
const writes = new Set<(local: boolean) => void>();
export let storageProblem: string | null = null;

export const DEFAULT_PROFILE: Profile = {
  name: '', plan: 'full3', trainDays: [1, 3, 5], bands: DEFAULT_BANDS, hasAnchor: false, gym: DEFAULT_GYM, gymId: 'main', gymName: 'My gym', gyms: [], prefs: {}, swaps: {}, avoid: {},
  fuelMode: 'total', waterTarget: 2000, setupDone: false,
};

function emit(isLocal: boolean) { version++; cached = null; subs.forEach((f) => f()); writes.forEach((f) => f(isLocal)); }
export const onWrite = (f: (isLocal: boolean) => void) => { writes.add(f); return () => { writes.delete(f); }; };

export async function openStore(): Promise<void> {
  if (isPreview || local.get('sample', false)) { startSample(false); return; }
  try {
    db = new DB();
    const all = await db.records.toArray();
    const left = local.get<Rec[] | null>('pending', null) ?? [], full = left.length ? merge(all, left) : all.map(scrub);
    recs = new Map(full.map((r) => [r.id, r]));
    // Entries deleted before 1.10 still had their contents.
    const old = all.filter((r) => r.deleted && recs.get(r.id) !== r).map((r) => recs.get(r.id)!);
    if (old.length) await db.records.bulkPut(old);
    clock = full.reduce((a, r) => Math.max(a, r.updatedAt), 0);
    if (left.length) { await db.records.bulkPut(left.map((r) => recs.get(r.id)!)); local.set('pending', null); }
    void navigator.storage?.persist?.().catch(() => false);
  } catch {
    db = null;
    storageProblem = 'This browser is blocking storage, so nothing will be kept after you close it.';
  }
  emit(false);
}
// Changes the database hasn't confirmed yet, also noted in instant storage. If the app is killed in the
// moment between a tap and the write finishing, they're put back the next time it opens.
const pending = new Map<string, Rec>();
const note = () => local.set('pending', pending.size ? [...pending.values()] : null);
const stamp = () => (clock = Math.max(Date.now(), clock + 1));
async function save(r: Rec[]) {
  if (!db || sample) return;
  try { await db.records.bulkPut(r); let n = 0; for (const x of r) if (pending.get(x.id) === x) { pending.delete(x.id); n++; } if (n) note(); } catch (e) {
    storageProblem = 'Your last change couldn’t be saved. The device may be full. Export a backup from Settings now.';
    console.error(e); version++; subs.forEach((f) => f());
  }
}
export function put<K extends Kind>(id: string, kind: K, data: KindMap[K]): void {
  const r = { id, kind, updatedAt: stamp(), data } as Rec;
  recs.set(id, r);
  if (!sample) { pending.set(id, r); note(); }
  void save([r]);
  emit(true);
}
const binned = new Map<string, Rec['data']>();
export function remove(id: string): void {
  const r = recs.get(id);
  if (!r) return;
  // Kept in memory for as long as the app's open, so Undo works. What's saved is only that it's gone.
  if (!r.deleted) binned.set(id, r.data);
  const t = scrub({ ...r, updatedAt: stamp(), deleted: true });
  recs.set(id, t);
  if (!sample) { pending.set(id, t); note(); }
  void save([t]);
  emit(true);
}
export function restore(id: string): void {
  const r = recs.get(id), data = binned.get(id);
  if (r && data) { binned.delete(id); put(id, r.kind, data); }
}
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);
export const allRecords = () => [...recs.values()];
// Serialize imports. A failed attempt must leave the next retry able to see the same changes.
let importing = Promise.resolve();
export function mergeIn(other: Rec[]) {
  const job = importing.then(() => applyIncoming(other));
  importing = job.then(() => {}, () => {});
  return job;
}
async function applyIncoming(other: Rec[]) {
  const target = recs, database = db;
  if (sample || !database) throw new Error('Local storage is unavailable. Nothing was imported.');
  const { changed, ...counts } = incomingChanges(target, other);
  if (!changed.length) return null;
  // A tap during the transaction gets a newer timestamp and queues its write behind ours.
  clock = changed.reduce((a, r) => Math.max(a, r.updatedAt), clock);
  try {
    await database.transaction('rw', database.records, () => database.records.bulkPut(changed));
  } catch {
    throw new Error('Couldn’t save imported entries on this device. Check storage space and retry.');
  }
  if (target !== recs) throw new Error('Storage changed during import. Reopen Wellness and check the result.');
  for (const r of changed) {
    const local = target.get(r.id);
    if (!local || local.updatedAt <= r.updatedAt) target.set(r.id, r);
  }
  emit(false);
  return counts;
}
export async function eraseAll(): Promise<void> {
  recs = new Map(); binned.clear();
  if (!sample) { pending.clear(); note(); }
  if (db && !sample) await db.records.clear();
  emit(false);
}

// ── Sample data lives only in memory: it's never saved, synced or mixed with yours.
export const isSample = () => sample;
export function startSample(announce = true) { sample = true; local.set('sample', true); recs = new Map(sampleRecords(Date.now()).map((r) => [r.id, r])); if (announce) emit(false); else { version++; cached = null; } }
export async function endSample() { sample = false; local.set('sample', null); recs = new Map(); await openStore(); }

export interface State {
  profile: Profile;
  notify: NotifySettings;
  sessions: (Session & { id: string })[];
  active: (Session & { id: string }) | null;
  /** Sessions that count towards the week: workouts, plus cardio if you've asked for that. */
  training: Session[];
  list<K extends Kind>(k: K): (KindMap[K] & { id: string; updatedAt: number })[];
  get<K extends Kind>(k: K, id: string): KindMap[K] | undefined;
}
let cached: State | null = null;
export function state(): State {
  if (cached) return cached;
  const live = [...recs.values()].filter((r) => !r.deleted);
  const list = <K extends Kind>(k: K) => live.filter((r) => r.kind === k).map((r) => ({ ...(r.data as KindMap[K]), id: r.id, updatedAt: r.updatedAt }));
  const raw = recs.get('profile')?.data as Partial<Profile> | undefined;
  const n = recs.get('notify')?.data as NotifySettings | undefined;
  const base = raw?.setupDone && !raw.main ? oldDefault() : applyPreset('few'); // only the newer first screen saves "main"
  const sessions = list('session').sort((a, b) => b.start - a.start);
  const dead = [...recs.values()].filter((r) => r.deleted);
  const named = <T,>(l: Rec[]) => l.map((r) => ({ ...r.data, id: r.id }) as T);
  setOwnExercises(named<Exercise>(live.filter((r) => r.kind === 'exercise')), named<Exercise>(dead.filter((r) => r.kind === 'exercise')));
  setOwnPlans(named<Plan>(live.filter((r) => r.kind === 'plan')), named<Plan>(dead.filter((r) => r.kind === 'plan')));
  setOwnMixes(list('mix'));
  const profile = { ...DEFAULT_PROFILE, ...raw, gym: readGym(raw?.gym), gyms: (raw?.gyms ?? []).map((g) => ({ ...g, gym: readGym(g.gym) })) };
  return (cached = {
    profile, training: withCardio(sessions, list('cardio'), profile),
    notify: n ? catchUp(n) : base,
    sessions, active: sessions.find((s) => s.status === 'active') ?? null, list,
    get: (k, id) => { const r = recs.get(id); return r && !r.deleted && r.kind === k ? (r.data as never) : undefined; },
  });
}
export function useStore(): State {
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => version);
  return state();
}
export const setProfile = (x: Partial<Profile>) => put('profile', 'profile', { ...state().profile, ...x });
export const setNotify = (x: NotifySettings) => put('notify', 'notify', x);
export const setPref = (id: string, x: Partial<ExPref>) => { const p = state().profile.prefs; setProfile({ prefs: { ...p, [id]: { ...p[id], ...x } } }); };
