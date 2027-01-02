import { expect, it } from 'vitest';
import { ALL_EQUIPMENT, DEFAULT_GYM } from '../src/core/equipment';
import { exercise, EXERCISES } from '../src/core/exercises';
import { matchesKit, searchRank, usesKit } from '../src/core/search';
import { canDo } from '../src/core/swap';
import { profile } from './fixtures';

it('finds one dual station and ranks the requested action before the opposite action', () => {
  const station = ALL_EQUIPMENT.find((x) => x.id === 'pecdeck')!;
  for (const [q, first] of [['pec fly','pecdeck'],['chest fly','pecdeck'],['rear-delt machine','revpec'],['reverse butterfly','revpec'],['reverse flyes','revpec']]) {
    expect(matchesKit(q, station), q).toBe(true);
    const rank = (id: string) => searchRank(exercise(id), q, DEFAULT_GYM);
    expect(rank(first), q).toBeGreaterThan(rank(first === 'pecdeck' ? 'revpec' : 'pecdeck'));
  }
  expect(matchesKit('Pectoral Fly / Rear Deltoid', station)).toBe(true);
  for (const id of ['pecdeck', 'revpec']) {
    expect(searchRank(exercise(id), 'pec fly rear delt', DEFAULT_GYM)).toBeGreaterThan(0);
    expect(canDo(exercise(id), 'gym', profile({ gym: { ...DEFAULT_GYM, missing: ['pecdeck'] } }))).toBe(false);
  }
});
it('uses actual equipment when filtering and finds every exact name', () => {
  expect(usesKit(exercise('cablefly'), 'machine')).toBe(false);
  expect(usesKit(exercise('cablefly'), 'cable')).toBe(true);
  expect(usesKit(exercise('smithbench'), 'smith')).toBe(true);
  expect(usesKit(exercise('assistdip'), 'machine')).toBe(true);
  for (const e of EXERCISES) expect(searchRank(e, e.name, DEFAULT_GYM)).toBe(5);
});
