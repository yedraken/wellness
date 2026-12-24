import { addDays, at, dayKey, fromKey, weekStart } from './dates';
import { DEFAULT_BANDS, DEFAULT_GYM } from './equipment';
import { exercise } from './exercises';
import { nextLoad } from './loads';
import { item } from './plates';
import { plan } from './plans';
import { buildDay } from './swap';
import type { Profile, Rec, SetLog } from './types';

/** Eight weeks of made-up training so you can look round before adding your own. */
export function sampleRecords(now: number): Rec[] {
  const today = dayKey(now);
  const out: Rec[] = [];
  const add = (id: string, kind: Rec['kind'], day: string, data: unknown) => out.push({ id, kind, updatedAt: at(day, '20:00').getTime(), data } as Rec);
  const p: Profile = { name: '', plan: 'full3', trainDays: [1, 3, 5], bands: DEFAULT_BANDS, hasAnchor: true, gym: DEFAULT_GYM, gymId: 'main', gymName: 'My gym', gyms: [], prefs: { dbcurl: { fav: true } }, plates: ['donut', 'vinyl', 'galaxy', 'orange', 'lava'], bar: 'barcopper', tight: ['hipflexors', 'hamstrings', 'calves'], goal: 'hold', swaps: {}, avoid: {}, fuelMode: 'total', kcalTarget: 2500, proteinTarget: 150, waterTarget: 2000, setupDone: true };
  add('profile', 'profile', today, p);
  const start: Record<string, number> = { squat: 60, bench: 45, cablerow: 40, legcurlm: 25, dblateral: 6, rdl: 60, dbohp: 14, pulldown: 40, legpress: 90, dbcurl: 8, pushdown: 15, bss: 10, incdb: 16, dbrow: 18, hipthrust: 60, facepull: 15, calfm: 40 };
  const load: Record<string, { kg: number; r: number }> = {};
  const days = plan('full3').list;
  let n = 0;
  const first = addDays(weekStart(today), -49);
  for (let d = first; d < today; d = addDays(d, 1)) {
    const dow = fromKey(d).getDay();
    if (p.trainDays.includes(dow) && !(n === 10)) {
      const pd = days[n % 3], place = n % 7 === 5 ? 'lazy' as const : 'gym' as const;
      const slots = buildDay(pd, place, 2, p, d).map((s) => {
        const e = exercise(s.ex);
        const sets: SetLog[] = Array.from({ length: s.sets }, (_, i) => {
          if (e.kind === 'time') return { done: true, secs: Math.min(60, 25 + n), rir: 2 };
          if (e.kind === 'band') return { done: true, band: { bands: ['b2'] }, reps: 12 + ((n + i) % 5), rir: 2 };
          if (e.kind === 'bodyweight') return { done: true, reps: 8 + ((n + i) % 5), rir: 2 };
          const l = (load[e.id] ??= { kg: start[e.id] ?? 20, r: s.lo });
          return { done: true, kg: l.kg, reps: l.r, rir: i === s.sets - 1 ? 1 : 2 };
        });
        const l = load[e.id];
        if (l && place === 'gym' && !((e.id === 'bench' || e.id === 'pulldown') && n > 8)) { // two that have got stuck, so there's something to look at
          l.r += 2; if (l.r > s.hi) { l.kg = nextLoad(l.kg, e, p.gym); l.r = s.lo; } }
        return { slot: s.from, exercise: s.ex, lo: s.lo, hi: s.hi, rest: s.rest, sets };
      });
      const t = at(d, '17:40').getTime();
      add(`sample-s${n}`, 'session', d, { day: d, start: t, end: t + (place === 'lazy' ? 16 : 54) * 60_000, status: 'done', plan: 'full3', planDay: pd.id, place, energy: 2, slots, moodBefore: 2 + (n % 2), moodAfter: 4, lastTouch: t });
    }
    if (p.trainDays.includes(dow)) n++;
    const i = Math.round((fromKey(d).getTime() - fromKey(first).getTime()) / 86_400_000);
    if (dow === 0 && i > 10) add(`sample-c${i}`, 'cardio', d, { day: d, start: at(d, '10:15').getTime(), what: 'run', mins: 26 + (i % 5), km: Math.round((4.2 + i * 0.02) * 10) / 10, effort: 2 });
    if (i % 3 === 0) add(`body:${d}`, 'body', d, { day: d, kg: Math.round((81.6 - i * 0.035 + Math.sin(i * 1.7) * 0.5) * 10) / 10 });
    if (i % 6) add(`fuel:${d}`, 'fuel', d, { day: d, kcal: 2380 + ((i * 137) % 330), protein: 128 + ((i * 29) % 38) });
    if (i % 2) add(`sample-m${i}`, 'mind', d, { day: d, what: i % 4 === 1 ? 'cooldown' : 'even', secs: 180, before: 3, after: 4 });
  }
  // A quick extra yesterday, so the recovery map has something resting on it.
  const y = addDays(today, -1);
  if (!p.trainDays.includes(fromKey(y).getDay())) {
    const t = at(y, '18:10').getTime(), log = (ex: string, kg: number, reps: number, n: number) => ({ slot: ex, exercise: ex, lo: 8, hi: 12, rest: 90, sets: Array.from({ length: n }, (_, i): SetLog => ({ done: true, kg, reps, rir: i === n - 1 ? 0 : 2 })) });
    add('sample-extra', 'session', y, { day: y, start: t, end: t + 38 * 60_000, status: 'done', plan: '', planDay: '', name: 'Push', place: 'gym', energy: 2, slots: [log('chestpress', 45, 10, 4), log('dbohp', 14, 9, 3), log('pushdown', 20, 12, 3)], moodBefore: 3, moodAfter: 4, lastTouch: t });
  }
  [['Flashcards', 1500, 0, true], ['Read chapter 3', 1500, 0, false], ['Practice questions', 3000, 1, true], ['Plan the week', 300, 2, true], ['Tidy up my notes', 1500, 2, true], ['Tidy up my notes', 1500, 3, false], ['Past paper', 3000, 5, true]].forEach(([task, secs, ago, finished], i) => { const d = addDays(today, -(ago as number)); add(`sample-study${i}`, 'study', d, { day: d, start: at(d, `${10 + i}:00`).getTime(), secs, task, finished, mins: (secs as number) / 60, ...(i % 2 ? {} : { deep: true, strays: i ? 0 : 1 }) }); });
  // Eleven weeks of studying before that, building up, with the odd block cut short in the evening.
  for (let i = 0; i < 60; i++) { const d = addDays(today, -7 - Math.floor((60 - i) * 1.15)), late = i % 3 === 0, early = late && i % 2 === 0, mins = i < 25 ? 15 : 25; add(`sample-studied${i}`, 'study', d, { day: d, start: at(d, late ? '19:30' : `${9 + (i % 3)}:15`).getTime() + i, secs: early ? 480 : mins * 60, mins, ...(early ? { early: true } : {}), ...(i % 2 ? { deep: true, strays: i % 5 === 1 ? 1 : 0 } : {}) }); }
  // Some stretching, and two of the checks slowly improving.
  [[1, 'Your tight spots', 'hipflexor:45 hamstrap:45 calfwall:45 seatfold:45'], [3, 'Whole-body flexibility', 'calfwall:45 hamstand:45 hipflexor:60 downdog:40 seatfold:60 butterfly:60'], [4, 'Before bed', 'child:60 figurefour:45 twist:45'], [6, 'Your tight spots', 'hipflexor:45 couch:45 hamstrap:45 soleus:45']].forEach(([ago, name, list], i) => {
    const d = addDays(today, -(ago as number)), items = (list as string).split(' ').map((x) => ({ id: x.split(':')[0], secs: Number(x.split(':')[1]) }));
    add(`sample-st${i}`, 'stretch', d, { day: d, start: at(d, '21:05').getTime(), secs: items.reduce((t, x) => t + x.secs * 1.7, 0), name, items, feel: i % 2 ? 2 : 3 });
  });
  [[42, 14], [28, 11.5], [14, 9], [2, 7]].forEach(([ago, cm]) => add(`sample-fx${ago}`, 'flex', addDays(today, -ago), { day: addDays(today, -ago), test: 'toes', cm }));
  [[42, 6], [2, 8]].forEach(([ago, cm]) => add(`sample-fw${ago}`, 'flex', addDays(today, -ago), { day: addDays(today, -ago), test: 'wall', cm }));
  add('sample-th1', 'thought', today, { day: today, text: 'Text Sam back about Saturday' });
  // Nine days in a row, a few finds on the bar, and a bag or two still to open.
  for (let i = 0; i < 9; i++) { const d = addDays(today, -i); if (i) add(`visit:${d}`, 'visit', d, { day: d, at: at(d, '08:10').getTime() }); }
  ['donut', 'mint', 'vinyl', 'lava', 'stripes', 'orange', 'wood', 'lilac', 'galaxy', 'flower', 'barcopper', 'iron'].forEach((id, i) => { const it = item(id)!, d = addDays(today, -1 - Math.floor(i / 2)); add(i ? `bag:${d}:${i % 2 ? 'midday' : 'evening'}` : 'bag:welcome', 'bag', d, { day: d, at: at(d, i % 2 ? '12:20' : '18:40').getTime(), item: id, chalk: 5, tier: it.tier }); });
  for (let i = 1; i < 9; i++) for (const x of ['workout', 'study', 'stretch', 'sweep']) { const d = addDays(today, -i); add(`bag:${d}:${x}`, 'bag', d, { day: d, at: at(d, '20:00').getTime(), chalk: 15, tier: 'common' }); }
  add('sample-w1', 'water', today, { day: today, ml: 500 });
  add('sample-w2', 'water', today, { day: today, ml: 250 });
  return out;
}
