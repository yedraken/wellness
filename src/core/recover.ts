import { CARDIO_KINDS } from './cardio';
import { exercise } from './exercises';
import { working } from './progress';
import { MUSCLES, type Cardio, type Muscle, type Session, type Sore } from './types';

const HOUR = 3_600_000;
export type Feel = 'ready' | 'nearly' | 'tired';
export interface Recovery {
  muscle: Muscle;
  /** 0 = just trained, 1 = ready. */
  pct: number;
  state: Feel;
  readyAt: number | null;
  last: number | null;
  sets: number;
  /** Set by you, not worked out. */
  said?: 'sore' | 'fine';
}

/**
 * Hours before a muscle is ready again: about two days after three hard sets, about three after seven.
 * That follows the studies this is based on (see docs/SPECIFICATION-v3.md), but people vary a lot, so
 * the map is a guide and what you say you feel always wins.
 */
export const hoursFor = (load: number): number => (load < 1 ? 0 : Math.min(96, 24 + 6.5 * load));

export function recovery(sessions: Session[], cardio: Cardio[], sore: Sore[], now: number): Record<Muscle, Recovery> {
  const from = now - 8 * 24 * HOUR;
  const hits: { at: number; load: Partial<Record<Muscle, number>>; sets: Partial<Record<Muscle, number>> }[] = [];
  for (const s of sessions) {
    if (s.start < from || s.start > now) continue;
    const load: Partial<Record<Muscle, number>> = {}, sets: Partial<Record<Muscle, number>> = {};
    for (const l of s.slots) {
      const e = exercise(l.exercise);
      for (const x of working(l)) {
        const w = (x.rir === 0 ? 1.25 : (x.rir ?? 1) >= 3 ? 0.7 : 1) * (e.kind === 'band' || e.kind === 'bodyweight' ? 0.8 : e.kind === 'time' ? 0.5 : 1);
        e.primary.forEach((m) => { load[m] = (load[m] ?? 0) + w; sets[m] = (sets[m] ?? 0) + 1; });
        e.secondary.forEach((m) => { load[m] = (load[m] ?? 0) + w * 0.4; });
      }
    }
    hits.push({ at: s.status === 'done' ? s.end ?? s.start : now, load, sets });
  }
  for (const c of cardio) {
    if (c.start < from || c.start > now) continue;
    const t = CARDIO_KINDS.find((k) => k.id === c.what)?.tires ?? {};
    const by = (c.mins / 30) * (c.effort === 3 ? 2.5 : c.effort === 1 ? 0.6 : 1.4);
    hits.push({ at: c.start + c.mins * 60_000, load: Object.fromEntries(Object.entries(t).map(([m, w]) => [m, w! * by])), sets: {} });
  }
  hits.sort((a, b) => a.at - b.at);
  const out = {} as Record<Muscle, Recovery>;
  for (const { id: m } of MUSCLES) {
    let start = 0, ready = 0, last: number | null = null, sets = 0;
    for (const h of hits) {
      const hours = hoursFor(h.load[m] ?? 0);
      if (!hours) continue;
      // Training again before it's ready adds half of what was left.
      const left = Math.max(0, ready - h.at) / HOUR;
      start = h.at; ready = h.at + Math.min(96, hours + left / 2) * HOUR; last = h.at; sets = h.sets[m] ?? 0;
    }
    let pct = !last || now >= ready ? 1 : Math.max(0, (now - start) / (ready - start));
    let readyAt: number | null = pct < 1 ? ready : null, said: Recovery['said'];
    const f = sore.filter((x) => x.muscle === m && x.at <= now).sort((a, b) => b.at - a.at)[0];
    if (f && f.at >= (last ?? 0)) {
      if (f.feel === 'fine') { pct = 1; readyAt = null; said = 'fine'; }
      else if (now < f.at + 36 * HOUR) { pct = Math.min(pct, 0.3); readyAt = Math.max(ready, f.at + 36 * HOUR); said = 'sore'; }
    }
    out[m] = { muscle: m, pct, state: pct >= 1 ? 'ready' : pct >= 0.6 ? 'nearly' : 'tired', readyAt, last, sets, said };
  }
  return out;
}
