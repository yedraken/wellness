import { addDays, dayKey } from '../core/dates';
import { exercise } from '../core/exercises';
import { areasWorked, buildRoutine, findStretch, neediest, ROUTINES, stretch, weekly, yours, type Area, type Item, type Routine, type StretchLog } from '../core/stretch';
import { put, setProfile, state, uid } from './store';

const clean = (r: Routine): Routine => ({ ...r, items: r.items.filter((x) => findStretch(x.id)) });
export const ownRoutines = (): Routine[] => state().list('routine').map(({ id, name, about, items }) => clean({ id, name, about, items, own: true })).sort((a, b) => a.name.localeCompare(b.name));
/** Stretching time per area over the last seven days. */
export const thisWeek = () => weekly(state().list('stretch'), addDays(dayKey(), -6));
const list = (a: Area[]) => yours(a.slice(0, 3));

/** Every way a routine can come about: one of ours, one of yours, one built just now, or a single stretch. */
export function routineFor(id: string, q: URLSearchParams): Routine | null {
  const mins = Math.min(45, Math.max(3, Number(q.get('mins')) || 10)), turn = Number(q.get('turn')) || 0, st = state();
  if (id === 'mine') {
    const a = neediest((q.get('areas')?.split(',').filter(Boolean) as Area[] | undefined) ?? st.profile.tight ?? [], thisWeek());
    return a.length ? { id, name: 'Your tight spots', about: `For ${list(a)}. Whatever’s had least time this week comes first.`, items: buildRoutine(a, mins, turn) } : null;
  }
  if (id === 'after') {
    const s = st.sessions.find((x) => x.id === q.get('s')) ?? st.sessions.find((x) => x.status === 'done');
    const a = s ? areasWorked(s, exercise).slice(0, 6) : [];
    return a.length ? { id, name: 'After your workout', about: `For ${list(a)}. It won’t stop you being sore, but you’re warm now, so it’s the easiest time to work on flexibility.`, items: buildRoutine(a, Number(q.get('mins')) ? mins : 6, turn) } : null;
  }
  if (id === 'one') { const s = findStretch(q.get('p') ?? ''); return s ? { id, name: s.name, about: s.sides ? 'Twice each side.' : 'Twice through.', items: [{ id: s.id, secs: s.secs }, { id: s.id, secs: s.secs }] } : null; }
  return ROUTINES.find((r) => r.id === id) ?? ownRoutines().find((r) => r.id === id) ?? null;
}
export const saveRoutine = (r: Routine) => put(r.id, 'routine', { ...r, own: true });
export function copyRoutine(r: Routine): Routine { const mine = { id: uid(), name: r.id === 'mine' || r.id === 'after' ? 'My stretches' : `My ${r.name.toLowerCase()}`, about: 'Yours. Change anything you like.', items: r.items.map((x) => ({ ...x })), own: true }; saveRoutine(mine); return mine; }
export function addToRoutine(id: string | null, s: string): string {
  const it: Item = { id: s, secs: stretch(s).secs }, r = ownRoutines().find((x) => x.id === id);
  if (r) { saveRoutine({ ...r, items: [...r.items, it] }); return r.name; }
  saveRoutine({ id: uid(), name: 'My stretches', about: 'Yours. Change anything you like.', items: [it], own: true });
  return 'My stretches';
}
/** Saves what was actually held. Returns its id, so you can say how it felt. */
export function logStretch(name: string, items: Item[], start: number, secs: number): string | null {
  if (items.reduce((t, x) => t + x.secs, 0) < 20) return null;
  const id = uid(), log: StretchLog = { day: dayKey(), start, secs: Math.round(secs), name, items };
  put(id, 'stretch', log);
  return id;
}
export const setTight = (a: Area[]) => setProfile({ tight: a });
