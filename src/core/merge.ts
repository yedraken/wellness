import type { Rec } from './types';

export interface SyncDoc { app: 'wellness'; version: 1; savedAt: number; records: Rec[] }

const newer = (a: Rec, b: Rec): Rec => {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? a : b;
  // Same instant on two devices: any rule works as long as both devices pick the same one.
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
};
/** Each entry merges on its own, newest edit wins. Deletions are entries too, so they don't come back. */
export function merge(a: Rec[], b: Rec[]): Rec[] {
  const m = new Map<string, Rec>();
  for (const r of [...a, ...b]) { const x = m.get(r.id); m.set(r.id, x ? newer(x, r) : r); }
  return [...m.values()].sort((x, y) => (x.id < y.id ? -1 : 1));
}
const KINDS = new Set(['profile', 'notify', 'session', 'body', 'fuel', 'meal', 'water', 'mind', 'checkin', 'study', 'thought']);
/** Checks a file really is one of ours before letting it near your data. */
export function parseDoc(text: string): SyncDoc {
  let d: unknown;
  try { d = JSON.parse(text); } catch { throw new Error('That file isn’t readable. It may be damaged or only partly downloaded.'); }
  const doc = d as SyncDoc;
  if (!doc || doc.app !== 'wellness' || !Array.isArray(doc.records)) throw new Error('That isn’t a Wellness backup.');
  if (doc.version !== 1) throw new Error('That backup is from a newer version of the app. Update this device first.');
  const records = doc.records.filter((r) => r && typeof r.id === 'string' && KINDS.has(r.kind) && Number.isFinite(r.updatedAt) && r.data && typeof r.data === 'object');
  return { ...doc, records };
}
/** Deleted entries are kept long enough for every device to hear about them. */
export const prune = (r: Rec[], now: number) => r.filter((x) => !x.deleted || now - x.updatedAt < 180 * 86_400_000);
export const toDoc = (records: Rec[], now = Date.now()): SyncDoc => ({ app: 'wellness', version: 1, savedAt: now, records: prune(records, now) });
/** Compares contents, ignoring order and when it was saved. */
export const sameRecords = (a: Rec[], b: Rec[]): boolean => {
  if (a.length !== b.length) return false;
  const m = new Map(a.map((r) => [r.id, JSON.stringify(r)]));
  return b.every((r) => m.get(r.id) === JSON.stringify(r));
};
