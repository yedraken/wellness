import Dexie from 'dexie';
import { parseDoc, prune, sameRecords, toDoc } from '../core/merge';
import type { Rec } from '../core/types';
import { isAndroid, local, saveFile } from './platform';
import { allRecords, isSample, mergeIn, onWrite } from './store';

export const FILE = 'wellness-sync.json';
export interface SyncState { busy: boolean; last: number | null; error: string | null; note: string | null }
let st: SyncState = { busy: false, last: local.get<number | null>('lastBackup', null), error: null, note: null };
const subs = new Set<() => void>();
export const syncState = () => st;
export const onSync = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const set = (x: Partial<SyncState>) => { st = { ...st, ...x }; subs.forEach((f) => f()); };
const ok = () => { const t = Date.now(); local.set('lastBackup', t); set({ last: t, error: null }); };

// ── GitHub token: Android's encrypted keystore on the phone, this browser's storage on a PC. Never synced or exported.
const TOKEN = 'github_token';
async function getToken(): Promise<string | null> {
  if (!isAndroid) return local.get<string | null>(TOKEN, null);
  const { SecureStorage } = await import('@aparajita/capacitor-secure-storage');
  // A phone restored from a backup can hold a token it can no longer decrypt. Treat that as signed out.
  const v = await SecureStorage.get(TOKEN).catch(() => null);
  return typeof v === 'string' ? v : null;
}
async function setToken(t: string | null) {
  if (!isAndroid) return local.set(TOKEN, t);
  const { SecureStorage } = await import('@aparajita/capacitor-secure-storage');
  if (t) await SecureStorage.set(TOKEN, t, false, false); else await SecureStorage.remove(TOKEN);
}
export interface Repo { owner: string; name: string }
export const githubRepo = () => local.get<Repo | null>('github.repo', null);
export function parseRepo(s: string): Repo | null {
  const m = /^(?:https?:\/\/)?(?:www\.)?(?:github\.com\/)?([\w-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(s.trim());
  return m ? { owner: m[1], name: m[2] } : null;
}
class SyncError extends Error {}

async function api<T>(token: string, path: string, init: RequestInit = {}): Promise<{ status: number; body: T }> {
  let r: Response;
  try {
    r = await fetch(`https://api.github.com${path}`, { cache: 'no-store', ...init, headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(init.body ? { 'Content-Type': 'application/json' } : {}) } });
  } catch { throw new SyncError('No connection to GitHub. Your data is safe here and will sync later.'); }
  if (r.status === 401) throw new SyncError('GitHub didn’t accept the token. It may have expired: make a new one and connect again.');
  if (r.status === 429 || (r.status === 403 && r.headers.get('x-ratelimit-remaining') === '0')) throw new SyncError('GitHub is asking us to slow down. Try again in a few minutes.');
  return { status: r.status, body: (await r.json().catch(() => null)) as T };
}
/** Checked before every upload, not just at set-up: a private repo can be made public later. */
async function assertPrivate(token: string, r: Repo) {
  const { status, body } = await api<{ private?: boolean; permissions?: { push?: boolean } }>(token, `/repos/${r.owner}/${r.name}`);
  if (status !== 200) throw new SyncError(`Can’t open ${r.owner}/${r.name}. Check the name, and that the token covers that repository.`);
  if (body.private !== true) throw new SyncError(`${r.owner}/${r.name} is public, so anyone could read your weight and training. Use a private repository.`);
  if (body.permissions && !body.permissions.push) throw new SyncError('That token can only read. Give it “Contents: Read and write”.');
}
const enc = (t: string) => { const b = new TextEncoder().encode(t); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
const dec = (t: string) => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s+/g, '')), (c) => c.charCodeAt(0)));

async function githubSync(token: string, r: Repo) {
  await assertPrivate(token, r);
  const path = `/repos/${r.owner}/${r.name}/contents/${FILE}`;
  for (let attempt = 0; attempt < 4; attempt++) {
    const got = await api<{ sha: string; content: string; size: number }>(token, path);
    let remote: Rec[] = [];
    let sha: string | undefined;
    if (got.status === 200) {
      sha = got.body.sha;
      let text = got.body.content ? dec(got.body.content) : '';
      // Files over 1 MB come back without their contents.
      if (!text && got.body.size) { const b = await api<{ content: string }>(token, `/repos/${r.owner}/${r.name}/git/blobs/${sha}`); if (b.status !== 200) throw new SyncError('Couldn’t read the sync file. Nothing was changed.'); text = dec(b.body.content); }
      remote = parseDoc(text).records;
    } else if (got.status !== 404) throw new SyncError(`GitHub returned an error (${got.status}). Nothing was changed.`);
    await mergeIn(remote);
    const mine = prune(allRecords(), Date.now());
    if (sha && sameRecords(mine, remote)) return;
    const put = await api(token, path, { method: 'PUT', body: JSON.stringify({ message: 'Sync training log', content: enc(JSON.stringify(toDoc(mine))), sha }) });
    if (put.status === 200 || put.status === 201) return;
    if (put.status !== 409 && put.status !== 422) throw new SyncError(put.status === 403 || put.status === 404 ? 'The token can’t write there. Give it “Contents: Read and write”.' : `GitHub returned an error (${put.status}).`);
    await new Promise((f) => setTimeout(f, 400 * (attempt + 1))); // another device got there first: read again and merge
  }
  throw new SyncError('Another device keeps changing the file. Try again in a minute.');
}
export async function connectGithub(repoText: string, token: string): Promise<string | null> {
  const r = parseRepo(repoText);
  if (!r) return 'Write the repository as owner/name, like yourname/wellness-data.';
  if (!token.trim()) return 'Paste a token first.';
  try { await assertPrivate(token.trim(), r); await setToken(token.trim()); } catch (e) { return e instanceof Error ? e.message : 'That didn’t work.'; }
  local.set('github.repo', r);
  await syncNow();
  return st.error;
}
export async function disconnectGithub() { await setToken(null).catch(() => {}); local.set('github.repo', null); set({ error: null }); }

// ── A folder on a PC. If Google Drive, Dropbox or OneDrive already syncs that folder, this syncs with it.
interface DirHandle extends FileSystemDirectoryHandle {
  queryPermission(o: { mode: 'readwrite' }): Promise<PermissionState>;
  requestPermission(o: { mode: 'readwrite' }): Promise<PermissionState>;
  values(): AsyncIterable<FileSystemHandle>;
}
class Handles extends Dexie { h!: Dexie.Table<{ id: string; dir: DirHandle }, string>; constructor() { super('wellness-folder'); this.version(1).stores({ h: 'id' }); } }
export const canUseFolder = !isAndroid && typeof window !== 'undefined' && 'showDirectoryPicker' in window && window.top === window.self;
export const folderName = () => local.get<string | null>('folder', null);
export async function pickFolder(): Promise<string | null> {
  try {
    const dir = await (window as unknown as { showDirectoryPicker(o: object): Promise<DirHandle> }).showDirectoryPicker({ mode: 'readwrite', id: 'wellness' });
    const db = new Handles(); await db.h.put({ id: 'dir', dir }); db.close();
    local.set('folder', dir.name);
    await syncNow(true);
    return st.error;
  } catch (e) { return (e as Error).name === 'AbortError' ? null : 'Couldn’t open that folder.'; }
}
export async function forgetFolder() { const db = new Handles(); await db.h.clear(); db.close(); local.set('folder', null); set({ note: null }); }
async function folderSync(tapped: boolean) {
  const db = new Handles(); const dir = (await db.h.get('dir'))?.dir; db.close();
  if (!dir) throw new SyncError('Choose the sync folder again.');
  let perm = await dir.queryPermission({ mode: 'readwrite' });
  if (perm !== 'granted' && tapped) perm = await dir.requestPermission({ mode: 'readwrite' });
  if (perm !== 'granted') { set({ note: 'Tap “Sync now” to let the browser use your folder again.' }); return false; }
  set({ note: null });
  let main: Rec[] | null = null;
  // Drive and Dropbox leave copies like "wellness-sync (1).json" when two devices save at once. Merge those too.
  for await (const f of dir.values()) {
    if (f.kind !== 'file' || !/^wellness-sync.*\.json$/i.test(f.name)) continue;
    const text = await (await (f as FileSystemFileHandle).getFile()).text();
    if (!text.trim()) continue;
    const recs = parseDoc(text).records;
    if (f.name === FILE) main = recs;
    await mergeIn(recs);
  }
  const mine = prune(allRecords(), Date.now());
  if (main && sameRecords(mine, main)) return true;
  const w = await (await dir.getFileHandle(FILE, { create: true })).createWritable();
  await w.write(JSON.stringify(toDoc(mine)));
  await w.close();
  return true;
}

// ── Running it
let again = false;
export const syncOn = () => !!githubRepo() || !!folderName();
export async function syncNow(tapped = false): Promise<void> {
  if (isSample() || !syncOn()) return;
  if (st.busy) { again = true; return; }
  set({ busy: true });
  try {
    let did = false;
    const r = githubRepo();
    if (folderName() && canUseFolder) did = (await folderSync(tapped)) || did;
    if (r) {
      const t = await getToken();
      if (!t) throw new SyncError('Connect GitHub again: the token isn’t on this device.');
      await githubSync(t, r); did = true;
    }
    if (did) ok();
  } catch (e) {
    console.warn('sync failed', e);
    set({ error: e instanceof SyncError || (e instanceof Error && /Wellness backup|readable|newer version/.test(e.message)) ? e.message : 'Sync didn’t finish. Your data is safe on this device.' });
  }
  set({ busy: false });
  if (again) { again = false; void syncNow(); }
}
export function startSync() {
  let t: ReturnType<typeof setTimeout> | undefined;
  onWrite((mine) => { if (!mine) return; clearTimeout(t); t = setTimeout(() => void syncNow(), 90_000); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - (st.last ?? 0) > 10 * 60_000) void syncNow(); });
  window.addEventListener('online', () => void syncNow());
  void syncNow();
}

export async function exportBackup() {
  await saveFile(`wellness-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(toDoc(allRecords())), 'application/json');
  if (!isSample()) ok();
}
/** Adds to what's here; it never replaces newer entries. */
export async function importBackup(f: File): Promise<string> {
  const d = parseDoc(await f.text());
  const changed = await mergeIn(d.records);
  return changed ? `Added ${d.records.filter((r) => !r.deleted).length} entries from the backup.` : 'Nothing new in that backup.';
}
