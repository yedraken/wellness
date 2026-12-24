import type { TrackId } from './sounds';
import STEMS from './stems.json';

/**
 * Focus music, produced from recordings of real instruments (see scripts/music) and arranged live.
 *
 * Each piece is up to nine stems (drums, bass, chords, hooks and so on) in two chapters with different chords.
 * The arranger moves between scenes every few bars, so a piece breathes the way a track does: sparse, groove,
 * full, break. Changes land on the beat and stay moderate, because a sudden drop or build grabs attention.
 *
 * The focus pulse is added live by the player, so its strength can change while it plays. Each track's pulse
 * is the whole number per beat nearest 16 a second, so it always sits on the beat.
 */
export type Kind = 'd' | 'b' | 'c' | 'h' | 'p' | 't'; // drums, bass, chords, hook, pad, texture
interface Made { bpm: number; bars: number; secs: number; stems: Record<string, Kind>[] }
const MADE = STEMS as unknown as Record<TrackId, Made>;
/** How busy: 1 is sparse, 4 is everything. */
export type Energy = 1 | 2 | 3 | 4;
export interface Scene { on: string[]; e: Energy }
export interface Track extends Made { id: TrackId; pulse: boolean; scenes: Scene[] }
const PULSE_HZ = 16;
export const pulseHz = (t: { bpm: number }) => (Math.round((PULSE_HZ * 60) / t.bpm) * t.bpm) / 60;

const S = (t: string): Scene[] => t.trim().split('\n').map((l) => { const [e, ...on] = l.trim().split(/\s+/); return { e: Number(e) as Energy, on }; });
const SCENES: Record<TrackId, Scene[]> = {
  keys: S(`1 chords air bass
    2 light chords bass air
    2 light chords hook air
    3 drums bass chords air
    3 drums bass chords hook air
    3 drums bass chords hook2 air
    4 drums bass chords hook hook2 air`),
  piano: S(`1 chords cello
    1 chords left hook
    2 chords left cello bass
    2 chords left hook violins
    3 chords left drums bass cello
    3 chords left drums bass hook
    4 chords left drums bass cello violins hook`),
  guitar: S(`1 pick bass
    2 pick bass perc
    2 pick strings hook
    3 pick bass drums
    3 pick bass drums hook
    3 pick strum bass drums hook2
    4 pick strum bass drums perc strings hook`),
  strings: S(`1 cello long
    2 cello viola bass
    2 viola long hook
    3 cello viola bass drums
    3 cello viola drums bass hook
    4 cello viola violin long bass drums
    4 cello viola violin long bass drums hook`),
  sunny: S(`1 chords bass light
    2 chops bass light perc
    2 chords hook strings light
    3 drums bass chops
    3 drums bass chords perc hook
    3 drums bass chops chords perc
    4 drums bass chops chords perc strings hook2
    4 drums bass chops chords perc hook`),
  wood: S(`1 marimba low pad
    2 marimba answer shaker bass
    2 marimba low hook pad perc
    3 marimba bass drums shaker
    3 marimba answer bass drums perc
    3 marimba low bass drums perc hook2
    4 marimba answer low bass drums perc shaker hook`),
  arcade: S(`1 pad arp
    2 pad bass light
    2 pad arp hook2 light
    3 drums bass pad
    3 drums bass pad arp
    3 drums bass pad hook
    4 drums bass pad arp hook hook2`),
  drive: S(`1 pad pluck
    2 pad pluck light bass
    2 pad hook light
    3 drums bass pad
    3 drums bass pluck
    3 drums bass pad pluck
    4 drums bass pad pluck hook
    4 drums bass pad pluck hook2`),
  techno: S(`1 pad stab light
    2 stab seq light bass
    2 pad seq stab light
    3 drums rumble stab
    3 drums rumble bass stab
    3 drums rumble bass seq pad
    4 drums rumble bass stab seq ride
    4 drums rumble bass stab seq pad ride`),
  rush: S(`1 pad chords
    2 light chords bass pad
    2 pad chords hook light
    3 drums bass chords
    3 drums bass chords hook
    3 drums bass pad perc hook2
    4 drums bass chords pad perc hook`),
  tide: S(`1 pad cello
    1 pad hook
    2 pad arp cello bass
    2 pad arp hook bass
    3 pad arp drums bass
    3 pad arp drums bass cello violins
    4 pad arp drums shaker bass cello violins hook
    4 pad arp drums shaker bass cello hook2`),
  float: S(`1 pad cello
    1 pad violas hook
    2 pad cello bass
    2 pad cello violas bass hook2
    2 pad cello violas bass hook`),
};
export const track = (id: TrackId): Track => ({ ...MADE[id], id, pulse: id !== 'float', scenes: SCENES[id] });
export const barSecs = (t: { bpm: number }) => 240 / t.bpm;
export const stemUrl = (id: TrackId, chapter: 0 | 1, stem: string) => `music/${id}/${chapter}-${stem}.webm`;
/** Each file has this much of the loop wrapped round both ends, so the join is never near the edge of a file. */
export const WRAP = 0.25;
/** Pads and bass have little up top, so they're unpacked at a lower rate to save memory. */
export const stemRate = (k: Kind) => (k === 'd' || k === 't' ? 32000 : 24000);

/** How lively you want it. The arranger stays near this and visits its neighbours. */
export type Lively = 0 | 1 | 2;
const RANGE: Record<Lively, [Energy, Energy]> = { 0: [1, 2], 1: [2, 3], 2: [3, 4] };
/** Bars in a section: about twenty seconds, and always a whole number of chord cycles. */
export const sectionBars = (t: { bpm: number; bars: number }) => (240 / t.bpm) * 8 < 13 ? 16 : 8;

/**
 * Picks what comes next. It never repeats a scene, never leaps more than one step in energy, brings back whatever
 * hasn't been heard for longest, and takes a breather after a long busy stretch.
 */
export function nextScene(t: Pick<Track, 'scenes'>, past: number[], lively: Lively, rnd: () => number): number {
  const [lo, hi] = RANGE[lively], last = past[past.length - 1], now = last === undefined ? null : t.scenes[last].e;
  let busy = 0; for (let i = past.length - 1; i >= 0 && t.scenes[past[i]].e >= hi; i--) busy++;
  const score = (s: Scene, i: number) => {
    if (i === last) return -99;
    const ago = past.lastIndexOf(i) < 0 ? 8 : past.length - 1 - past.lastIndexOf(i);
    let v = Math.min(8, ago) * 0.5 + rnd() * 2;
    if (now === null) v -= Math.abs(s.e - Math.min(2, lo + 0.5)) * 4; // ease in
    else if (Math.abs(s.e - now) > 1) v -= 20;
    if (s.e < lo) v -= busy >= 5 ? 0 : 5 * (lo - s.e);
    if (s.e > hi) v -= 6 * (s.e - hi);
    if (busy >= 5 && s.e < hi) v += 4;
    return v;
  };
  return t.scenes.map((s, i) => [score(s, i), i]).sort((a, b) => b[0] - a[0])[0][1];
}
/** The next `n` scenes, following on from what's been played. */
export function plan(t: Pick<Track, 'scenes'>, past: number[], n: number, lively: Lively, rnd: () => number): number[] {
  const all = [...past];
  for (let i = 0; i < n; i++) all.push(nextScene(t, all, lively, rnd));
  return all.slice(past.length);
}
