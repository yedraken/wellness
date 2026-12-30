import type { MealTime } from '../core/calories';
import { put, remove, restore, state, uid } from './store';

export interface NewFood { name: string; kcal: number; protein?: number; when?: MealTime }
const REST = 'Rest of the day’s total';
/**
 * Adds a food to a day. If the day already has a total typed in, that total becomes the first line of the list rather than
 * being replaced by it, so the day's figure only ever goes up by what you've just eaten. Returns a way to undo it.
 */
export function addFood(day: string, m: NewFood): () => void {
  const st = state(), total = st.get('fuel', `fuel:${day}`), had = st.list('meal').filter((x) => x.day === day);
  const made: string[] = [], add = (x: NewFood) => { const id = uid(); put(id, 'meal', { day, name: x.name, kcal: x.kcal, ...(x.protein === undefined ? {} : { protein: x.protein }), ...(x.when ? { when: x.when } : {}) }); made.push(id); };
  if (total) {
    const kcal = (total.kcal ?? 0) - had.reduce((a, x) => a + x.kcal, 0), protein = (total.protein ?? 0) - had.reduce((a, x) => a + (x.protein ?? 0), 0);
    if (kcal > 0 || protein > 0) add({ name: REST, kcal: Math.max(0, kcal), ...(protein > 0 ? { protein } : {}) });
    remove(`fuel:${day}`);
  }
  add(m);
  return () => { made.forEach(remove); if (total) restore(`fuel:${day}`); };
}
/** Goes back to adding the foods up, on a day where a total was typed in over them. */
export function dropTotal(day: string): () => void { remove(`fuel:${day}`); return () => restore(`fuel:${day}`); }
