import type { Rec } from './types';

/** Which devices have written to the file, and when. Only for showing you that they're all using the same one. */
export type Devices = Record<string, { name: string; at: number }>;
export interface SyncDoc { app: 'wellness'; version: 1; savedAt: number; records: Rec[]; devices?: Devices }

const KEPT: Partial<Record<Rec['kind'], string[]>> = {
  exercise: ['name', 'pattern', 'primary', 'secondary', 'kind', 'far', 'loaded', 'sides', 'range', 'needs', 'plusBand', 'own', 'cues'],
  plan: ['name', 'list', 'days'],
};
/**
 * A deleted entry only has to say "this one's gone". What was in it is thrown away, so nothing you've deleted can be read
 * back out of a backup or sync file. Exercises of your own keep their name and muscles, and plans their day names, because
 * workouts you still have are made of them; anything you typed about them goes.
 */
export function scrub(r: Rec): Rec {
  if (!r.deleted) return r;
  const keep = KEPT[r.kind] ?? [], was = r.data as unknown as Record<string, unknown>;
  const data = Object.fromEntries(Object.entries(was).filter(([k]) => keep.includes(k)).map(([k, v]) => [k, k === 'cues' ? [] : v]));
  if (JSON.stringify(data) === JSON.stringify(was)) return r;
  return { ...r, data } as unknown as Rec;
}
const newer = (a: Rec, b: Rec): Rec => {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? a : b;
  // Same instant on two devices: any rule works as long as both devices pick the same one.
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
};
/** Each entry merges on its own, newest edit wins. Deletions are entries too, so they don't come back. */
export function merge(a: Rec[], b: Rec[]): Rec[] {
  const m = new Map<string, Rec>();
  for (const r of [...a, ...b].map(scrub)) { const x = m.get(r.id); m.set(r.id, x ? newer(x, r) : r); }
  return [...m.values()].sort((x, y) => (x.id < y.id ? -1 : 1));
}
/** Checks a file really is one of ours before letting it near your data. */
export function parseDoc(text: string): SyncDoc {
  let d: unknown;
  try { d = JSON.parse(text); } catch { throw new Error('That file isn’t readable. It may be damaged or only partly downloaded.'); }
  const doc = d as SyncDoc;
  if (!doc || doc.app !== 'wellness' || !Array.isArray(doc.records)) throw new Error('That isn’t a Wellness backup.');
  if (doc.version !== 1) throw new Error('That backup is from a newer version of the app. Update this device first.');
  // Kinds this version doesn't know are kept, so an older app on another device can't lose what a newer one saved.
  const records = doc.records.filter((r) => r && typeof r.id === 'string' && typeof r.kind === 'string' && Number.isFinite(r.updatedAt) && r.data && typeof r.data === 'object');
  const devices = Object.fromEntries(Object.entries(doc.devices && typeof doc.devices === 'object' ? doc.devices : {}).filter(([, d]) => d && typeof d.name === 'string' && Number.isFinite(d.at)).map(([id, d]) => [id, { name: d.name.slice(0, 40), at: d.at }]));
  return { ...doc, records, devices };
}
/** Deleted entries are kept long enough for every device to hear about them. */
export const prune = (r: Rec[], now: number) => r.filter((x) => !x.deleted || now - x.updatedAt < 180 * 86_400_000).map(scrub);
export const toDoc = (records: Rec[], now = Date.now(), devices?: Devices): SyncDoc => ({ app: 'wellness', version: 1, savedAt: now, ...(devices ? { devices } : {}), records: prune(records, now) });
export const mergeDevices = (a: Devices, b: Devices): Devices => {
  const out = { ...a };
  for (const [id, d] of Object.entries(b)) if (!out[id] || out[id].at < d.at) out[id] = d;
  return out;
};
const SETTINGS = ['profile', 'notify'];
/** Opening the app is the same entry on every device, so it says nothing about whether two have met, or which has more on it. */
const history = (r: Rec[]) => r.filter((x) => !SETTINGS.includes(x.kind) && x.kind !== 'visit' && x.kind !== 'bag');
/**
 * The first time two devices meet, "newest wins" is wrong for settings: a PC set up a minute ago would replace the
 * plan and kit you've built up on your phone. The side with more logged keeps its settings instead. Devices that
 * already share entries have met before, so newest wins as usual. Returns the entries to merge on top, stamped so
 * every device agrees from then on.
 */
export function settleSettings(mine: Rec[], theirs: Rec[]): Rec[] {
  const A = history(mine), B = history(theirs), a = A.length, b = B.length, ids = new Set(A.map((r) => r.id));
  if (a === b || B.some((r) => ids.has(r.id))) return [];
  return SETTINGS.flatMap((k) => {
    const m = mine.find((r) => r.id === k), t = theirs.find((r) => r.id === k);
    if (!m || !t || m.deleted || t.deleted) return [];
    const keep = a > b ? m : t, other = a > b ? t : m;
    return keep.updatedAt > other.updatedAt ? [] : [{ ...keep, updatedAt: other.updatedAt + 1 }];
  });
}
/** Compares contents, ignoring order and when it was saved. */
export const sameRecords = (a: Rec[], b: Rec[]): boolean => {
  if (a.length !== b.length) return false;
  const m = new Map(a.map((r) => [r.id, JSON.stringify(r)]));
  return b.every((r) => m.get(r.id) === JSON.stringify(r));
};
