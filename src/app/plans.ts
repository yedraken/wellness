import { plan, isOwnPlan, type Plan, type PlanDay } from '../core/plans';
import type { SlotLog } from '../core/types';
import { put, setProfile, state, uid } from './store';

export const savePlan = (p: Plan) => put(p.id, 'plan', p);
/** Built-in plans stay as they are: changing one makes your own copy and switches you to it. */
export function ownPlan(id: string): Plan {
  if (isOwnPlan(id)) return plan(id);
  const from = plan(id), copy: Plan = { ...structuredClone(from), id: uid(), name: `My ${from.name.toLowerCase()}`, best: 'Yours', about: `Started from ${from.name}.` };
  savePlan(copy);
  if (state().profile.plan === from.id) setProfile({ plan: copy.id });
  return copy;
}
export function blankPlan(): Plan {
  const p: Plan = { id: uid(), name: 'My plan', days: state().profile.trainDays, best: 'Yours', about: 'Made from scratch.', list: [{ id: uid(), name: 'Day 1', slots: [] }] };
  savePlan(p);
  setProfile({ plan: p.id });
  return p;
}
/** Keeps a workout you liked as a day in one of your plans. Returns the plan's name. */
export function keepAsDay(name: string, slots: SlotLog[]): string {
  const day: PlanDay = { id: uid(), name, slots: slots.map((l) => ({ ex: l.exercise, sets: Math.max(1, l.sets.length), lo: l.lo, hi: l.hi, rest: l.rest })) };
  const mine = state().list('plan'), cur = mine.find((p) => p.id === state().profile.plan) ?? mine[0];
  if (cur) { const { updatedAt: _u, ...p } = cur; savePlan({ ...p, list: [...p.list, day] }); return p.name; }
  savePlan({ id: uid(), name: 'My plan', days: state().profile.trainDays, best: 'Yours', about: 'Made from workouts you liked.', list: [day] });
  return 'My plan';
}
