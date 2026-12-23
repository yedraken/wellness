import { DEFAULT_GYM } from '../core/equipment';
import type { Gym } from '../core/types';
import { setProfile, state, uid } from './store';

export const setGym = (x: Partial<Gym>) => setProfile({ gym: { ...state().profile.gym, ...x } });
/** Puts the gym you're using back on the shelf and takes another down. */
export function switchGym(id: string) {
  const p = state().profile, to = p.gyms.find((g) => g.id === id);
  if (!to) return;
  setProfile({ gym: to.gym, gymId: to.id, gymName: to.name, gyms: [{ id: p.gymId, name: p.gymName, gym: p.gym }, ...p.gyms.filter((g) => g.id !== id)] });
}
export function addGym(name: string) {
  const p = state().profile;
  // Kit you've named yourself comes along, but starts as missing nowhere: a new gym has everything.
  setProfile({ gym: { ...DEFAULT_GYM, extra: p.gym.extra }, gymId: uid(), gymName: name, gyms: [{ id: p.gymId, name: p.gymName, gym: p.gym }, ...p.gyms] });
}
export function removeGym(id: string): () => void {
  const was = state().profile.gyms;
  setProfile({ gyms: was.filter((g) => g.id !== id) });
  return () => setProfile({ gyms: was });
}
