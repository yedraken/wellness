import { addDays, weekStart } from './dates';
import type { Study } from './types';

/** The study side of "is it working?": how long you lock in for, whether you see blocks through, and when you're at your best. */
export const STEPS = [5, 15, 25, 50];
const RECENT = 28;
export const PARTS = [{ id: 'morning', name: 'mornings', from: 5, to: 12 }, { id: 'afternoon', name: 'afternoons', from: 12, to: 17 }, { id: 'evening', name: 'evenings', from: 17, to: 22 }, { id: 'night', name: 'late evenings', from: 22, to: 29 }] as const;
const partOf = (t: number) => { const h = new Date(t).getHours(); return PARTS.find((p) => (h < 5 ? h + 24 : h) >= p.from && (h < 5 ? h + 24 : h) < p.to)!; };

export interface Focus {
  weeks: { w: string; mins: number }[];
  blocks: number; mins: number; average: number; longest: number;
  /** Of blocks with a set length, how many you saw through. */
  seen: { done: number; of: number };
  deep: { blocks: number; mins: number; strays: number };
  best: { name: string; done: number; of: number } | null;
  most: string | null;
  next: Step | null;
}
export interface Step { from: number; to: number; why: string }
/** Longer blocks once the last few have been comfortable, shorter ones when they haven't. Studying's own progressive overload. */
export function nextStep(l: Study[], mins: number, today: string): Step | null {
  const i = STEPS.indexOf(mins); if (i < 0) return null;
  const last = l.filter((s) => s.mins === mins && s.day >= addDays(today, -21)).sort((a, b) => b.start - a.start).slice(0, 4);
  if (last.length < 3) return null;
  const early = last.filter((s) => s.early).length, strays = last.reduce((a, s) => a + (s.strays ?? 0), 0);
  if (early >= 3 && i > 0) return { from: mins, to: STEPS[i - 1], why: `You’ve stopped early in ${early} of your last ${last.length} blocks. A shorter one you finish beats a longer one you don’t.` };
  if (last.length === 4 && !early && strays <= 2 && i < STEPS.length - 1) return { from: mins, to: STEPS[i + 1], why: `You’ve seen through your last 4 blocks of ${mins} minutes. You might be ready for longer.` };
  return null;
}
export function focus(all: Study[], today: string): Focus {
  const l = all.filter((s) => s.day <= today), r = l.filter((s) => s.day > addDays(today, -RECENT)), known = r.filter((s) => s.mins !== undefined && s.mins > 0), deep = r.filter((s) => s.deep), sum = (a: Study[]) => Math.round(a.reduce((t, s) => t + s.secs, 0) / 60);
  const first = addDays(weekStart(today), -77), weeks = Array.from({ length: 12 }, (_, i) => addDays(first, i * 7)).map((w) => ({ w, mins: sum(l.filter((s) => s.day >= w && s.day < addDays(w, 7))) }));
  const parts = PARTS.map((p) => { const x = known.filter((s) => partOf(s.start) === p); return { name: p.name as string, done: x.filter((s) => !s.early).length, of: x.length }; }).filter((p) => p.of >= 4).sort((a, b) => b.done / b.of - a.done / a.of);
  const time = PARTS.map((p) => ({ name: p.name, m: sum(r.filter((s) => partOf(s.start) === p)) })).sort((a, b) => b.m - a.m)[0];
  const usual = [...known].sort((a, b) => b.start - a.start)[0]?.mins;
  return {
    weeks, blocks: r.length, mins: sum(r), average: r.length ? Math.round(sum(r) / r.length) : 0, longest: r.length ? Math.round(Math.max(...r.map((s) => s.secs)) / 60) : 0,
    seen: { done: known.filter((s) => !s.early).length, of: known.length }, deep: { blocks: deep.length, mins: sum(deep), strays: deep.reduce((a, s) => a + (s.strays ?? 0), 0) },
    best: parts.length > 1 && parts[0].done / parts[0].of - parts[parts.length - 1].done / parts[parts.length - 1].of >= 0.15 ? parts[0] : null, most: r.length >= 5 && time.m > 0 ? time.name : null, next: usual ? nextStep(l, usual, today) : null,
  };
}

// ── Breaks
export type Rest = 'breathe' | 'stretch' | 'move' | 'rest';
export const RESTS: { id: Rest; name: string }[] = [{ id: 'breathe', name: 'Breathe' }, { id: 'stretch', name: 'Stretch' }, { id: 'move', name: 'Walk about' }, { id: 'rest', name: 'Do nothing' }];
/** What this break's best spent on. Drifting a lot means a busy head; a long sit means a stiff body; otherwise they take turns. */
export function restFor(x: { round: number; mins: number; brk: number; strays: number }): { id: Rest; why: string } {
  if (x.strays >= 2) return { id: 'breathe', why: 'You drifted a few times, so give your head a minute.' };
  if (x.brk >= 10) return { id: 'move', why: 'It’s a long one, so get right away from the desk.' };
  if (x.mins >= 45) return { id: 'stretch', why: 'That was a long sit.' };
  return [{ id: 'move' as const, why: 'Get up before you do anything else.' }, { id: 'stretch' as const, why: 'Undo the chair a bit.' }, { id: 'rest' as const, why: 'Nothing at all is allowed.' }, { id: 'breathe' as const, why: 'A few slow ones before the next round.' }][(Math.max(1, x.round) - 1) % 4];
}
