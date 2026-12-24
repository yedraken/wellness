import { onLook, onScreen } from './desk';
import { local } from './platform';
let ctx: AudioContext | null = null;
export const audio = () => ctx;
/** Browsers only allow sound after a tap, so call this from one. */
export function wakeSound() { try { ctx ??= new AudioContext(); void ctx.resume(); } catch { /* no sound here */ } }
export const soundOn = () => local.get('sound', true);
export const setSound = (v: boolean) => local.set('sound', v);
function tone(freq: number, start: number, len: number, vol: number, type: OscillatorType = 'sine') {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + start;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.05);
}
export function restDone() { if (soundOn()) { tone(660, 0, 0.18, 0.3, 'triangle'); tone(880, 0.2, 0.35, 0.35, 'triangle'); } buzz([200, 90, 200, 90, 350]); }
export function tick() { if (soundOn()) tone(520, 0, 0.07, 0.15, 'triangle'); }
export function bell() { if (soundOn()) { tone(396, 0, 3.5, 0.22); tone(794, 0, 2.4, 0.08); tone(1190, 0, 1.5, 0.04); } }
export function buzz(p: number | number[]) { try { navigator.vibrate?.(p); } catch { /* no motor */ } }

let lock: WakeLockSentinel | null = null;
let want = false;
async function grab() { try { if (want && onScreen()) lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } }
/** Keeps the screen on while you train or breathe. The system drops it when you switch away, so take it back on return. */
export function keepAwake(on: boolean) { want = on; if (on) void grab(); else { void lock?.release().catch(() => {}); lock = null; } }
onLook(() => { if (!want) return; if (onScreen()) { if (!lock || lock.released) void grab(); } else { void lock?.release().catch(() => {}); lock = null; } });
