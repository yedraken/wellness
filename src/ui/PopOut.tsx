import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { clock } from '../core/dates';
import { elapsed, pause, remaining, resume } from '../app/study';
import { isAndroid, isDesktop, isPreview } from '../app/platform';
import { PlateTimer } from './art';
import { colourOf, useStudy } from './Study';
import { useNow } from './Session';

/** On a PC you study in other windows, so the timer can float above them, and the tab's title counts down. */
interface Pip { requestWindow(o: { width: number; height: number }): Promise<Window> }
const pip = () => (window as unknown as { documentPictureInPicture?: Pip }).documentPictureInPicture;
let win: Window | null = null;
const subs = new Set<() => void>();
const set = (w: Window | null) => { win = w; subs.forEach((f) => f()); };
export const usePopped = () => ({ on: !!useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => win), can: !isAndroid && !isPreview && (isDesktop || !!pip()) });
export async function popOut(): Promise<void> {
  if (win) { win.close(); return; }
  try {
    // The Windows app keeps this one on top of everything (desktop/main.mjs). Browsers have their own way.
    const w = isDesktop ? window.open('about:blank', 'study-timer')! : await pip()!.requestWindow({ width: 300, height: 380 });
    for (const s of document.styleSheets) try { const e = w.document.createElement('style'); e.textContent = [...s.cssRules].map((r) => r.cssText).join('\n'); w.document.head.append(e); } catch { /* not ours to read */ }
    w.document.documentElement.dataset.theme = 'dark'; w.document.title = 'Study timer'; w.document.body.className = 'floor';
    w.addEventListener('pagehide', () => set(null)); set(w);
  } catch { /* closed or refused */ }
}
export function StudyExtras() {
  const r = useStudy(), busy = !!r && (r.phase === 'focus' || r.phase === 'break'), now = useNow(1000, busy && !!r?.since), w = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => win);
  const [name] = useState(document.title);
  const text = busy ? clock(r.total ? Math.ceil(remaining(r, now)) : elapsed(r, now)) : '';
  useEffect(() => { document.title = busy ? `${text} ${r.phase === 'break' ? 'Break' : r.task || 'Studying'}` : name; }, [busy, text, name, r?.phase, r?.task]);
  useEffect(() => { if (!busy) win?.close(); }, [busy]);
  if (!w || !busy) return null;
  return createPortal(<div className="p-3 grid gap-2 min-h-dvh content-center text-center"><p className="font-semibold truncate">{r.phase === 'break' ? 'Break' : r.task || 'One thing at a time'}</p><PlateTimer left={r.total ? remaining(r, now) / r.total : 1} colour={colourOf(r)} big={text} small={r.since ? (r.rounds ? `round ${r.round} of ${r.rounds.rounds}` : 'left') : 'paused'} label={text} /><button className="btn btn-sm" onClick={() => (r.since ? pause() : resume())}>{r.since ? 'Pause' : 'Carry on'}</button></div>, w.document.body);
}
