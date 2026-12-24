import { registerPlugin } from '@capacitor/core';
import { useSyncExternalStore } from 'react';
import { desk, looking, onLook } from './desk';
import { isAndroid, isPreview, local } from './platform';

/**
 * Deep focus: only approved things open while a block is running.
 *   Android: a small service in the app watches which app is on screen (native/android/java).
 *   Windows app: a small helper (desktop/watch.cs) sees which program is in front and which site a browser is on.
 *   In a browser: the "Wellness Focus" extension (extension/) holds back websites. A web page can't do this alone.
 * Neither ever locks you in: calls, Settings and ending the block always work.
 */
export interface GuardState { kind: 'android' | 'desktop' | 'extension' | 'none'; checked: boolean; usage: boolean; overlay: boolean; dnd: boolean }
export interface AppInfo { id: string; label: string }
export interface Stray { id: string; label: string; kind?: 'app' | 'site' }
interface FocusGuard {
  status(): Promise<{ usage: boolean; overlay: boolean; dnd: boolean }>;
  open(o: { which: 'usage' | 'overlay' | 'dnd' | 'app' }): Promise<void>;
  apps(): Promise<{ apps: AppInfo[] }>;
  start(o: { windows: [number, number][]; allowed: string[]; title: string; quiet: boolean }): Promise<void>;
  stop(): Promise<void>;
  allow(o: { id: string; minutes: number }): Promise<void>;
  addListener(e: 'strayed' | 'stopped', f: (d: Stray) => void): Promise<{ remove(): Promise<void> }>;
}
const Native = registerPlugin<FocusGuard>('FocusGuard');

let st: GuardState = { kind: isAndroid ? 'android' : 'none', checked: false, usage: false, overlay: false, dnd: false };
const subs = new Set<() => void>();
const set = (x: Partial<GuardState>) => { st = { ...st, ...x }; subs.forEach((f) => f()); };
export const useGuard = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => st);
export const guardReady = (g = st) => (g.kind === 'android' ? g.usage && g.overlay : g.kind === 'extension' || g.kind === 'desktop');

// Which apps you've approved is about this device, so it isn't synced. Websites are in your profile, and are.
export const approvedApps = () => local.get<AppInfo[]>('study.apps', []);
export const setApprovedApps = (a: AppInfo[]) => local.set('study.apps', a);
export const DEFAULT_SITES = ['wikipedia.org', 'docs.google.com', 'drive.google.com', 'scholar.google.com', 'translate.google.com'];
/** "https://www.Example.com/page" → "example.com". Null if it isn't a site. */
export function siteOf(text: string): string | null {
  try { const h = new URL(/^[a-z]+:\/\//i.test(text.trim()) ? text.trim() : `https://${text.trim()}`).hostname.toLowerCase().replace(/^www\./, ''); return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h) ? h : null; } catch { return null; }
}

let onStray: (s: Stray) => void = () => {}; let onStopped: () => void = () => {};
const say = (m: object) => window.postMessage({ to: 'wellness-focus', ...m }, location.origin);
export async function refreshGuard(): Promise<void> {
  if (isAndroid) { try { set({ ...(await Native.status()), checked: true }); } catch { set({ checked: true }); } return; }
  if (desk) { set({ kind: (await desk.focusReady().catch(() => false)) ? 'desktop' : 'none', checked: true }); return; }
  if (isPreview) { set({ checked: true }); return; }
  say({ type: 'ping' }); setTimeout(() => { if (!st.checked) set({ checked: true }); }, 600);
}
export const openPermission = (which: 'usage' | 'overlay' | 'dnd' | 'app') => Native.open({ which }).catch(() => {});
export const listApps = async (): Promise<AppInfo[]> => (desk ? await desk.focusApps() : (await Native.apps()).apps).sort((a, b) => a.label.localeCompare(b.label));
export function startGuard(h: { strayed: (s: Stray) => void; stopped: () => void }): void {
  onStray = h.strayed; onStopped = h.stopped;
  if (isAndroid) { void Native.addListener('strayed', (d) => onStray(d)); void Native.addListener('stopped', () => onStopped()); }
  else if (desk) desk.onStray((s) => onStray(s));
  else window.addEventListener('message', (e: MessageEvent) => {
    if (e.source !== window || e.data?.from !== 'wellness-focus') return;
    if (e.data.type === 'hello') { const fresh = st.kind !== 'extension'; set({ kind: 'extension', checked: true }); if (fresh && last) void hold(JSON.parse(last)); }
    if (e.data.type === 'strayed') onStray({ id: String(e.data.host), label: String(e.data.host) });
    if (e.data.type === 'stopped') onStopped();
  });
  void refreshGuard();
  onLook(() => { if (looking()) void refreshGuard(); });
}
interface Hold { windows: [number, number][]; title: string; sites: string[]; away: boolean; quiet: boolean }
let last = '';
/** Starts, updates or (with null) ends the hold. Safe to call often: it only acts on a change. */
export async function hold(h: Hold | null, force = false): Promise<void> {
  const sig = h ? JSON.stringify(h) : '';
  if (sig === last && !force && !(h && st.kind === 'extension')) return;
  last = sig;
  try {
    if (isAndroid) { if (h) await Native.start({ windows: h.windows, title: h.title, quiet: h.quiet, allowed: h.away ? [] : approvedApps().map((a) => a.id) }); else await Native.stop(); }
    else if (desk) { if (h) await desk.focusStart({ windows: h.windows, sites: h.sites, allowed: approvedApps().map((a) => a.id) }); else await desk.focusStop(); }
    else if (st.kind === 'extension') say(h ? { type: 'start', windows: h.windows, title: h.title, sites: h.sites } : { type: 'stop' });
  } catch (e) { console.warn('deep focus unavailable', e); }
}
export const letIn = (s: Stray, minutes: number) => { if (isAndroid) void Native.allow({ id: s.id, minutes }).catch(() => {}); else if (desk) void desk.focusAllow(s.id, minutes); };
