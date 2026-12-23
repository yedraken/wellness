import { DEFAULT_BANDS, DEFAULT_GYM } from '../src/core/equipment';
import type { Profile, Session, SetLog } from '../src/core/types';

export const profile = (x: Partial<Profile> = {}): Profile => ({
  name: '', plan: 'full3', trainDays: [1, 3, 5], bands: DEFAULT_BANDS, hasAnchor: true, gym: DEFAULT_GYM, gymId: 'main', gymName: 'My gym', gyms: [], prefs: {}, swaps: {}, avoid: {}, fuelMode: 'total', waterTarget: 2000, setupDone: true, ...x,
});
export const T = '2026-12-23';
export const session = (day: string, ex: string, sets: SetLog[], x: Partial<Session> = {}): Session => ({
  day, start: new Date(`${day}T18:00:00`).getTime(), end: 1, status: 'done', plan: 'full3', planDay: 'a', place: 'gym', energy: 2, lastTouch: 0, slots: [{ slot: ex, exercise: ex, lo: 5, hi: 8, rest: 90, sets }], ...x,
});
