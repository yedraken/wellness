import { useSyncExternalStore } from 'react';
import { make, type Key } from '../core/make';
import { barSecs, partSecs, pulseHz, track, type PartKey } from '../core/music';
import { PLAYING_ID } from '../core/notify';
import { isTrack, mixName, RATE, SOUNDS, type LoopId, type Mix, type SoundId, type Stereo, type TrackId } from '../core/sounds';
import Render from './render.worker?worker&inline';
import { isAndroid, local } from './platform';
import { audio, wakeSound } from './sound';

/** Each place remembers its own mix: what you study to, what you meditate to, and whatever you last played. */
export type Slot = 'study' | 'calm' | 'free';
/** How strong the focus pulse is. */
export type Pulse = 0 | 1 | 2 | 3;
const DEPTH: Record<Pulse, number> = { 0: 0, 1: 0.25, 2: 0.5, 3: 0.8 };
export interface Ambient { on: boolean; slot: Slot; loading: boolean; volume: number; pulse: Pulse; until: number | null; mixes: Record<Slot, Mix> }
const ids = new Set(SOUNDS.map((s) => s.id));
const clean = (m: Mix): Mix => Object.fromEntries(Object.entries(m).filter(([k, v]) => ids.has(k as SoundId) && typeof v === 'number' && v > 0)) as Mix;
const saved = local.get<Partial<Record<Slot, Mix>>>('mixes', {});
let st: Ambient = { on: false, slot: 'free', loading: false, volume: local.get('volume', 0.6), pulse: local.get<Pulse>('pulse', 2), until: null, mixes: { study: clean(saved.study ?? { tide: 0.75 }), calm: clean(saved.calm ?? {}), free: clean(saved.free ?? { tide: 0.75 }) } };
const subs = new Set<() => void>();
const set = (x: Partial<Ambient>) => { st = { ...st, ...x }; subs.forEach((f) => f()); };
export const useAmbient = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => st);
export const ambient = () => st;

// ── Making the sounds, off the main thread so nothing stutters.
const cache = new Map<Key, AudioBuffer>();
const waiting = new Map<Key, Promise<AudioBuffer>>();
let worker: Worker | null | undefined;
function render(id: Key): Promise<Stereo> {
  if (worker === undefined) try { worker = new Render(); } catch { worker = null; }
  const w = worker;
  if (!w) return new Promise((r) => setTimeout(() => r(make(id)), 30));
  return new Promise((ok) => {
    const got = (e: MessageEvent<{ id: Key; b: Stereo }>) => { if (e.data.id === id) { off(); ok(e.data.b); } };
    const bad = () => { off(); worker = null; ok(make(id)); };
    const off = () => { w.removeEventListener('message', got); w.removeEventListener('error', bad); };
    w.addEventListener('message', got); w.addEventListener('error', bad); w.postMessage(id);
  });
}
const inUse = () => new Set([...live.values()].flatMap((v) => v.keys));
function buffer(id: Key): Promise<AudioBuffer> {
  const have = cache.get(id);
  if (have) { cache.delete(id); cache.set(id, have); return Promise.resolve(have); }
  let p = waiting.get(id);
  if (!p) {
    p = render(id).then((b) => {
      const a = audio()!.createBuffer(2, b[0].length, RATE); a.copyToChannel(b[0], 0); a.copyToChannel(b[1], 1);
      cache.set(id, a); waiting.delete(id);
      // Keep about 100 MB of finished sounds, oldest out first, never one that's playing.
      let size = [...cache.values()].reduce((n, x) => n + x.length * 8, 0); const busy = inUse();
      for (const [k, x] of cache) { if (size < 100e6) break; if (!busy.has(k) && k !== id) { cache.delete(k); size -= x.length * 8; } }
      return a;
    });
    waiting.set(id, p);
  }
  return p;
}

// ── Playing them. Everything loops and drifts inside the audio system itself, so it carries on smoothly
// when the page is slowed down in the background.
interface Voice { gain: GainNode; keys: Key[]; sources: AudioScheduledSourceNode[]; setPulse?: (d: number, secs: number) => void; dead?: boolean }
const live = new Map<SoundId, Voice>();
let master: GainNode | null = null;
let sleepTimer: ReturnType<typeof setTimeout> | undefined;
const curve = (v: number) => v * v; // ears hear loudness on a curve, so sliders feel even
function ramp(p: AudioParam, to: number, secs: number) { const t = audio()!.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(to, t + secs); }
function out(c: AudioContext): GainNode {
  if (!master) {
    master = c.createGain(); master.gain.value = 0;
    // A gentle ceiling, so stacking sounds at full volume never crackles.
    const top = c.createDynamicsCompressor(); top.threshold.value = -8; top.knee.value = 8; top.ratio.value = 12; top.attack.value = 0.004; top.release.value = 0.2;
    master.connect(top).connect(c.destination);
  }
  return master;
}
function drop(id: SoundId, fade: number) {
  const v = live.get(id); if (!v) return;
  live.delete(id); v.dead = true; ramp(v.gain.gain, 0, fade);
  const t = audio()!.currentTime + fade + 0.05; v.sources.forEach((s) => s.stop(t)); setTimeout(() => v.gain.disconnect(), (fade + 0.3) * 1000);
}
async function loopVoice(c: AudioContext, id: LoopId, v: Voice) {
  const b = await buffer(id);
  if (v.dead) return;
  const src = c.createBufferSource(); src.buffer = b; src.loop = true; src.connect(v.gain);
  src.start(0, id === 'bowls' || id === 'chimes' ? 0 : Math.random() * b.duration); // notes start at the top, weather anywhere
  v.sources.push(src);
}
/**
 * A track: each part loops at its own length, locked to one shared clock, with a slow drift in level.
 * The focus pulse only touches 200 Hz to 1 kHz, the middle of the music. Pulsing the bass is tiring and
 * pulsing the top end sounds like a fault.
 */
async function trackVoice(c: AudioContext, id: TrackId, v: Voice) {
  const t = track(id), bus = c.createGain(), t0 = c.currentTime + 0.1;
  const from = Math.floor(Math.random() * 400) * barSecs(t); // a different place in the piece each time, always on a bar line
  if (!t.pulse) bus.connect(v.gain);
  else {
    // A three-way split like the one in a good loudspeaker: the bands add back up to the original, and only the middle one pulses.
    const cut = (type: BiquadFilterType, hz: number, from: AudioNode) => { let n = from; for (let i = 0; i < 2; i++) { const f = c.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = -3.01; n.connect(f); n = f; } return n; }; // Q here is in dB
    const upper = cut('highpass', 200, bus), am = c.createGain(), osc = c.createOscillator(), depth = c.createGain(), d = DEPTH[st.pulse];
    cut('lowpass', 200, bus).connect(v.gain); cut('highpass', 1000, upper).connect(v.gain); cut('lowpass', 1000, upper).connect(am).connect(v.gain);
    am.gain.value = 1 - d / 2; depth.gain.value = d / 2; osc.frequency.value = pulseHz(t); osc.connect(depth).connect(am.gain); // swings between full and (1 − d)
    osc.start(t0 - 1 / (4 * pulseHz(t))); // peaks land on the beat
    v.sources.push(osc); v.setPulse = (x, s) => { ramp(am.gain, 1 - x / 2, s); ramp(depth.gain, x / 2, s); };
  }
  for (const p of t.parts) { // the first part plays as soon as it's made and the rest join in
    const b = await buffer(`${id}/${p.id}` as PartKey);
    if (v.dead) return;
    const src = c.createBufferSource(), g = c.createGain(), into = c.createGain(), when = c.currentTime + 0.06, len = partSecs(t, p);
    src.buffer = b; src.loop = true; g.gain.value = p.level;
    if (p.drift) { const o = c.createOscillator(), k = c.createGain(), d = p.drift.depth; o.frequency.value = 1 / (p.drift.every * (p.drift.every > 20 ? 0.9 + Math.random() * 0.2 : 1)); g.gain.value = p.level * (1 - d / 2); k.gain.value = (p.level * d) / 2; o.connect(k).connect(g.gain); o.start(); v.sources.push(o); }
    into.gain.setValueAtTime(0, when); into.gain.linearRampToValueAtTime(1, when + 3);
    src.connect(g).connect(into).connect(bus);
    src.start(when, (((from + when - t0) % len) + len) % len);
    v.sources.push(src);
  }
}
let turn = 0;
async function apply(fade: number) {
  const mine = ++turn, c = audio();
  if (!c) return;
  const m = out(c), mix = st.on ? st.mixes[st.slot] : {};
  for (const id of [...live.keys()]) if (!mix[id]) drop(id, fade);
  const jobs: Promise<void>[] = [];
  for (const id of Object.keys(mix) as SoundId[]) {
    const have = live.get(id);
    if (have) { ramp(have.gain.gain, curve(mix[id]!), 0.15); continue; }
    const gain = c.createGain(); gain.gain.value = 0; gain.connect(m);
    const v: Voice = { gain, sources: [], keys: isTrack(id) ? track(id).parts.map((p) => `${id}/${p.id}` as PartKey) : [id] };
    live.set(id, v); ramp(gain.gain, curve(mix[id]!), fade);
    jobs.push(isTrack(id) ? trackVoice(c, id, v) : loopVoice(c, id, v));
  }
  if (jobs.length) { set({ loading: true }); await Promise.all(jobs); }
  if (mine === turn) set({ loading: false });
}
export function play(slot: Slot, fade = 1.5): void {
  if (!Object.keys(st.mixes[slot]).length) { if (st.on) stop(); return; }
  wakeSound();
  const c = audio();
  if (!c) return;
  clearTimeout(sleepTimer);
  set({ on: true, slot, until: null });
  ramp(out(c).gain, curve(st.volume), 0.3); // also undoes a finished sleep fade
  void apply(fade);
  void service();
}
export function stop(fade = 1.2): void {
  clearTimeout(sleepTimer);
  if (!st.on) return;
  set({ on: false, until: null, loading: false });
  void apply(fade);
  void service();
}
export function setMix(slot: Slot, mix: Mix): void {
  const mixes = { ...st.mixes, [slot]: clean(mix) };
  local.set('mixes', mixes); set({ mixes });
  if (st.on && st.slot === slot) { if (Object.keys(mixes[slot]).length) { void apply(1.5); void service(); } else stop(); }
}
export function setVolume(v: number): void { local.set('volume', v); set({ volume: v }); if (master && st.on) ramp(master.gain, curve(v), 0.1); }
export function setPulse(p: Pulse): void { local.set('pulse', p); set({ pulse: p }); live.forEach((v) => v.setPulse?.(DEPTH[p], 0.6)); }
/** Fades over the last 20 seconds. The fade is handed to the audio system, so it's smooth with the screen off. */
export function sleepIn(mins: number | null): void {
  clearTimeout(sleepTimer);
  if (!st.on || !master) return;
  const c = audio()!, t = c.currentTime, v = curve(st.volume);
  master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(v, t);
  if (!mins) { set({ until: null }); return; }
  const s = mins * 60;
  master.gain.setValueAtTime(v, t + s - 20); master.gain.linearRampToValueAtTime(0, t + s);
  set({ until: Date.now() + s * 1000 });
  sleepTimer = setTimeout(() => stop(0.1), s * 1000);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && st.on) void audio()?.resume(); });

// ── On Android, an ongoing notification keeps the app running with the screen off, for sound or for a study timer.
let label = ''; let shown = ''; let running = false; let queue = Promise.resolve(); let listening = false;
/** Called by the study timer, so breaks and automatic rounds keep running while it's quiet. */
export function stayAwake(text: string): void { if (text !== label) { label = text; void service(); } }
function service(): Promise<void> {
  if (!isAndroid) return Promise.resolve();
  queue = queue.then(async () => {
    const { ForegroundService } = await import('@capawesome-team/capacitor-android-foreground-service');
    const sound = st.on ? mixName(st.mixes[st.slot]) : '', want = [label, sound].filter(Boolean).join(' with ').replace(/ with (.)/, (_, x: string) => ` with ${x.toLowerCase()}`);
    const sig = want && `${want}|${sound}`;
    if (sig === shown) return;
    if (!listening) { listening = true; await ForegroundService.addListener('buttonClicked', () => stop()); }
    const o = { id: PLAYING_ID, title: want, body: sound ? 'Playing in Wellness' : 'Running in Wellness', smallIcon: 'ic_stat_wellness', silent: true, notificationChannelId: 'playing', serviceType: 2 as never /* mediaPlayback */, buttons: sound ? [{ id: 1, title: 'Stop the sound' }] : [] };
    if (!want) { await ForegroundService.stopForegroundService(); running = false; shown = ''; }
    // Android can refuse to change the wording from the background. That's fine: the old one stays up and keeps us going.
    else if (running) { await ForegroundService.updateForegroundService(o).catch(() => {}); shown = sig; }
    else { await ForegroundService.startForegroundService(o); running = true; shown = sig; }
    // Android closes an app that stops this service before it has finished starting, so never hurry it.
    await new Promise((r) => setTimeout(r, 900));
  }).catch((e) => { console.warn('background sound unavailable', e); });
  return queue;
}
