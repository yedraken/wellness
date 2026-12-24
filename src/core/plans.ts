import type { Exercise } from './types';

export interface PlanSlot { ex: string; sets: number; lo: number; hi: number; rest: number }
export interface PlanDay { id: string; name: string; slots: PlanSlot[] }
export interface Plan { id: string; name: string; days: number[]; /** How many days a week it works with. */ fits?: number[]; about: string; best: string; list: PlanDay[] }

const s = (ex: string, sets: number, lo: number, hi: number, rest: number): PlanSlot => ({ ex, sets, lo, hi, rest });

/** "squat 3x5-8@150" is an exercise, sets, reps and rest. One day to a line. */
const D = (id: string, name: string, l: string): PlanDay => ({ id, name, slots: l.split(', ').map((x) => { const m = /^(\w+) (\d+)x(\d+)-(\d+)@(\d+)$/.exec(x)!; return s(m[1], +m[2], +m[3], +m[4], +m[5]); }) });

const PUSH = 'bench 3x5-8@150, dbohp 3x8-12@120, incdb 3x8-12@90, dblateral 3x12-20@60, pushdown 3x10-15@60, cableoverhead 2x10-15@60';
const PULL = 'pullup 3x5-10@120, row 4x6-10@120, facepull 3x12-20@60, dbcurl 3x10-15@60, bbshrug 2x10-15@60, hammer 2x10-15@60';
const LEGS = 'squat 3x5-8@180, rdl 3x8-12@120, legextm 2x10-15@75, legcurlm 3x10-15@75, calfm 3x10-15@60, adductorm 2x12-15@60, cablecrunch 3x10-15@60';
const PUSH2 = 'ohp 3x6-10@150, dbbench 3x8-12@120, cablefly 3x12-15@60, cablelateral 3x12-20@60, skull 3x8-12@75, closebench 2x8-12@90';
const PULL2 = 'pulldown 3x8-12@90, csrow 3x8-12@90, straightarm 2x12-15@60, revpec 3x12-20@60, inccurl 3x10-15@60, farmer 2x30-45@75';
const LEGS2 = 'hipthrust 3x8-12@120, bss 3x8-12@90, legpress 2x10-15@120, lyingcurlm 3x10-15@75, seatedcalfm 3x12-20@60, chop 2x10-15@60, backextb 2x10-15@60';

/** Every plan, with every kind of kit, is held to a minimum of weekly work for all 17 muscles by tests/plans.test.ts. */
export const PLANS: Plan[] = [
  { id: 'full3', name: 'Full body', days: [1, 3, 5], fits: [3, 4], best: '3 days a week', about: 'Everything, every time. The easiest to keep going, and missing a day costs you little.', list: [
    D('a', 'Full body A', 'squat 3x5-8@150, bench 4x6-10@120, cablerow 4x8-12@90, legcurlm 3x10-15@75, dblateral 3x12-20@60, hammer 2x10-15@60, seatedcalfm 3x12-20@45, cablecrunch 3x10-15@60'),
    D('b', 'Full body B', 'rdl 4x6-10@150, dbohp 3x8-12@120, pulldown 3x8-12@90, legpress 3x10-15@90, closebench 4x8-12@75, calfm 3x10-15@60, bbshrug 2x10-15@60'),
    D('c', 'Full body C', 'bss 3x8-12@90, incdb 4x8-12@120, dbrow 3x8-12@90, hipthrust 2x8-12@90, facepull 3x12-20@60, dbcurl 3x10-15@60, adductorm 2x12-15@60, chop 2x10-15@60'),
  ] },
  { id: 'busy2', name: 'Busy weeks', days: [2, 5], fits: [2], best: '2 days a week', about: 'Two full-body sessions built on big exercises. Enough to keep building slowly when life’s full.', list: [
    D('a', 'Busy A', 'squat 3x6-10@120, bench 3x6-10@120, cablerow 5x8-12@90, legcurlm 2x10-15@60, dblateral 3x12-20@60, facepull 3x12-20@45, calfm 3x10-15@45, pallof 3x10-15@45'),
    D('b', 'Busy B', 'rdl 3x8-12@120, dbohp 3x8-12@90, pulldown 4x8-12@90, bss 3x10-15@75, incdb 3x8-12@90, hammer 2x10-15@45, adductorm 2x12-15@45, farmer 2x30-45@45'),
  ] },
  { id: 'ppl', name: 'Push / pull / legs', days: [1, 2, 3, 4, 5, 6], fits: [3, 4, 5, 6], best: '3 to 6 days a week', about: 'The classic. Pushing muscles, pulling muscles, then legs, with two different versions of each. At six days every muscle’s trained twice a week. At three, it’s once.', list: [
    D('push', 'Push A', PUSH), D('pull', 'Pull A', PULL), D('legs', 'Legs A', LEGS), D('push2', 'Push B', PUSH2), D('pull2', 'Pull B', PULL2), D('legs2', 'Legs B', LEGS2),
  ] },
  { id: 'ul4', name: 'Upper / lower', days: [1, 2, 4, 5], fits: [4], best: '4 days a week', about: 'Upper body twice, lower body twice. The best balance of work and rest for most people.', list: [
    D('u1', 'Upper A', 'bench 3x5-8@150, row 4x6-10@120, dbohp 3x8-12@90, pulldown 3x8-12@90, dbcurl 3x10-15@60, pushdown 3x10-15@60'),
    D('l1', 'Lower A', 'squat 3x5-8@180, rdl 3x8-12@120, legextm 2x10-15@75, legcurlm 2x10-15@75, calfm 3x10-15@60, adductorm 3x12-15@60, cablecrunch 3x10-15@60'),
    D('u2', 'Upper B', 'incdb 3x8-12@120, pullup 3x5-10@120, cablefly 3x12-15@60, cablerow 4x10-15@90, dblateral 3x12-20@60, facepull 3x12-20@60, hammer 2x10-15@60'),
    D('l2', 'Lower B', 'deadlift 2x4-6@180, legpress 3x10-15@120, hipthrust 3x8-12@90, lyingcurlm 2x10-15@75, seatedcalfm 3x12-20@60, bbshrug 2x10-15@60, chop 3x10-15@60'),
  ] },
  { id: 'pplul', name: 'Push / pull / legs / upper / lower', days: [1, 2, 3, 5, 6], fits: [5], best: '5 days a week', about: 'A push/pull/legs week with an upper and a lower day added, so everything’s hit twice in five days.', list: [
    D('push', 'Push', PUSH), D('pull', 'Pull', PULL), D('legs', 'Legs', LEGS),
    D('upper', 'Upper', 'dbbench 3x8-12@120, pulldown 3x8-12@90, cablelateral 3x12-20@60, csrow 3x8-12@90, revpec 2x12-20@60, inccurl 2x10-15@60, farmer 2x30-45@60'),
    D('lower', 'Lower', LEGS2),
  ] },
  { id: 'ulf3', name: 'Upper / lower / full body', days: [1, 3, 5], fits: [3], best: '3 days a week', about: 'One upper day, one lower day, then everything. More focus than full body, and still twice a week for each muscle.', list: [
    D('upper', 'Upper', 'bench 4x5-8@150, row 4x6-10@120, dbohp 3x8-12@90, pulldown 3x8-12@90, cablefly 2x12-15@60, dbcurl 3x10-15@60, pushdown 3x10-15@60'),
    D('lower', 'Lower', 'squat 4x5-8@180, rdl 4x8-12@120, legcurlm 3x10-15@75, calfm 5x10-15@60, adductorm 3x12-15@60, cablecrunch 3x10-15@60, chop 2x10-15@60'),
    D('full', 'Full body', 'legpress 3x8-12@120, incdb 3x8-12@120, cablerow 4x8-12@90, bss 3x8-12@90, dblateral 3x12-20@60, facepull 3x12-20@60, bbshrug 2x10-15@60'),
  ] },
  { id: 'pp4', name: 'Push / pull', days: [1, 2, 4, 5], fits: [4], best: '4 days a week', about: 'Quads go with pushing, hamstrings and glutes go with pulling. Whatever you trained yesterday gets to rest today.', list: [
    D('push', 'Push and quads A', 'squat 4x5-8@180, bench 3x5-8@150, dbohp 3x8-12@90, legextm 2x10-15@60, dblateral 3x12-20@60, pushdown 3x10-15@60, calfm 3x10-15@60'),
    D('pull', 'Pull and hamstrings A', 'rdl 4x6-10@150, pulldown 3x8-12@90, row 4x8-12@90, legcurlm 3x10-15@75, facepull 3x12-20@60, dbcurl 3x10-15@60, cablecrunch 3x10-15@60'),
    D('push2', 'Push and quads B', 'legpress 3x10-15@120, incdb 3x8-12@120, cablefly 3x12-15@60, cablelateral 3x12-20@60, cableoverhead 2x10-15@60, adductorm 3x12-15@60, seatedcalfm 3x12-20@60'),
    D('pull2', 'Pull and hamstrings B', 'hipthrust 3x8-12@120, pullup 3x5-10@120, csrow 4x8-12@90, lyingcurlm 2x10-15@75, bbshrug 2x10-15@60, hammer 2x10-15@60, chop 3x10-15@60'),
  ] },
  { id: 'arnold', name: 'Chest and back / arms / legs', days: [1, 2, 3, 4, 5, 6], fits: [6], best: '6 days a week', about: 'The old-school one: opposite muscles on the same day, twice a week. A lot of work, so only if you sleep and eat for it.', list: [
    D('cb', 'Chest and back A', 'bench 3x5-8@150, pullup 3x5-10@120, incdb 3x8-12@90, row 3x8-12@90, cablefly 2x12-15@60, straightarm 2x12-15@60'),
    D('sa', 'Shoulders and arms A', 'dbohp 3x8-12@120, dblateral 3x12-20@60, facepull 3x12-20@60, dbcurl 3x10-15@60, pushdown 3x10-15@60, bbshrug 2x10-15@60'),
    D('legs', 'Legs A', LEGS),
    D('cb2', 'Chest and back B', 'dbbench 3x8-12@120, pulldown 3x8-12@90, inclinepressm 3x10-15@90, cablerow 3x8-12@90, pecdeck 2x12-15@60, dbpullover 2x10-15@60'),
    D('sa2', 'Shoulders and arms B', 'ohp 3x6-10@120, cablelateral 3x12-20@60, revpec 3x12-20@60, hammer 3x10-15@60, skull 3x8-12@75, farmer 2x30-45@60'),
    D('legs2', 'Legs B', LEGS2),
  ] },
  { id: 'torso4', name: 'Torso / limbs', days: [1, 2, 4, 5], fits: [4], best: '4 days a week', about: 'Chest, back and shoulders one day, legs and arms the next. Arms get trained fresh instead of at the end of an upper day.', list: [
    D('t1', 'Torso A', 'bench 3x5-8@150, row 4x6-10@120, dbohp 3x8-12@90, pulldown 3x8-12@90, facepull 3x12-20@60, cablecrunch 3x10-15@60'),
    D('l1', 'Limbs A', 'squat 4x5-8@180, legcurlm 3x10-15@75, legextm 2x10-15@60, dbcurl 3x10-15@60, pushdown 3x10-15@60, calfm 3x10-15@60, adductorm 3x12-15@60'),
    D('t2', 'Torso B', 'incdb 3x8-12@120, pullup 3x5-10@120, cablefly 3x12-15@60, csrow 4x8-12@90, dblateral 4x12-20@60, bbshrug 2x10-15@60, chop 3x10-15@60'),
    D('l2', 'Limbs B', 'rdl 4x8-12@120, bss 3x8-12@90, hipthrust 2x8-12@90, hammer 3x10-15@60, cableoverhead 3x10-15@60, seatedcalfm 3x12-20@60'),
  ] },
  { id: 'body5', name: 'One muscle a day', days: [1, 2, 3, 4, 5], fits: [5], best: '5 days a week', about: 'Chest, back, legs, shoulders, arms. Each one gets a whole session, with a little of the rest mixed in so nothing waits a full week.', list: [
    D('chest', 'Chest', 'bench 4x5-8@150, incdb 3x8-12@120, cablefly 3x12-15@60, dip 2x8-12@90, dblateral 2x12-20@60, cablecrunch 3x10-15@60'),
    D('back', 'Back', 'pullup 4x5-10@120, row 3x6-10@120, cablerow 3x8-12@90, straightarm 2x12-15@60, bbshrug 3x10-15@60, legcurlm 2x10-15@60'),
    D('legs', 'Legs', 'squat 4x5-8@180, rdl 3x8-12@120, legpress 3x10-15@120, legextm 2x10-15@75, lyingcurlm 3x10-15@75, calfm 4x10-15@60, adductorm 3x12-15@60'),
    D('shoulders', 'Shoulders', 'dbohp 4x6-10@120, cablelateral 4x12-20@60, facepull 4x12-20@60, revpec 2x12-20@60, pecdeck 2x12-15@60, chop 3x10-15@60'),
    D('arms', 'Arms', 'closebench 3x6-10@120, dbcurl 3x8-12@60, cableoverhead 3x10-15@60, hammer 3x10-15@60, hipthrust 3x8-12@90, farmer 2x30-45@60, seatedcalfm 3x12-20@60'),
  ] },
  { id: 'glute4', name: 'Legs and glutes first', days: [1, 2, 4, 5], fits: [4], best: '4 days a week', about: 'Three leg days that lean on glutes and hamstrings, and enough upper body in between to stay balanced.', list: [
    D('g1', 'Glutes and hamstrings', 'hipthrust 4x6-10@120, rdl 4x8-12@120, legcurlm 3x10-15@75, abductorm 3x15-20@60, calfm 3x10-15@60, cablecrunch 3x10-15@60'),
    D('u1', 'Upper A', 'bench 4x6-10@120, cablerow 4x8-12@90, dbohp 3x8-12@90, pulldown 3x8-12@90, hammer 3x10-15@60, pushdown 3x10-15@60'),
    D('g2', 'Glutes and quads', 'squat 4x6-10@150, bss 3x8-12@90, legpress 2x10-15@90, adductorm 3x12-15@60, cablekick 2x12-15@60, seatedcalfm 3x12-20@60, chop 3x10-15@60'),
    D('u2', 'Upper B', 'incdb 3x8-12@120, pullup 3x5-10@120, cablefly 2x12-15@60, csrow 4x8-12@90, dblateral 3x12-20@60, facepull 3x12-20@60, dbcurl 3x10-15@60, bbshrug 2x10-15@60'),
  ] },
  { id: 'bands3', name: 'Bands anywhere', days: [1, 3, 5], fits: [3, 4], best: '3 days a week', about: 'Written for bands from the start, for home or travel. It’s the one to pick if bands are all you’ll use.', list: [
    D('a', 'Bands A', 'bandsquat 4x12-20@75, bandpushup 4x8-15@75, bandrow 4x12-20@75, bandlegcurl 3x12-20@60, bandlateral 3x12-20@45, bandcurl 3x12-20@45, bwcalf 3x10-20@45, banddeadbug 3x8-15@45'),
    D('b', 'Bands B', 'bandrdl 4x12-20@75, bandohp 3x10-15@75, bandpulldown 4x12-20@60, bandbridge 3x12-20@60, bandpushdown 3x12-20@45, packcalf 4x12-20@45, bandsidebend 3x12-20@45, bandwrist 2x15-25@30'),
    D('c', 'Bands C', 'bandlunge 4x10-15@75, bandincpress 5x10-15@75, bandbentrow 4x12-20@75, bandpullapart 4x12-20@45, bandcossack 3x8-15@60, bandshrug 3x12-20@45, bandtriceps 3x12-20@45'),
  ] },
  { id: 'body3', name: 'No kit', days: [1, 3, 5], fits: [3, 4], best: '3 days a week', about: 'Your body, a loaded rucksack and a table. Real rows, real loads to add to, and a harder version waiting for everything.', list: [
    D('a', 'No kit A', 'packsquat 3x10-20@90, pushup 4x8-20@90, tablerow 4x6-15@90, slidercurl 3x8-15@60, bottlelat 3x15-30@45, packcurl 3x10-20@45, bwcalf 3x10-20@45, lyingraise 3x10-20@45'),
    D('b', 'No kit B', 'packrdl 4x10-20@90, packpress 3x10-20@75, packrow 3x10-20@60, chairbss 3x8-15@75, packext 3x10-20@45, packcalf 4x10-20@45, packcarry 2x30-60@45'),
    D('c', 'No kit C', 'packthrust 3x10-20@75, feetuppushup 4x8-15@75, packpullover 4x10-20@60, bottlerear 4x15-25@45, cossack 3x8-15@60, packshrug 3x12-20@45, packhammer 2x10-20@45, sideplank 3x20-45@45'),
  ] },
];
/** Keeps your days when the plan suits that many, or uses the plan's own. */
export const daysFor = (p: Plan, now: number[]): number[] => (p.fits?.includes(now.length) ? now : p.days);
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
