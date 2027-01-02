import { buildWorkout } from '../src/core/build';
import { expect, it } from 'vitest';
import { ALL_EQUIPMENT, DEFAULT_GYM, readGym } from '../src/core/equipment';
import { EXERCISES, exercise } from '../src/core/exercises';
import { frame, jointAt, moveFor } from '../src/core/moves';
import { alternatives, canDo, remix, withoutStation } from '../src/core/swap';
import { profile, T } from './fixtures';

it('protects old limited gyms and remembers explicit additions', () => {
  const old = readGym({ missing: ['pecdeck'] });
  expect(old.missing).toEqual(expect.arrayContaining(['horizontalpress', 'standingcurl', 'lowrow', 'converging', 'kneelingcurl']));
  const edited = { ...old, missing: old.missing.filter((x) => x !== 'lowrow') };
  expect(readGym(edited)).toEqual(edited);
  expect(readGym({ missing: [] }).missing).toEqual([]);
});
it('distinguishes seat and bench curls, and filters both functions of the dual machine', () => {
  const only = (id: string) => profile({ gym: { ...DEFAULT_GYM, missing: ALL_EQUIPMENT.map((k) => k.id).filter((k) => k !== id) } });
  const list = (id: string) => EXERCISES.filter((e) => e.kind === 'machine' && canDo(e, 'gym', only(id))).map((e) => e.id);
  expect(list('pecdeck')).toEqual(['pecdeck', 'revpec']);
  expect(list('legcurl')).toEqual(['legcurlm', 'seatedcurlone']);
  expect(list('lyingcurl')).toEqual(['lyingcurlm', 'legcurl1']);
});
it('requires two pulleys for bilateral cable flies and offers one-arm alternatives on a single stack', () => {
  const station = (id: string) => profile({ gym: { ...DEFAULT_GYM, missing: ALL_EQUIPMENT.map((k) => k.id).filter((k) => k !== id) } });
  const one = station('cable'), two = station('crossover');
  for (const id of ['cablefly', 'lowfly', 'highfly', 'cablerear', 'cablepress']) {
    expect(canDo(exercise(id), 'gym', one)).toBe(false);
    expect(canDo(exercise(id), 'gym', two)).toBe(true);
  }
  for (const id of ['cableflyone', 'rearone', 'cablepressone', 'pushdown']) {
    expect(canDo(exercise(id), 'gym', one)).toBe(true);
    expect(canDo(exercise(id), 'gym', two)).toBe(true);
    expect(canDo(exercise(id), 'gym', withoutStation(exercise('pushdown'), two))).toBe(false);
  }
  expect(alternatives('pecdeck', 'gym', one, T)[0].id).toBe('cableflyone');
});
it('prioritises other reverse flies and omits busy kit temporarily', () => {
  const p = profile(), first = alternatives('revpec', 'gym', p, T)[0];
  expect(first.id).toBe('cablerear');
  for (const id of ['legpress','lowrowm','cablefly','pecdeck']) {
    const o = exercise(id), spare = withoutStation(o, p);
    const choices = alternatives(id, 'gym', spare, T);
    expect(choices.length).toBeGreaterThan(0);
    expect(choices.some((e) => e.needs.every((n) => n.some((k) => o.needs.flat().includes(k))))).toBe(false);
  }
  expect(p.gym.missing).toEqual([]);
});
it('cycles through comparable presses beyond the old eight-option limit', () => {
  const slot = { from: 'bench', ex: 'bench', sets: 3, lo: 8, hi: 12, rest: 90 };
  const seen = ['bench'];
  for (let i = 0; i < 9; i++) {
    const next = remix([slot], 'gym', profile(), T, seen)[0];
    expect(exercise(next.ex).pattern).toBe('hpush');
    expect(next.sets).toBe(3);
    seen.push(next.ex);
  }
  expect(new Set(seen).size).toBe(10);
});
it('separates upward and downward arm paths and rests the unused leg', () => {
  for (const [id, direction] of [['lowfly',-1],['highfly',1],['inclinepressm',-1],['declinepressm',1]] as const) {
    const m = moveFor(exercise(id));
    expect(Math.sign(jointAt(m, 1, 'hand')[1] - jointAt(m, 0, 'hand')[1])).toBe(direction);
  }
  for (const [one, two] of [['legpress1','legpress'],['legext1','legext'],['seatedcurlone','legcurlm']])
    expect(frame(exercise(one), 0.5)).not.toEqual(frame(exercise(two), 0.5));
});

it('prefers another movement over repeating a favourite machine with one arm', () => {
  const keep = ['converging', 'convergingone', 'pecdeck'];
  const prefs = Object.fromEntries(EXERCISES.map(({ id }) => [id, { hide: !keep.includes(id), fav: id.startsWith('converging') }]));
  for (let turn = 0; turn < 12; turn++) {
    const slots = buildWorkout(['chest'], 10, 'gym', profile({ prefs }), [], T, turn);
    expect(slots.slice(0, 2).map((s) => s.ex)).toContain('pecdeck');
  }
});
