import type { MealTime } from '../core/calories';
import { dayFood } from '../core/needs';
import type { Fuel } from '../core/types';
import { put, remove, restore, state, uid } from './store';

export interface NewFood { name: string; kcal: number; protein?: number; when?: MealTime }
const REST = 'Rest of the day’s total';

function dayLog(day: string) {
  const st = state(), key = `fuel:${day}`, foods = st.list('meal').filter((x) => x.day === day);
  const entry = st.list('fuel').find((f) => f.id === key);
  // Use the same conflict resolution as the diary, charts and export.
  const active = entry && dayFood([entry], foods).get(day)?.from === 'total';
  return { key, foods, total: active ? st.get('fuel', key) : undefined };
}

function changeTotal(total: Fuel, food: NewFood, sign: 1 | -1): Fuel {
  return {
    ...total, kcal: Math.max(0, (total.kcal ?? 0) + sign * food.kcal),
    protein: total.protein === undefined && food.protein === undefined
      ? undefined : Math.max(0, (total.protein ?? 0) + sign * (food.protein ?? 0)),
  };
}

/** Keep a downward correction as a total. A negative meal would distort the diary and its charts. */
export function addFood(day: string, m: NewFood): () => void {
  const { key, total, foods } = dayLog(day);
  const made: string[] = [], add = (x: NewFood) => { const id = uid(); put(id, 'meal', { day, name: x.name, kcal: x.kcal, ...(x.protein === undefined ? {} : { protein: x.protein }), ...(x.when ? { when: x.when } : {}) }); made.push(id); };
  if (total) {
    const summed = dayFood([], foods).get(day);
    const kcal = (total.kcal ?? summed?.kcal ?? 0) - (summed?.kcal ?? 0);
    const protein = (total.protein ?? summed?.protein ?? 0) - (summed?.protein ?? 0);
    if (kcal < 0 || protein < 0) {
      add(m);
      // Save last so older clients also display the corrected total.
      put(key, 'fuel', changeTotal({ ...total, kcal: total.kcal ?? summed?.kcal, protein: total.protein ?? summed?.protein }, m, 1));
      return () => { made.forEach(remove); put(key, 'fuel', total); };
    }
    if (kcal > 0 || protein > 0) add({ name: REST, kcal, ...(protein > 0 ? { protein } : {}) });
    remove(key);
  }
  add(m);
  return () => { made.forEach(remove); if (total) restore(key); };
}

export function removeFood(day: string, id: string): () => void {
  const { key, total, foods } = dayLog(day), food = foods.find((x) => x.id === id);
  if (!food) return () => {};
  remove(id);
  if (total) put(key, 'fuel', changeTotal(total, food, -1));
  return () => { restore(id); if (total) put(key, 'fuel', total); };
}

/** Goes back to adding the foods up, on a day where a total was typed in over them. */
export function dropTotal(day: string): () => void { remove(`fuel:${day}`); return () => restore(`fuel:${day}`); }
