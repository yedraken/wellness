import type { Exercise } from './types';

export interface PlanSlot { ex: string; sets: number; lo: number; hi: number; rest: number }
export interface PlanDay { id: string; name: string; slots: PlanSlot[] }
export interface Plan { id: string; name: string; days: number[]; about: string; best: string; list: PlanDay[] }

const s = (ex: string, sets: number, lo: number, hi: number, rest: number): PlanSlot => ({ ex, sets, lo, hi, rest });

export const PLANS: Plan[] = [
  {
    id: 'full3', name: 'Full body', days: [1, 3, 5], best: '3 days a week', about: 'Everything, three times a week. The easiest plan to keep going, and missing a day costs you little.',
    list: [
      { id: 'a', name: 'Full body A', slots: [s('squat', 3, 5, 8, 150), s('bench', 3, 6, 10, 120), s('cablerow', 3, 8, 12, 90), s('legcurlm', 2, 10, 15, 75), s('dblateral', 2, 12, 20, 60), s('plank', 2, 20, 60, 45)] },
      { id: 'b', name: 'Full body B', slots: [s('rdl', 3, 6, 10, 150), s('dbohp', 3, 8, 12, 120), s('pulldown', 3, 8, 12, 90), s('legpress', 2, 10, 15, 90), s('dbcurl', 2, 10, 15, 60), s('pushdown', 2, 10, 15, 60)] },
      { id: 'c', name: 'Full body C', slots: [s('bss', 3, 8, 12, 90), s('incdb', 3, 8, 12, 120), s('dbrow', 3, 8, 12, 90), s('hipthrust', 2, 8, 12, 90), s('facepull', 2, 12, 20, 60), s('calfm', 2, 10, 15, 60)] },
    ],
  },
  {
    id: 'ul4', name: 'Upper / lower', days: [1, 2, 4, 5], best: '4 days a week', about: 'Upper body twice, lower body twice. More work for each muscle without marathon sessions.',
    list: [
      { id: 'u1', name: 'Upper 1', slots: [s('bench', 3, 5, 8, 150), s('row', 3, 6, 10, 120), s('dbohp', 3, 8, 12, 90), s('pulldown', 3, 8, 12, 90), s('dbcurl', 2, 10, 15, 60), s('pushdown', 2, 10, 15, 60)] },
      { id: 'l1', name: 'Lower 1', slots: [s('squat', 3, 5, 8, 180), s('rdl', 3, 8, 12, 120), s('legextm', 2, 10, 15, 75), s('legcurlm', 2, 10, 15, 75), s('calfm', 3, 10, 15, 60), s('cablecrunch', 2, 10, 15, 60)] },
      { id: 'u2', name: 'Upper 2', slots: [s('incdb', 3, 8, 12, 120), s('pullup', 3, 5, 10, 120), s('cablefly', 2, 12, 15, 60), s('cablerow', 3, 10, 15, 90), s('dblateral', 3, 12, 20, 60), s('facepull', 2, 12, 20, 60)] },
      { id: 'l2', name: 'Lower 2', slots: [s('deadlift', 2, 4, 6, 180), s('legpress', 3, 10, 15, 120), s('bss', 2, 8, 12, 90), s('hipthrust', 3, 8, 12, 90), s('calfm', 3, 12, 20, 60), s('plank', 2, 30, 60, 45)] },
    ],
  },
  {
    id: 'ppl', name: 'Push / pull / legs', days: [1, 3, 5], best: '3 to 6 days a week', about: 'One movement type a day. Best if you can train more than three days; at three, each muscle only gets one day.',
    list: [
      { id: 'push', name: 'Push', slots: [s('bench', 3, 5, 8, 150), s('dbohp', 3, 8, 12, 120), s('incdb', 3, 8, 12, 90), s('dblateral', 3, 12, 20, 60), s('pushdown', 3, 10, 15, 60)] },
      { id: 'pull', name: 'Pull', slots: [s('pullup', 3, 5, 10, 120), s('row', 3, 6, 10, 120), s('cablerow', 2, 10, 15, 90), s('facepull', 3, 12, 20, 60), s('dbcurl', 3, 10, 15, 60)] },
      { id: 'legs', name: 'Legs', slots: [s('squat', 3, 5, 8, 180), s('rdl', 3, 8, 12, 120), s('legextm', 2, 10, 15, 75), s('legcurlm', 3, 10, 15, 75), s('calfm', 3, 10, 15, 60), s('plank', 2, 30, 60, 45)] },
    ],
  },
  {
    id: 'busy2', name: 'Busy weeks', days: [2, 6], best: '2 days a week', about: 'Two sessions of four big exercises, about 35 minutes each. Enough to hold what you have and keep building slowly.',
    list: [
      { id: 'a', name: 'Busy A', slots: [s('legpress', 3, 8, 12, 120), s('dbbench', 3, 8, 12, 90), s('cablerow', 3, 8, 12, 90), s('plank', 2, 20, 60, 45)] },
      { id: 'b', name: 'Busy B', slots: [s('dbrdl', 3, 8, 12, 120), s('dbohp', 3, 8, 12, 90), s('pulldown', 3, 8, 12, 90), s('dblunge', 2, 10, 15, 75)] },
    ],
  },
  {
    id: 'bands3', name: 'Bands anywhere', days: [1, 3, 5], best: '3 days a week', about: 'Built around your loops, for travel or training at home. If you make it to the gym, it swaps back to weights.',
    list: [
      { id: 'a', name: 'Bands A', slots: [s('bandsquat', 3, 12, 20, 75), s('bandpushup', 3, 8, 15, 75), s('bandrow', 3, 12, 20, 75), s('bandlateral', 2, 12, 20, 45), s('banddeadbug', 2, 8, 15, 45)] },
      { id: 'b', name: 'Bands B', slots: [s('bandrdl', 3, 12, 20, 75), s('bandohp', 3, 10, 15, 75), s('bandlatpull', 3, 12, 20, 60), s('bandcurl', 2, 12, 20, 45), s('bandtriceps', 2, 12, 20, 45)] },
      { id: 'c', name: 'Bands C', slots: [s('bandlunge', 3, 10, 15, 75), s('bandincpress', 3, 10, 15, 75), s('bandbentrow', 3, 12, 20, 75), s('bandpullapart', 3, 12, 20, 45), s('bandcalf', 2, 15, 20, 45)] },
    ],
  },
  {
    id: 'body3', name: 'No kit', days: [1, 3, 5], best: '3 days a week', about: 'Bodyweight only, anywhere with a floor. Each move has a harder version waiting, so it keeps up as you get stronger.',
    list: [
      { id: 'a', name: 'No kit A', slots: [s('pushup', 3, 8, 15, 90), s('bwsquat', 3, 12, 25, 75), s('doorrow', 3, 10, 20, 75), s('glutebridge', 3, 12, 25, 60), s('plank', 3, 20, 60, 45)] },
      { id: 'b', name: 'No kit B', slots: [s('pikepushup', 3, 5, 12, 90), s('bwrevlunge', 3, 8, 15, 75), s('pronepull', 3, 10, 15, 60), s('bwrdl', 3, 8, 15, 60), s('shouldertap', 3, 8, 15, 45)] },
      { id: 'c', name: 'No kit C', slots: [s('closepushup', 3, 6, 15, 90), s('bwsplit', 3, 8, 15, 75), s('towelrow', 3, 8, 15, 75), s('donkey', 2, 12, 20, 45), s('sideplank', 2, 20, 45, 45)] },
    ],
  },
];
let own: Plan[] = [];
let gone: Plan[] = [];
/** Plans people have made. Deleted ones are kept only so old workouts keep their names. */
export function setOwnPlans(live: Plan[], deleted: Plan[] = []): void { own = live; gone = deleted; }
export const allPlans = (): Plan[] => [...own, ...PLANS];
export const isOwnPlan = (id: string) => own.some((p) => p.id === id);
/** Always gives back a plan with at least one day, whatever has been deleted elsewhere. */
export const plan = (id: string): Plan => { const p = own.find((x) => x.id === id) ?? PLANS.find((x) => x.id === id); return p?.list.length ? p : PLANS[0]; };
export const planDayName = (planId: string, dayId: string): string => [...own, ...PLANS, ...gone].find((p) => p.id === planId)?.list.find((d) => d.id === dayId)?.name ?? 'Workout';
/** What to call a workout: its name on the day, or its plan day's name for older ones. */
export const sessionName = (x: { name?: string; plan: string; planDay: string }): string => x.name || (x.plan ? planDayName(x.plan, x.planDay) : 'Workout');

/** Sensible sets, reps and rest for an exercise you add yourself. */
export function defaultSlot(e: Exercise): PlanSlot {
  if (e.range) return s(e.id, 3, e.range[0], e.range[1], e.kind === 'time' ? 45 : e.range[1] <= 10 ? 90 : 60);
  if (e.kind === 'time') return s(e.id, 3, 20, 60, 45);
  if (e.kind === 'band' || e.kind === 'bodyweight') return s(e.id, 3, 10, 20, 60);
  const big = ['squat', 'hinge', 'hpush', 'vpush', 'hpull', 'vpull', 'ipush'].includes(e.pattern);
  return big ? (e.kind === 'barbell' ? s(e.id, 3, 6, 10, 120) : s(e.id, 3, 8, 12, 90)) : s(e.id, 3, 10, 15, 60);
}
/** Rough length, including rest and moving between things. */
export const estMinutes = (slots: { sets: number; rest: number }[]): number =>
  Math.round(slots.reduce((t, x) => t + x.sets * (45 + x.rest) - x.rest * 0.5 + 60, 0) / 60 / 5) * 5 || 5;
