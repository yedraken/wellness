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
  const p: Profile = { name: '', plan: 'full3', trainDays: [1, 3, 5], bands: DEFAULT_BANDS, hasAnchor: true, gym: DEFAULT_GYM, gymId: 'main', gymName: 'My gym', gyms: [], prefs: { dbcurl: { fav: true } }, plates: ['donut', 'vinyl', 'galaxy', 'orange', 'lava'], bar: 'barcopper', tight: ['hipflexors', 'hamstrings', 'calves'], goal: 'hold', swaps: {}, avoid: {}, fuelMode: 'meals', kcalTarget: 2500, proteinTarget: 150, waterTarget: 2000, setupDone: true, main: 'train', sleep: { bed: '22:45', wake: '07:00' }, timetable: { on: true, days: [1, 2, 3, 4, 5], time: '16:00', mins: 50, block: 25 } };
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
    if (i % 6 && d < addDays(today, -10)) add(`fuel:${d}`, 'fuel', d, { day: d, kcal: 2380 + ((i * 137) % 330), protein: 128 + ((i * 29) % 38) });
    if (i % 2) add(`sample-m${i}`, 'mind', d, { day: d, what: i % 4 === 1 ? 'cooldown' : 'even', secs: 180, before: 3, after: 4 });
  }
  // Most of a year of food and weight before that, slowly coming down, with bigger weekends.
  for (let i = 1; i <= 290; i++) { const d = addDays(first, -i), late = [0, 6].includes(fromKey(d).getDay()); if (i % 9) add(`fuel:${d}`, 'fuel', d, { day: d, kcal: 2400 + i + ((i * 137) % 300) + (late ? 260 : 0), protein: 112 + ((i * 29) % 40) }); if (i % 4 === 0) add(`body:${d}`, 'body', d, { day: d, kg: Math.round((81.6 + i * 0.011 + Math.sin(i * 1.7) * 0.5) * 10) / 10 }); }
  // The last ten days food by food, so there's something to say about meals.
  const EAT: [string, number, number, 'breakfast' | 'lunch' | 'dinner' | 'snack'][][] = [[['Porridge and banana', 420, 15, 'breakfast'], ['Eggs on toast', 480, 28, 'breakfast']], [['Chicken wrap', 610, 42, 'lunch'], ['Lentil soup and bread', 520, 24, 'lunch'], ['Leftover chilli', 640, 41, 'lunch']], [['Pasta bolognese', 820, 44, 'dinner'], ['Salmon, rice and greens', 760, 46, 'dinner'], ['Chicken curry', 880, 48, 'dinner']], [['Protein shake', 240, 30, 'snack'], ['Peanut butter toast', 330, 12, 'snack'], ['Chocolate', 260, 3, 'snack']]];
  for (let i = 1; i <= 10; i++) { const d = addDays(today, -i); EAT.forEach((l, k) => { const [name, kcal, protein, when] = l[(i + k) % l.length]; add(`sample-e${i}-${k}`, 'meal', d, { day: d, name, kcal, protein, when }); }); add(`sample-e${i}-x`, 'meal', d, { day: d, name: 'Tea and a biscuit', kcal: 170, protein: 3, when: 'snack' }); }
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
  // Two subjects with an exam on the way, topics at different stages, and what was playing.
  add('sample-bio', 'subject', first, { name: 'Biology', colour: '#1E8A4C', weekly: 150 }); add('sample-his', 'subject', first, { name: 'History', colour: '#C8322B', weekly: 100 });
  add('sample-ex1', 'exam', first, { subject: 'sample-bio', name: 'Paper 1', day: addDays(today, 18) });
  [['Cell structure', 2, -1], ['Osmosis', 1, 0], ['Enzymes', 0, 1], ['Photosynthesis', 3, 9], ['Natural selection', -1, 0], ['The nervous system', -1, 0]].forEach(([name, stage, due], i) => add(`sample-t${i}`, 'topic', today, { subject: 'sample-bio', name, made: addDays(today, -20 + i), stage: Math.max(0, stage as number), times: Math.max(0, (stage as number) + 1), ...((stage as number) < 0 ? {} : { last: addDays(today, -4), due: addDays(today, due as number) }) }));
  const songs = ['Piano', 'Brown noise', 'Lo-fi', ''];
  out.filter((r) => r.kind === 'study').forEach((r, i) => { const d = r.data as { early?: boolean; subject?: string; sound?: string; mins?: number }; d.subject = i % 3 ? 'sample-bio' : 'sample-his'; d.sound = songs[d.early ? 1 + (i % 3) : i % 4]; });
  // Mood, sleep and a few lines written down.
  for (let i = 0; i < 24; i++) { const d = addDays(today, -i), late = i % 4 === 1; if (i % 6 !== 5) add(`sample-md${i}`, 'mood', d, { day: d, at: at(d, '08:30').getTime(), v: late ? 2 + (i % 2) : 3 + (i % 3 ? 1 : 0) }); add(`sleep:${d}`, 'sleep', d, { day: d, bed: late ? '00:35' : ['22:50', '23:05', '22:40'][i % 3], up: ['06:55', '07:10', '07:00'][i % 3], quality: late ? 2 : 4 }); }
  add('sample-j1', 'journal', addDays(today, -1), { day: addDays(today, -1), at: at(addDays(today, -1), '21:40').getTime(), sort: 'evening', prompt: 'What went well today?', text: 'Got the osmosis practical finally straight in my head. Also: soup.' });
  add('sample-j2', 'journal', addDays(today, -3), { day: addDays(today, -3), at: at(addDays(today, -3), '22:10').getTime(), sort: 'dump', prompt: 'What’s still going round? Get all of it down.', text: 'Ring the dentist. Coursework draft. Find the other glove.' });
  add('sample-mix', 'mix', first, { name: 'Sunday revision', mix: { piano: 0.55, rain: 0.35, fire: 0.25 }, made: at(first, '12:00').getTime() });
  [['Hips and hamstrings', 3], ['Hips and hamstrings', 3], ['Desk break', 2], ['Desk break', 3], ['Hips and hamstrings', 3], ['Hips and hamstrings', 2], ['Hips and hamstrings', 3]].forEach(([name, feel], i) => { const d = addDays(today, -2 - i * 3); add(`sample-ls${i}`, 'stretch', d, { day: d, start: at(d, '21:00').getTime(), secs: 480, name, feel, items: [{ id: 'hipflexor', secs: 60 }, { id: 'seatfold', secs: 60 }, { id: 'pigeon', secs: 60 }] }); });
  add('sample-w1', 'water', today, { day: today, ml: 500 });
  add('sample-w2', 'water', today, { day: today, ml: 250 });
  return out;
}
