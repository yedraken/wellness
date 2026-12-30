import { describe, expect, it } from 'vitest';
import { exercise } from '../src/core/exercises';
import { PLANS } from '../src/core/plans';
import { buildDay, canDo, remix } from '../src/core/swap';
import { PLACES } from '../src/core/types';
import { profile, T } from './fixtures';

describe('a different version of the same workout', () => {
  it('keeps every main muscle, the sets and your kit, for every plan and place', () => {
    const p = profile();
    for (const plan of PLANS) for (const day of plan.list) for (const { id: place } of PLACES) {
      const was = buildDay(day, place, 2, p, T), now = remix(was, place, p, T, was.map((x) => x.ex)), at = `${plan.id} ${day.id} ${place}`;
      expect(now.map((x) => [x.from, x.sets]), at).toEqual(was.map((x) => [x.from, x.sets])); expect(new Set(now.map((x) => x.ex)).size, at).toBe(now.length);
      now.forEach((x, i) => { const a = exercise(was[i].ex), b = exercise(x.ex); expect(canDo(b, place, p), `${at} ${x.ex}`).toBe(true); if (x.ex !== was[i].ex) expect(a.primary, at).toContain(b.primary[0]); expect(x.lo <= x.hi).toBe(true); });
    }
  });
  it('changes everything at the gym, and five goes give five versions', () => {
    const p = profile(), was = buildDay(PLANS[0].list[0], 'gym', 2, p, T), all = [was.map((x) => x.ex)];
    for (let i = 0; i < 5; i++) all.push(remix(was, 'gym', p, T, all.flat()).map((x) => x.ex));
    expect(all[1].every((x, i) => x !== all[0][i])).toBe(true); expect(new Set(all.map((x) => x.join())).size).toBe(6);
    for (let i = 1; i < all.length; i++) expect(all[i].filter((x, k) => x === all[i - 1][k]).length).toBe(0);
  });
  it('stays away from what hurts, what you never want, and what’s already in there', () => {
    const p = profile({ prefs: { dbbench: { hide: true } }, avoid: { incdb: '2027-01-01' } }), one = [{ ex: 'bench', from: 'bench', sets: 3, lo: 5, hi: 8, rest: 150 }], got: string[] = ['bench'];
    for (let i = 0; i < 8; i++) got.push(remix(one, 'gym', p, T, got, ['chestpress'])[0].ex);
    for (const x of ['dbbench', 'incdb', 'chestpress']) expect(got).not.toContain(x);
  });
});
