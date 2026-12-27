import { describe, expect, it } from 'vitest';
import { ABOUT, beatAt, canPush, checkDue, GOALS, goalSession, goalWeek, hasGear, helped, loosen, loosenMins, order, PUSH, sessionsDone, stageOf, totalOf, tries, WAYS, type Gear, type Len } from '../src/core/loosen';
import { AREAS, findStretch, stretch, STRETCHES, TESTS, type Area, type StretchLog } from '../src/core/stretch';

const every = AREAS.map((a) => a.id), ALL: Gear[] = ['roller', 'ball', 'bar'], log = (day: string, area: Area, ids: string[], before?: number, after?: number, goal?: string): StretchLog => ({ day, start: Date.parse(day), secs: 300, name: '', items: ids.map((id) => ({ id, secs: 45 })), area, before, after, goal });
describe('loosening one muscle', () => {
  it('has all four parts for every muscle, each one aimed at it, with why and what to do about it', () => {
    for (const a of every) {
      const w = WAYS[a]; expect(Object.values(w).every((l) => l.length > 0), a).toBe(true); expect(new Set(Object.values(w).flat()).size, a).toBeGreaterThanOrEqual(5);
      for (const [part, l] of Object.entries(w)) for (const id of l) {
        const s = findStretch(id); expect(s, id).toBeTruthy();
        if (part === 'hold') { expect(['stretch', 'yoga', 'move'], id).toContain(s!.sort); expect(s!.areas, `${a} ${id}`).toContain(a); }
        if (part === 'ease') expect(['roll', 'move'], id).toContain(s!.sort);
      }
      expect(ABOUT[a].why && ABOUT[a].day, a).toBeTruthy();
    }
    for (const id of Object.keys(PUSH)) expect(findStretch(id), id).toBeTruthy();
    // Nothing new is left out of reach: everything is used by a muscle, a routine or a goal.
    const used = new Set([...every.flatMap((a) => Object.values(WAYS[a]).flat()), ...GOALS.flatMap((g) => g.days.flatMap((d) => d.list))]);
    expect(STRETCHES.filter((s) => s.sort === 'strong' || s.sort === 'roll').map((s) => s.id).filter((id) => !used.has(id))).toEqual([]);
  });
  it('fits quick, normal and long, with or without kit', () => {
    for (const a of every) for (const gear of [[], ALL, ['ball']] as Gear[][]) {
      const [q, n, l] = ([1, 2, 3] as Len[]).map((x) => loosen(a, x, gear)), at = `${a} ${gear}`;
      for (const x of [q, n, l]) { expect(new Set(x.map((y) => y.id)).size, at).toBe(x.length); expect(x.every((y) => hasGear(y.id, gear)), at).toBe(true); expect(x.some((y) => y.part === 'hold') && x.some((y) => y.part === 'strong' || y.part === 'move'), at).toBe(true); }
      expect(loosenMins(q), at).toBeLessThanOrEqual(6); expect(loosenMins(n), at).toBeGreaterThan(loosenMins(q)); expect(loosenMins(l), at).toBeGreaterThan(loosenMins(n)); expect(loosenMins(l), at).toBeLessThanOrEqual(17);
    }
    expect(loosen('hamstrings', 2, ALL).map((x) => x.part)).toEqual(['ease', 'move', 'hold', 'hold', 'strong']);
    expect(loosen('hamstrings', 2, ALL, [], [0, 0, 1, 0, 0])[2].id).not.toBe(loosen('hamstrings', 2, ALL)[2].id);
  });
  it('tries everything once, then leans on what helped, without repeating itself', () => {
    const logs = [log('2026-12-01', 'calves', ['calfwall'], 7, 3), log('2026-12-02', 'calves', ['soleus'], 7, 6)];
    expect(order(['calfwall', 'soleus', 'calfstep', 'downdog'], tries(logs, 'calves')).slice(0, 2)).toEqual(['calfstep', 'downdog']);
    const all = [...logs, log('2026-12-03', 'calves', ['calfstep'], 7, 7), log('2026-12-04', 'calves', ['downdog'], 7, 5)];
    expect(order(['calfwall', 'soleus', 'calfstep', 'downdog'], tries(all, 'calves'))).toEqual(['calfwall', 'soleus', 'calfstep', 'downdog']);
    expect(order(['calfwall', 'soleus'], tries([...logs, log('2026-12-05', 'calves', ['calfwall'], 7, 3)], 'calves'))[0]).toBe('soleus');
    expect(helped(logs, 'calves')).toEqual([]); expect(helped([...logs, log('2026-12-06', 'calves', ['calfwall'], 6, 4)], 'calves')).toMatchObject([{ id: 'calfwall', drop: 3 }]);
    expect(tries(logs, 'feet').size).toBe(0);
  });
  it('settles, pushes and sinks, and never ends on a push', () => {
    for (let secs = 40; secs <= 135; secs += 5) { let last = '', pushes = 0; for (let t = 0; t < secs; t += 0.2) { const b = beatAt(t, secs).beat; if (b === 'push' && last !== 'push') pushes++; last = b; } expect(last, `${secs}`).toBe('sink'); expect(pushes, `${secs}`).toBeGreaterThanOrEqual(1); }
    expect(canPush('hamstrap', 30)).toBe(false); expect(canPush('hamstrap', 60)).toBe(true); expect(canPush('catcow', 60)).toBe(false);
  });
});
describe('flexibility goals', () => {
  it('has real exercises, something to measure, and gets harder', () => {
    for (const g of GOALS) {
      expect(TESTS.some((t) => t.id === g.test), g.id).toBe(true); for (const d of g.days) for (const id of d.list) expect(findStretch(id), `${g.id} ${id}`).toBeTruthy();
      for (let n = 0; n <= totalOf(g); n++) { const [q, m, l] = ([1, 2, 3] as Len[]).map((x) => loosenMins(goalSession(g, n, x, []).items)); expect(q, `${g.id} ${n}`).toBeLessThan(m); expect(m).toBeLessThan(l); expect(q).toBeGreaterThanOrEqual(4); expect(l).toBeLessThanOrEqual(30); }
      const secs = (n: number) => goalSession(g, n, 2, []).items.reduce((t, x) => t + x.secs, 0), len = g.days.length; expect(secs(totalOf(g) - len)).toBeGreaterThan(secs(0));
      expect(stageOf(g, 0)).toBe(1); expect(stageOf(g, totalOf(g))).toBe(3); expect(goalSession(g, 0, 2, []).items.some((x) => x.pr)).toBe(false);
      expect(goalSession(g, totalOf(g) - 1, 2, []).items.some((x) => x.pr), g.id).toBe(true);
    }
  });
  it('reaches every muscle on the whole-body one, whatever length you pick', () => {
    const g = GOALS[0]; for (const len of [2, 3] as Len[]) { const got = new Set(g.days.flatMap((_, n) => goalSession(g, n, len, []).items.flatMap((x) => stretch(x.id).areas))); expect(every.filter((a) => !got.has(a)), `${len}`).toEqual([]); }
  });
  it('counts sessions once a day, from when you started, and says when to measure', () => {
    const s = { id: 'toes', start: '2026-12-20' }, l = [log('2026-12-19', 'neck', [], 1, 1, 'toes'), log('2026-12-21', 'neck', [], 1, 1, 'toes'), log('2026-12-21', 'neck', [], 1, 1, 'toes'), log('2026-12-22', 'neck', [], 1, 1, 'front'), log('2026-12-23', 'neck', [], 1, 1, 'toes')];
    expect(sessionsDone(s, l)).toBe(2); expect(goalWeek(s, l, '2026-12-21')).toBe(2); expect(goalWeek(s, l, '2026-12-28')).toBe(0);
    expect(checkDue('toes', [], '2026-12-27')).toBe(true); expect(checkDue('toes', [{ day: '2026-12-20', test: 'toes' }], '2026-12-27')).toBe(false); expect(checkDue('toes', [{ day: '2026-12-10', test: 'toes' }], '2026-12-27')).toBe(true);
  });
});
