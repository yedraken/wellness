import { registerPlugin } from '@capacitor/core';
import Dexie from 'dexie';
import { mergeDevices, parseDoc, sameRecords, settleSettings, toDoc, type Devices } from '../core/merge';
import { dayKey } from '../core/dates';
import { lock, readLocked, unlock } from '../core/secret';
import type { Rec } from '../core/types';
import { desk, looking, onLook } from './desk';
import { isAndroid, local, saveFile } from './platform';
import { allRecords, isSample, mergeIn, onWrite, uid } from './store';

export const FILE = 'wellness-sync.json';
export interface SyncState { busy: boolean; last: number | null; error: string | null; note: string | null }
let st: SyncState = { busy: false, last: local.get<number | null>('lastSync', null), error: null, note: null };
const subs = new Set<() => void>();
export const syncState = () => st;
export const onSync = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
const set = (x: Partial<SyncState>) => { st = { ...st, ...x }; subs.forEach((f) => f()); };
/** A sync and a saved file are different things: one says your devices match, the other that there's a copy somewhere else. */
const ok = () => { const t = Date.now(); local.set('lastSync', t); set({ last: t, error: null }); };
export const lastSaved = () => local.get<number | null>('lastBackup', null);
/** The last time everything was safe somewhere other than here, however it got there. */
export const lastSafe = (): number | null => Math.max(lastSaved() ?? 0, local.get<number | null>('lastSync', null) ?? 0) || null;

// ── What every way of syncing shares
const DAY = 86_400_000;
function me(): string { let id = local.get<string | null>('device', null); if (!id) { id = uid(); local.set('device', id); } return id; }
const known = () => local.get<Devices>('devices', {});
/** The other devices using this file, most recent first. */
export const otherDevices = () => Object.entries(known()).filter(([id]) => id !== me()).map(([, d]) => d).sort((a, b) => b.at - a.at);
/** Takes in what the file holds. Until the first sync after connecting has worked, settings are settled by history. */
async function takeIn(remote: Rec[], devices: Devices = {}) {
  local.set('devices', mergeDevices(known(), devices));
  const settled = local.get('joining', false) ? settleSettings(allRecords(), remote) : [];
  await mergeIn([...remote, ...settled]);
}
function outgoing(): { records: Rec[]; text: string } {
  const now = Date.now(), devices = Object.fromEntries(Object.entries(mergeDevices(known(), { [me()]: { name: isAndroid ? 'Phone' : 'PC', at: now } })).filter(([, d]) => now - d.at < 90 * DAY));
  const doc = toDoc(allRecords(), now, devices);
  return { records: doc.records, text: JSON.stringify(doc) };
}
/** Files are also rewritten twice a day with nothing new, so each device can show when it last saw the others. */
const quiet = (d: Devices) => Date.now() - (d[me()]?.at ?? 0) > DAY / 2;

// ── GitHub token: encrypted by Android on the phone and by Windows in the PC app, or in this browser's storage. Never synced or exported.
const TOKEN = 'github_token';
async function getToken(): Promise<string | null> {
  if (desk) return desk.getSecret();
  if (!isAndroid) return local.get<string | null>(TOKEN, null);
  const { SecureStorage } = await import('@aparajita/capacitor-secure-storage');
  // A phone restored from a backup can hold a token it can no longer decrypt. Treat that as signed out.
  const v = await SecureStorage.get(TOKEN).catch(() => null);
  return typeof v === 'string' ? v : null;
}
async function setToken(t: string | null) {
  if (desk) return desk.setSecret(t);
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
    let remote: Rec[] = [], devices: Devices = {};
    let sha: string | undefined;
    if (got.status === 200) {
      sha = got.body.sha;
      let text = got.body.content ? dec(got.body.content) : '';
      // Files over 1 MB come back without their contents.
      if (!text && got.body.size) { const b = await api<{ content: string }>(token, `/repos/${r.owner}/${r.name}/git/blobs/${sha}`); if (b.status !== 200) throw new SyncError('Couldn’t read the sync file. Nothing was changed.'); text = dec(b.body.content); }
      ({ records: remote, devices = {} } = parseDoc(text));
    } else if (got.status !== 404) throw new SyncError(`GitHub returned an error (${got.status}). Nothing was changed.`);
    await takeIn(remote, devices);
    const mine = outgoing();
    if (sha && sameRecords(mine.records, remote)) return;
    const put = await api(token, path, { method: 'PUT', body: JSON.stringify({ message: 'Sync training log', content: enc(mine.text), sha }) });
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
  local.set('github.repo', r); local.set('joining', true);
  await syncNow();
  return st.error;
}
/** A device list from a file you've left would be misleading. */
const left = () => { if (!syncOn()) { local.set('devices', null); local.set('joining', null); } set({ error: null, note: null }); };
export async function disconnectGithub() { await setToken(null).catch(() => {}); local.set('github.repo', null); left(); }

// ── A folder on a PC. If Google Drive, Dropbox or OneDrive already syncs that folder, this syncs with it.
interface DirHandle extends FileSystemDirectoryHandle {
  queryPermission(o: { mode: 'readwrite' }): Promise<PermissionState>;
  requestPermission(o: { mode: 'readwrite' }): Promise<PermissionState>;
  values(): AsyncIterable<FileSystemHandle>;
}
class Handles extends Dexie { h!: Dexie.Table<{ id: string; dir: DirHandle }, string>; constructor() { super('wellness-folder'); this.version(1).stores({ h: 'id' }); } }
export const canUseFolder = !!desk || !isAndroid && typeof window !== 'undefined' && 'showDirectoryPicker' in window && window.top === window.self;
export const folderName = () => local.get<string | null>('folder', null);
export async function pickFolder(): Promise<string | null> {
  try {
    if (desk) { const name = await desk.pickFolder(); if (!name) return null; local.set('folder', name); local.set('joining', true); await syncNow(true); return st.error; }
    const dir = await (window as unknown as { showDirectoryPicker(o: object): Promise<DirHandle> }).showDirectoryPicker({ mode: 'readwrite', id: 'wellness' });
    const db = new Handles(); await db.h.put({ id: 'dir', dir }); db.close();
    local.set('folder', dir.name); local.set('joining', true);
    await syncNow(true);
    return st.error;
  } catch (e) { return (e as Error).name === 'AbortError' ? null : 'Couldn’t open that folder.'; }
}
export async function forgetFolder() { if (desk) { await desk.forgetFolder(); local.set('folder', null); left(); return; } const db = new Handles(); await db.h.clear(); db.close(); local.set('folder', null); left(); }
/** The files in the folder that are ours, and a way to write one. Null when a browser wants to be asked again first. */
interface Folder { files: { name: string; text: string }[]; write(name: string, text: string): Promise<void> }
async function openFolder(tapped: boolean): Promise<Folder | null> {
  if (desk) {
    const files = await desk.readFolder().catch(() => null);
    if (!files) throw new SyncError('Couldn’t open the sync folder. Check Google Drive is running. If the folder’s been moved, stop using it and choose it again.');
    return { files, write: (name, text) => desk!.writeFolder(name, text) };
  }
  const db = new Handles(); const dir = (await db.h.get('dir'))?.dir; db.close();
  if (!dir) throw new SyncError('Choose the sync folder again.');
  let perm = await dir.queryPermission({ mode: 'readwrite' });
  if (perm !== 'granted' && tapped) perm = await dir.requestPermission({ mode: 'readwrite' });
  if (perm !== 'granted') { set({ note: 'Tap “Sync now” to let the browser use your folder again.' }); return null; }
  const files: Folder['files'] = [];
  for await (const f of dir.values()) if (f.kind === 'file' && /^wellness-sync.*\.json$/i.test(f.name)) files.push({ name: f.name, text: await (await (f as FileSystemFileHandle).getFile()).text() });
  return { files, write: async (name, text) => { const w = await (await dir.getFileHandle(name, { create: true })).createWritable(); await w.write(text); await w.close(); } };
}
async function folderSync(tapped: boolean) {
  const folder = await openFolder(tapped);
  if (!folder) return false;
  set({ note: null });
  const seen: { name: string; recs: Rec[]; devices: Devices }[] = [];
  for (const { name, text } of folder.files) {
    if (!text.trim()) { if (OURS.test(name)) seen.push({ name, recs: [], devices: {} }); continue; }
    let d;
    try { d = parseDoc(text); } catch (e) { if (name === FILE) throw e; continue; }
    if (OURS.test(name)) seen.push({ name, recs: d.records, devices: d.devices ?? {} });
    await takeIn(d.records, d.devices); // Never ignore a failed local write, even for a spare copy.
  }
  if (!seen.some((x) => x.name === FILE)) seen.push({ name: FILE, recs: [], devices: {} });
  const mine = outgoing();
  for (const x of seen) if (!x.recs.length || !sameRecords(mine.records, x.recs) || quiet(x.devices)) await folder.write(x.name, mine.text);
  return true;
}
/**
 * Drive leaves copies like "wellness-sync (1).json" when two devices save at once, or when two files share a name.
 * Your phone may be tied to any one of them, so they're all read and all kept up to date.
 */
const OURS = /^wellness-sync(?: ?\(\d+\))?\.json$/i;

// ── One file on a phone, chosen in Android's file picker. Google Drive is in there, so there's no sign-in to do.
interface Chosen { uri: string; name: string }
const Files = registerPlugin<{ pick(o: { create: boolean; name: string }): Promise<Chosen>; read(o: { uri: string }): Promise<{ text: string }>; write(o: { uri: string; text: string }): Promise<void>; forget(o: { uri: string }): Promise<void> }>('SyncFile');
export const syncFile = () => local.get<Chosen | null>('file', null);
/** Where the file lives, in words. Only Android's own storage counts as "on this phone". */
export function placeOf(uri: string): { name: string; here: boolean } {
  const who = /^content:\/\/([^/]+)/.exec(uri)?.[1] ?? '';
  if (who.startsWith('com.google.android.apps.docs')) return { name: 'Google Drive', here: false };
  if (who.startsWith('com.android.') || who.startsWith('com.google.android.')) return { name: 'This phone', here: true };
  return { name: who.includes('skydrive') ? 'OneDrive' : who.includes('dropbox') ? 'Dropbox' : 'Your storage app', here: false };
}
const why = (e: unknown): SyncError => {
  const code = (e as { code?: string }).code;
  if (!navigator.onLine) return new SyncError('You’re offline. Your data is safe here and will sync later.');
  if (code === 'NO_ACCESS') return new SyncError('This phone has lost access to the sync file. Stop using it, then choose it again.');
  if (code === 'GONE') return new SyncError('Couldn’t open the sync file. If it’s been moved or deleted, stop using it and choose it again.');
  return new SyncError('The sync file isn’t answering. Your data is safe here and will sync later.');
};
export async function pickFile(create: boolean): Promise<string | null> {
  let f: Chosen;
  try { f = await Files.pick({ create, name: FILE }); } catch (e) {
    const code = (e as { code?: string }).code;
    return code === 'CANCELLED' ? null : code === 'NOT_KEPT' ? 'That app won’t let Wellness keep using the file. Choose one in Google Drive.' : 'Couldn’t open the file picker.';
  }
  // Someone else's file is never written to.
  try { const { text } = await Files.read({ uri: f.uri }); if (text.trim()) parseDoc(text); } catch (e) {
    if (!create) { await Files.forget(f).catch(() => {}); return (e as { code?: string }).code ? why(e).message : 'That isn’t a Wellness sync file. Look for wellness-sync.json, or make a new one.'; }
  }
  local.set('file', f); local.set('joining', true); local.set('file.writing', null);
  await syncNow();
  return st.error;
}
export async function forgetFile() { const f = syncFile(); local.set('file', null); left(); if (f) await Files.forget({ uri: f.uri }).catch(() => {}); }
async function fileSync(f: Chosen) {
  let text: string;
  try { ({ text } = await Files.read({ uri: f.uri })); } catch (e) { throw why(e); }
  let remote: Rec[] = [], devices: Devices = {};
  if (text.trim()) try { ({ records: remote, devices = {} } = parseDoc(text)); } catch (e) {
    // Unreadable because this phone was cut off while saving it: everything's still here, so save it again.
    if (!local.get('file.writing', false) || !(e instanceof Error && e.message.includes('isn’t readable'))) throw e;
  }
  await takeIn(remote, devices);
  const mine = outgoing();
  if (remote.length && sameRecords(mine.records, remote) && !quiet(devices)) return;
  local.set('file.writing', true);
  try { await Files.write({ uri: f.uri, text: mine.text }); } catch (e) { throw why(e); }
  local.set('file.writing', null);
}

// ── Running it
let again = false, unsaved = false;
const usesFile = () => !!folderName() || !!syncFile();
export const syncOn = () => !!githubRepo() || usesFile();
export async function syncNow(tapped = false): Promise<void> {
  if (isSample() || !syncOn()) return;
  if (st.busy) { again = true; return; }
  set({ busy: true });
  try {
    let did = false;
    unsaved = false;
    const r = githubRepo(), f = syncFile();
    if (f && isAndroid) { await fileSync(f); did = true; }
    if (folderName() && canUseFolder) did = (await folderSync(tapped)) || did;
    if (r) {
      const t = await getToken();
      if (!t) throw new SyncError('Connect GitHub again: the token isn’t on this device.');
      await githubSync(t, r); did = true;
    }
    if (did) { local.set('joining', null); ok(); } else unsaved = true;
  } catch (e) {
    unsaved = true;
    console.warn('sync failed', e);
    set({ error: e instanceof SyncError || (e instanceof Error && /Wellness backup|readable|newer version|storage|save imported entries|Storage changed/.test(e.message)) ? e.message : 'Sync didn’t finish. Your data is safe on this device.' });
  }
  set({ busy: false });
  if (again) { again = false; void syncNow(); }
}
export function startSync() {
  let t: ReturnType<typeof setTimeout> | undefined;
  const old = () => Date.now() - (st.last ?? 0) > (usesFile() ? 60_000 : 10 * 60_000);
  onWrite((mine) => { if (!mine) return; unsaved = true; clearTimeout(t); t = setTimeout(() => void syncNow(), usesFile() ? 20_000 : 90_000); });
  const back = () => { if (old()) void syncNow(); };
  // Closing the app straight after a workout is normal, so what's new goes out before the phone puts it to sleep.
  const leaving = () => { if (unsaved && usesFile()) { clearTimeout(t); void syncNow(); } };
  onLook(() => (looking() ? back() : leaving()));
  desk?.onWake(() => void syncNow());
  // The phone says so itself, sooner and more dependably than the page inside it does.
  if (isAndroid) void import('@capacitor/app').then(({ App }) => { void App.addListener('pause', leaving); void App.addListener('resume', back); });
  // A PC can sit open all day while your phone does the logging.
  setInterval(() => { if ((desk || looking()) && usesFile() && Date.now() - (st.last ?? 0) > 5 * 60_000) void syncNow(); }, 60_000);
  window.addEventListener('online', () => void syncNow());
  void syncNow();
}

/** Saves everything to one file, locked if you give it a password. This isn't a sync, so it says nothing about your other devices. */
export async function exportBackup(password = '') {
  const now = Date.now(), doc = toDoc(allRecords(), now);
  await saveFile(`wellness-backup-${dayKey(now)}${password ? '-locked' : ''}.json`, password ? await lock(doc, password) : JSON.stringify(doc), 'application/json');
  if (!isSample()) { local.set('lastBackup', now); set({}); }
}
/** Adds to what's here; it never replaces newer entries. Asks for the password only if the file needs one. */
export async function importBackup(f: File, ask: () => Promise<string | null>): Promise<string | null> {
  let text = await f.text();
  const l = readLocked(text);
  if (l) { const pw = await ask(); if (!pw) return null; text = await unlock(l, pw); }
  const d = parseDoc(text);
  const changed = await mergeIn(d.records);
  if (!changed) return 'Nothing new in that backup.';
  const { added, updated, removed, markers } = changed;
  return `Applied entries from the backup. ${added} added, ${updated} updated, ${removed} removed.${markers ? ` ${markers} deletion markers saved.` : ''}`;
}
