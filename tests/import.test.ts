import { beforeEach, expect, it, vi } from 'vitest';
import { incomingChanges, merge, parseDoc, toDoc } from '../src/core/merge';
import type { Rec } from '../src/core/types';

const { bulkPut } = vi.hoisted(() => ({ bulkPut: vi.fn() }));
vi.mock('dexie', () => ({ default: class {
  version() { this.records = { toArray: async () => [], bulkPut }; return { stores() {} }; }
  records = { toArray: async () => [], bulkPut };
  transaction(_mode: string, _table: unknown, fn: () => Promise<void>) { return fn(); }
} }));
import { allRecords, mergeIn, openStore, put } from '../src/app/store';
const water = (id: string, updatedAt = 1): Rec<'water'> => ({ id, updatedAt, kind: 'water', data: { day: '2026-01-01', ml: 250 } });
beforeEach(async () => { bulkPut.mockReset(); await openStore(); });

it('fails the whole file if even one record envelope is damaged', () => {
  for (const bad of [null, { ...water('a'), data: [] }, water(''), { ...water('a'), deleted: 'false' }])
    expect(() => parseDoc(JSON.stringify({ ...toDoc([]), records: [water('ok'), bad] }))).toThrow(/damaged/);
});
it('retains scrubbed deletions when a long-offline device comes back', () => {
  const doc = toDoc([{ ...water('a', 2), deleted: true }], 365 * 86400000);
  expect(merge(doc.records, [water('a')])).toEqual([{ ...water('a', 2), deleted: true, data: {} }]);
});
it('counts only actual changes, including deletions and duplicates', () => {
  const old = ['a','b','c'].map((id) => water(id, 2));
  const diff = incomingChanges(new Map(old.map((r) => [r.id, r])), [water('a'), water('b', 3), { ...water('c', 4), deleted: true }, water('d'), water('d')]);
  expect(diff).toMatchObject({ added: 1, updated: 1, removed: 1, markers: 0 });
});
it('does not publish a failed transaction and can retry it', async () => {
  bulkPut.mockRejectedValueOnce(new Error('full'));
  await expect(mergeIn([water('a')])).rejects.toThrow(/storage space/);
  expect(allRecords()).toEqual([]);
  expect(await mergeIn([water('a')])).toMatchObject({ added: 1 });
  expect(await mergeIn([water('a')])).toBeNull();
});
it('preserves an edit made while persistence is pending', async () => {
  let finish!: () => void;
  bulkPut.mockImplementationOnce(() => new Promise<void>((resolve) => { finish = resolve; }));
  const job = mergeIn([water('a', Date.now() + 5000)]);
  await Promise.resolve();
  put('a', 'water', { ...water('a').data, ml: 400 });
  finish(); await job;
  expect(allRecords()[0].data).toMatchObject({ ml: 400 });
});
