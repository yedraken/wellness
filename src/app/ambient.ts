import { useSyncExternalStore } from 'react';
import { make, type Key } from '../core/make';
import { barSecs, plan, pulseHz, sectionBars, stemRate, stemUrl, track, WRAP, type Lively, type Track } from '../core/music';
import { PLAYING_ID } from '../core/notify';
import { BREAK_MIXES, isTrack, mixName, NIGHT_MIXES, RATE, WAKE_MIXES, SOUNDS, type LoopId, type Mix, type SoundId, type Stereo, type TrackId } from '../core/sounds';
import Render from './render.worker?worker&inline';
import { isAndroid, local } from './platform';
import { audio, wakeSound } from './sound';

/** Each place remembers its own mix: what you study to, what you have on in breaks, meditate to, fall asleep to, wake up to, and whatever you last played. */
export type Slot = 'study' | 'break' | 'calm' | 'night' | 'wake' | 'free';
/** Music and everything else have their own levels, under the one volume. The spoken voice has its own too, in voice.ts. */
export type Bus = 'music' | 'ambience';
/** How strong the focus pulse is. */
export type Pulse = 0 | 1 | 2 | 3;
const DEPTH: Record<Pulse, number> = { 0: 0, 1: 0.25, 2: 0.5, 3: 0.8 };
export interface Ambient { on: boolean; slot: Slot; loading: boolean; failed: boolean; volume: number; pulse: Pulse; lively: Lively; until: number | null; mixes: Record<Slot, Mix>; levels: Record<Bus, number>; /** When the wake-up sounds should be at full volume. */ wake: number | null }
const ids = new Set(SOUNDS.map((s) => s.id));
const clean = (m: Mix): Mix => Object.fromEntries(Object.entries(m).filter(([k, v]) => ids.has(k as SoundId) && typeof v === 'number' && v > 0)) as Mix;
const saved = local.get<Partial<Record<Slot, Mix>>>('mixes', {});
let st: Ambient = { on: false, slot: 'free', loading: false, failed: false, volume: local.get('volume', 0.6), pulse: local.get<Pulse>('pulse', 2), lively: local.get<Lively>('lively', 1), until: null, mixes: { study: clean(saved.study ?? { keys: 0.75 }), calm: clean(saved.calm ?? {}), free: clean(saved.free ?? { keys: 0.75 }), break: clean(saved.break ?? BREAK_MIXES[0].mix), night: clean(saved.night ?? NIGHT_MIXES[0].mix), wake: clean(saved.wake ?? WAKE_MIXES[0].mix) }, levels: { music: 1, ambience: 1, ...local.get('levels', {}) }, wake: null };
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
interface Voice { gain: GainNode; keys: Key[]; sources: AudioScheduledSourceNode[]; setPulse?: (d: number, secs: number) => void; relively?: () => void; end?: () => void; dead?: boolean }
const live = new Map<SoundId, Voice>();
let master: GainNode | null = null;
const buses: Partial<Record<Bus, GainNode>> = {};
const busOf = (id: SoundId): Bus => (isTrack(id) ? 'music' : 'ambience');
let sleepTimer: ReturnType<typeof setTimeout> | undefined;
const curve = (v: number) => v * v; // ears hear loudness on a curve, so sliders feel even
function ramp(p: AudioParam, to: number, secs: number) { const t = audio()!.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(to, t + secs); }
function out(c: AudioContext): GainNode {
  if (!master) {
    master = c.createGain(); master.gain.value = 0;
    // A gentle ceiling, so stacking sounds at full volume never crackles.
    const top = c.createDynamicsCompressor(); top.threshold.value = -8; top.knee.value = 8; top.ratio.value = 12; top.attack.value = 0.004; top.release.value = 0.2;
    master.connect(top).connect(c.destination);
    for (const b of ['music', 'ambience'] as const) { const g = (buses[b] = c.createGain()); g.gain.value = curve(st.levels[b]); g.connect(master); }
  }
  return master;
}
function drop(id: SoundId, fade: number) {
  const v = live.get(id); if (!v) return;
  live.delete(id); v.dead = true; v.end?.(); ramp(v.gain.gain, 0, fade);
  const t = audio()!.currentTime + fade + 0.05; v.sources.forEach((s) => s.stop(t)); setTimeout(() => v.gain.disconnect(), (fade + 0.3) * 1000);
}
async function loopVoice(c: AudioContext, id: LoopId, v: Voice) {
  const b = await buffer(id);
  if (v.dead) return;
  const src = c.createBufferSource(); src.buffer = b; src.loop = true; src.connect(v.gain);
  src.start(0, id === 'bowls' || id === 'chimes' ? 0 : Math.random() * b.duration); // notes start at the top, weather anywhere
  v.sources.push(src);
}
// Stems are files that come with the app. Unpacked they're large, so only the chapter that's playing is kept.
async function stem(t: Track, ch: 0 | 1, name: string): Promise<AudioBuffer> {
  const r = await fetch(new URL(stemUrl(t.id, ch, name), document.baseURI));
  if (!r.ok) throw new Error(`music ${r.status}`);
  return new OfflineAudioContext(2, 1, stemRate(t.stems[ch][name])).decodeAudioData(await r.arrayBuffer());
}
/**
 * A piece of music. Every stem of a chapter loops on one shared clock, and the arranger opens and closes them at
 * section boundaries. Twenty minutes of moves are handed to the audio system at a time, so it carries on properly
 * even when the page is asleep. Every few minutes the other chapter is loaded and takes over on a bar line.
 *
 * The focus pulse only touches 200 Hz to 1 kHz, the middle of the music. Pulsing the bass is tiring and
 * pulsing the top end sounds like a fault.
 */
async function trackVoice(c: AudioContext, id: TrackId, v: Voice) {
  const t = track(id), bus = c.createGain(), glue = c.createDynamicsCompressor(), bar = barSecs(t), sec = sectionBars(t) * bar, t0 = c.currentTime + 0.15;
  // A light squeeze over everything, so the parts sit together like one record.
  glue.threshold.value = -20; glue.knee.value = 14; glue.ratio.value = 2; glue.attack.value = 0.03; glue.release.value = 0.25; bus.connect(glue);
  if (!t.pulse) glue.connect(v.gain);
  else {
    // A three-way split like the one in a good loudspeaker: the bands add back up to the original, and only the middle one pulses.
    const cut = (type: BiquadFilterType, hz: number, from: AudioNode) => { let n = from; for (let i = 0; i < 2; i++) { const f = c.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = -3.01; n.connect(f); n = f; } return n; }; // Q here is in dB
    const upper = cut('highpass', 200, glue), am = c.createGain(), osc = c.createOscillator(), depth = c.createGain(), d = DEPTH[st.pulse];
    cut('lowpass', 200, glue).connect(v.gain); cut('highpass', 1000, upper).connect(v.gain); cut('lowpass', 1000, upper).connect(am).connect(v.gain);
    am.gain.value = 1 - d / 2; depth.gain.value = d / 2; osc.frequency.value = pulseHz(t); osc.connect(depth).connect(am.gain); // swings between full and (1 − d)
    osc.start(t0 - 1 / (4 * pulseHz(t)) > 0 ? t0 - 1 / (4 * pulseHz(t)) : 0); // peaks land on the beat
    v.sources.push(osc); v.setPulse = (x, s) => { ramp(am.gain, 1 - x / 2, s); ramp(depth.gain, x / 2, s); };
  }
  interface Chapter { ch: 0 | 1; gate: GainNode; g: Map<string, GainNode>; src: AudioBufferSourceNode[] }
  let cur: Chapter, first = 0, scenes: number[] = []; // scenes[i] plays from t0 + (first + i) sections
  const at = (i: number) => t0 + i * sec, section = () => Math.max(0, Math.floor((c.currentTime - t0) / sec));
  /** Opens and closes stems for sections from `from` on. Drums and bass come in on the beat; the rest eases across. */
  const write = (k: Chapter, from: number) => {
    for (const [name, g] of k.g) {
      const kind = t.stems[k.ch][name], hard = kind === 'd' || kind === 'b', on = (i: number) => (i < first ? 0 : t.scenes[scenes[i - first] ?? scenes[scenes.length - 1]].on.includes(name) ? 1 : 0);
      const now = Math.max(c.currentTime, at(from)); g.gain.cancelScheduledValues(now); let was = from > first ? on(from - 1) : 0; g.gain.setValueAtTime(was, now);
      for (let i = from; i < first + scenes.length; i++) {
        const x = on(i), when = Math.max(now + 0.01, at(i)); if (x === was) continue;
        if (x) { const lead = hard ? 0.03 : Math.min(bar, 2); g.gain.setValueAtTime(0, Math.max(now, when - lead * 0.5)); g.gain.linearRampToValueAtTime(1, when + lead * 0.5); }
        else { g.gain.setValueAtTime(1, when - 0.02); g.gain.linearRampToValueAtTime(0, when + (hard ? 0.25 : bar * 1.5)); } // tails ring out
        was = x;
      }
    }
  };
  const open = (ch: 0 | 1): Chapter => { const gate = c.createGain(); gate.connect(bus); return { ch, gate, g: new Map(), src: [] }; };
  const add = async (k: Chapter, name: string) => {
    const b = await stem(t, k.ch, name); if (v.dead) return;
    const s = c.createBufferSource(), g = c.createGain(), when = c.currentTime + 0.08; g.gain.value = 0;
    s.buffer = b; s.loop = true; s.loopStart = WRAP; s.loopEnd = WRAP + t.secs; s.connect(g).connect(k.gate);
    s.start(when, WRAP + ((((when - t0) % t.secs) + t.secs) % t.secs)); k.g.set(name, g); k.src.push(s); v.sources.push(s);
  };
  const names = (ch: 0 | 1) => Object.keys(t.stems[ch]);
  const AHEAD = Math.ceil(1200 / sec); let past: number[] = [];
  const more = () => { scenes = plan(t, past, AHEAD, st.lively, Math.random); };
  more(); cur = open(Math.random() < 0.5 ? 0 : 1);
  // What the first scene needs comes first, so there's something to hear straight away.
  const need = t.scenes[scenes[0]].on, order = [...need, ...names(cur.ch).filter((n) => !need.includes(n))];
  for (const n of order) { await add(cur, n); if (v.dead) return; if (cur.g.size >= Math.min(3, need.length)) { write(cur, section()); if (cur.g.size === need.length) set({ loading: false }); } }
  write(cur, section());
  // Looks in now and then: tops up the plan, and swaps chapters. If the page is asleep, the music just stays where it is.
  let swapping = false, nextSwap = Math.round(180 / sec) + 1;
  const look = async () => {
    if (v.dead) return;
    const i = section(), used = i - first;
    if (used > AHEAD * 0.5) { past = [...past, ...scenes.slice(0, used + 1)].slice(-12); const keep = scenes[used]; first = i; scenes = [keep, ...plan(t, past, AHEAD, st.lively, Math.random)]; write(cur, i + 1); }
    if (i >= nextSwap && !swapping) {
      swapping = true;
      try {
        const next = open(cur.ch ? 0 : 1); next.gate.gain.value = 0;
        for (const n of names(next.ch)) { await add(next, n); if (v.dead) return; }
        const k = section() + 1, T = at(k), old = cur; cur = next; write(next, section());
        next.gate.gain.setValueAtTime(0, T - 0.05); next.gate.gain.linearRampToValueAtTime(1, T + 0.05); old.gate.gain.setValueAtTime(1, T - 0.05); old.gate.gain.linearRampToValueAtTime(0, T + 1.2);
        old.src.forEach((s) => { s.stop(T + 1.5); s.onended = () => { s.disconnect(); s.buffer = null; v.sources = v.sources.filter((x) => x !== s); }; });
        nextSwap = k + Math.round(180 / sec);
      } catch { nextSwap = section() + 4; }
      swapping = false;
    }
  };
  const timer = setInterval(() => void look(), 5000); v.end = () => clearInterval(timer);
  v.relively = () => { const i = section(), used = Math.min(scenes.length - 1, i - first); past = [...past, ...scenes.slice(0, used + 1)].slice(-12); const keep = scenes[used]; first = i; scenes = [keep, ...plan(t, past, AHEAD, st.lively, Math.random)]; write(cur, i + 1); };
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
    const gain = c.createGain(); gain.gain.value = 0; gain.connect(buses[busOf(id)] ?? m);
    const v: Voice = { gain, sources: [], keys: isTrack(id) ? [] : [id] };
    live.set(id, v); ramp(gain.gain, curve(mix[id]!), fade);
    jobs.push(isTrack(id) ? trackVoice(c, id, v).catch((e) => { console.warn('music unavailable', e); if (live.get(id) === v) { drop(id, 0.1); set({ failed: true }); } }) : loopVoice(c, id, v));
  }
  if (jobs.length) { set({ loading: true, failed: false }); await Promise.all(jobs); }
  if (mine === turn) set({ loading: false });
}
/**
 * Wake-up sounds: nothing at first, then louder over the last few minutes, so you surface rather than jump. This only works
 * while the app is running, so everywhere that offers it says to keep your usual alarm on.
 */
const RISE = 10 * 60_000, AFTER = 20 * 60_000;
let wakeTimer: ReturnType<typeof setTimeout> | undefined;
export function wakeAt(at: number | null): void {
  local.set('wakeAt', at); set({ wake: at }); void service(); armWake();
}
function armWake() {
  clearTimeout(wakeTimer);
  const at = st.wake; if (!at) return;
  const now = Date.now(), begin = at - RISE;
  if (now > at + AFTER) { if (st.on && st.slot === 'wake') stop(20); wakeAt(null); return; }
  if (now >= begin && !(st.on && st.slot === 'wake')) {
    if (!Object.keys(st.mixes.wake).length) { wakeAt(null); return; }
    wakeSound(); const c = audio();
    if (c) {
      clearTimeout(sleepTimer); set({ on: true, slot: 'wake', until: null });
      const g = out(c).gain, t = c.currentTime, left = Math.max(5, (at - now) / 1000); g.cancelScheduledValues(t); g.setValueAtTime(0.0001, t); g.linearRampToValueAtTime(curve(st.volume), t + left);
      void apply(2); void service();
    }
  }
  wakeTimer = setTimeout(armWake, Math.min(30_000, Math.max(500, now < begin ? begin - now : 30_000)));
}
/** Picks the plan back up after a reload in the night. */
export function startWake() { const at = local.get<number | null>('wakeAt', null); if (at && at > Date.now() - AFTER) { st = { ...st, wake: at }; armWake(); void service(); } else if (at) local.set('wakeAt', null); }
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
  if (st.slot === 'wake' && st.wake && Date.now() >= st.wake - RISE) { clearTimeout(wakeTimer); local.set('wakeAt', null); set({ wake: null }); } // you're up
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
export function setLevel(b: Bus, v: number): void { const levels = { ...st.levels, [b]: v }; local.set('levels', levels); set({ levels }); const g = buses[b]; if (g) ramp(g.gain, curve(v), 0.1); }
export function setPulse(p: Pulse): void { local.set('pulse', p); set({ pulse: p }); live.forEach((v) => v.setPulse?.(DEPTH[p], 0.6)); }
export function setLively(x: Lively): void { local.set('lively', x); set({ lively: x }); live.forEach((v) => v.relively?.()); }
/** Stops after a while, fading over the last 20 seconds, or longer for falling asleep to. The fade is handed to the audio system, so it's smooth with the screen off. */
export function sleepIn(mins: number | null, fade = 20): void {
  clearTimeout(sleepTimer);
  if (!st.on || !master) return;
  const c = audio()!, t = c.currentTime, v = curve(st.volume);
  master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(v, t);
  if (!mins) { set({ until: null }); return; }
  const s = mins * 60;
  master.gain.setValueAtTime(v, t + Math.max(0, s - fade)); master.gain.linearRampToValueAtTime(0, t + s);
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
    const sound = st.on ? mixName(st.mixes[st.slot]) : '', waiting = st.wake && !label && !sound ? `Wake-up sounds at ${new Date(st.wake).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : '', want = waiting || [label, sound].filter(Boolean).join(' with ').replace(/ with (.)/, (_, x: string) => ` with ${x.toLowerCase()}`);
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
