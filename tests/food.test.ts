import { beforeEach, expect, it } from 'vitest';
import { addFood, dropTotal, removeFood } from '../src/app/food';
import { allRecords, eraseAll, put, state } from '../src/app/store';
import { merge, parseDoc, toDoc } from '../src/core/merge';
import type { Rec } from '../src/core/types';
import { dayFood } from '../src/core/needs';
import { T as day } from './fixtures';

const key = `fuel:${day}`;
const shown = () => dayFood(state().list('fuel'), state().list('meal')).get(day);
const snack = { name: 'Snack', kcal: 100, protein: 5 };
beforeEach(async () => {
  await eraseAll();
  put('meal1', 'meal', { name: 'Lunch', day, kcal: 1200, protein: 60 });
});

it('keeps a lower manual total through additions, removals, undo and switching back to foods', () => {
  put(key, 'fuel', { day, kcal: 1000, protein: 45 });
  const undo = addFood(day, snack);
  expect(shown()).toEqual({ from: 'total', kcal: 1100, protein: 50 });
  const id = state().list('meal').find((m) => m.name === snack.name)!.id;
  const replace = removeFood(day, id);
  expect(shown()).toMatchObject({ kcal: 1000, protein: 45 });
  replace();
  const back = dropTotal(day);
  expect(shown()).toEqual({ from: 'foods', kcal: 1300, protein: 65 });
  back();
  expect(shown()).toMatchObject({ kcal: 1100, protein: 50 });
  undo();
  expect(shown()).toMatchObject({ kcal: 1000, protein: 45 });
  expect(state().list('meal')).toHaveLength(1);
});

it('preserves a protein-only correction after a backup round trip and merging an older device', () => {
  put(key, 'fuel', { day, kcal: 1400, protein: 30 });
  const old = allRecords();
  addFood(day, snack);
  const records = merge(old, parseDoc(JSON.stringify(toDoc(allRecords()))).records);
  const totals = records.filter((r): r is Rec<'fuel'> => r.kind === 'fuel' && !r.deleted).map((r) => ({ ...r.data, updatedAt: r.updatedAt }));
  const meals = records.filter((r): r is Rec<'meal'> => r.kind === 'meal' && !r.deleted).map((r) => ({ ...r.data, updatedAt: r.updatedAt }));
  expect(dayFood(totals, meals).get(day)).toEqual({ from: 'total', kcal: 1500, protein: 35 });
  expect(meals).toHaveLength(2);
});

it('ignores a stale manual figure when a newer food already won', () => {
  put(key, 'fuel', { day, kcal: 2000 });
  put('meal2', 'meal', { day, name: 'Fruit', kcal: 70 });
  expect(shown()?.kcal).toBe(1270);
  addFood(day, snack);
  expect(shown()).toEqual({ from: 'foods', kcal: 1370, protein: 65 });
});

it('retains the positive remainder flow and restores the manual figure on undo', () => {
  put(key, 'fuel', { day, kcal: 1300, protein: 75 });
  const undo = addFood(day, snack);
  expect(shown()).toEqual({ from: 'foods', kcal: 1400, protein: 80 });
  undo();
  expect(shown()).toEqual({ from: 'total', kcal: 1300, protein: 75 });
});
