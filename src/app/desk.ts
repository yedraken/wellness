/** The Windows app's side door (desktop/preload.cjs). Null everywhere else. */
export interface Look { shown: boolean; focused: boolean }
export interface DeskNote { title: string; body: string; type: string; route: string; key?: string; actions?: { id: string; title: string }[] }
export interface DeskStray { id: string; label: string; kind: 'app' | 'site' }
interface Desk {
  look(): Promise<Look>; onLook(f: (l: Look) => void): void; onWake(f: () => void): void;
  settings(): Promise<{ keep: boolean; login: boolean }>; setSettings(x: { keep?: boolean; login?: boolean }): Promise<{ keep: boolean; login: boolean }>;
  notify(n: DeskNote): Promise<boolean>; onNotify(f: (e: { action: string; data: object }) => void): void;
  pickFolder(): Promise<string | null>; readFolder(): Promise<{ name: string; text: string }[] | null>; writeFolder(name: string, text: string): Promise<void>; forgetFolder(): Promise<void>;
  getSecret(): Promise<string | null>; setSecret(t: string | null): Promise<void>;
  focusReady(): Promise<boolean>; focusApps(): Promise<{ id: string; label: string }[]>; focusStart(h: { windows: [number, number][]; allowed: string[]; sites: string[] }): Promise<void>; focusStop(): Promise<void>; focusAllow(id: string, minutes: number): Promise<void>; onStray(f: (s: DeskStray) => void): void;
}
export const desk = (typeof window === 'undefined' ? null : (window as unknown as { wellnessDesk?: Desk }).wellnessDesk) ?? null;

let look: Look = { shown: !desk, focused: !desk }; // the Windows app can start hidden, so it says when it's seen
const subs = new Set<() => void>();
if (desk) { const take = (l: Look) => { look = l; subs.forEach((f) => f()); }; desk.onLook(take); void desk.look().then(take); }
/** Is anyone looking at the app? In the Windows app that means it's the window you're using, not one behind it. */
export const looking = () => (desk ? look.focused : document.visibilityState === 'visible');
/** Is it on the screen at all? */
export const onScreen = () => (desk ? look.shown : document.visibilityState === 'visible');
/** Runs whenever either of those changes. */
export function onLook(f: () => void): () => void {
  if (desk) subs.add(f); else document.addEventListener('visibilitychange', f);
  return () => { subs.delete(f); if (!desk) document.removeEventListener('visibilitychange', f); };
}
