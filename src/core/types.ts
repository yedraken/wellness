export type Muscle =
  | 'chest' | 'lats' | 'upperback' | 'shoulders' | 'reardelts' | 'biceps' | 'triceps' | 'forearms'
  | 'quads' | 'hamstrings' | 'glutes' | 'calves' | 'abs' | 'lowerback';

export const MUSCLES: { id: Muscle; name: string }[] = [
  { id: 'chest', name: 'Chest' },
  { id: 'lats', name: 'Lats' },
  { id: 'upperback', name: 'Upper back' },
  { id: 'shoulders', name: 'Shoulders' },
  { id: 'reardelts', name: 'Rear delts' },
  { id: 'biceps', name: 'Biceps' },
  { id: 'triceps', name: 'Triceps' },
  { id: 'forearms', name: 'Forearms' },
  { id: 'quads', name: 'Quads' },
  { id: 'hamstrings', name: 'Hamstrings' },
  { id: 'glutes', name: 'Glutes' },
  { id: 'calves', name: 'Calves' },
  { id: 'abs', name: 'Abs' },
  { id: 'lowerback', name: 'Lower back' },
];
export const muscleName = (m: Muscle) => MUSCLES.find((x) => x.id === m)?.name ?? m;

export type Pattern =
  | 'hpush' | 'ipush' | 'vpush' | 'fly' | 'hpull' | 'vpull' | 'lateral' | 'reardelt' | 'curl' | 'triceps' | 'grip'
  | 'squat' | 'lunge' | 'legext' | 'hinge' | 'legcurl' | 'glute' | 'calf' | 'abs' | 'carry' | 'backext';

/** How the load works, which decides how it progresses. */
export type LoadKind = 'barbell' | 'dumbbell' | 'machine' | 'band' | 'bodyweight' | 'time';

export type Place = 'gym' | 'bands' | 'lazy';
export const PLACES: { id: Place; name: string; hint: string }[] = [
  { id: 'gym', name: 'My gym', hint: 'Uses the kit your gym has' },
  { id: 'bands', name: 'Loop bands', hint: 'Home, hotel or park' },
  { id: 'lazy', name: 'Lazy', hint: 'About 15 minutes, nothing to set up' },
];

export interface Exercise {
  id: string;
  name: string;
  pattern: Pattern;
  primary: Muscle[];
  secondary: Muscle[];
  kind: LoadKind;
  /** Any one of these sets of equipment is enough. An empty set means nothing is needed. */
  needs: string[][];
  cues: string[];
  /** Needs a door anchor, post or bar. Never offered in lazy mode. */
  anchor?: boolean;
  /** Fine for a no-setup session: floor or standing, no anchor. */
  lazy?: boolean;
  /** Reps or seconds are for each side. */
  sides?: boolean;
  /** A harder bodyweight version to move to. */
  harder?: string;
  /** Straight talk about what this can't do. */
  note?: string;
}

export interface Band {
  id: string;
  name: string;
  /** Any CSS colour: brands differ, so people set their own. */
  colour: string;
  /** 1 = lightest. The order matters, not the number. */
  tier: number;
}

/** What was used for a set. Weighted lifts use kg; bands use a rung on the band ladder. */
export interface BandLoad {
  bands: string[];
  slow?: boolean;
}

export interface SetLog {
  kg?: number;
  band?: BandLoad;
  reps?: number;
  secs?: number;
  /** Reps left in reserve: 0, 1, 2, 3 (3 = "3 or more"). */
  rir?: number;
  warmup?: boolean;
  done: boolean;
  at?: number;
}

export interface SlotLog {
  slot: string;
  exercise: string;
  lo: number;
  hi: number;
  rest: number;
  sets: SetLog[];
  reason?: string;
  skipped?: boolean;
}

export interface Session {
  day: string; // local yyyy-mm-dd it started on
  start: number;
  end?: number;
  status: 'active' | 'done';
  plan: string;
  planDay: string;
  place: Place;
  energy: 1 | 2 | 3;
  slots: SlotLog[];
  moodBefore?: number;
  moodAfter?: number;
  note?: string;
  lastTouch: number;
}

export interface Gym {
  equipment: string[];
  /** Dumbbells available, kg each. */
  dbMin: number;
  dbMax: number;
  dbStep: number;
  barKg: number;
  /** Plate sizes available in pairs, kg. */
  plates: number[];
  machineStep: number;
}

export interface Profile {
  name: string;
  plan: string;
  trainDays: number[]; // 0 = Sunday
  bands: Band[];
  hasAnchor: boolean;
  gym: Gym;
  /** Slot swaps the person made: key `${place}:${exercise it replaced}` → exercise. */
  swaps: Record<string, string>;
  /** Exercises that hurt: id → day it can come back. */
  avoid: Record<string, string>;
  lighterUntil?: string;
  fuelMode: 'total' | 'meals';
  kcalTarget?: number;
  proteinTarget?: number;
  waterTarget: number; // ml
  /** Websites that stay open during deep focus. */
  sites?: string[];
  setupDone: boolean;
}

export interface Body { day: string; kg?: number; waist?: number; chest?: number; arm?: number; thigh?: number; hips?: number }
export interface Fuel { day: string; kcal?: number; protein?: number }
export interface Meal { day: string; name: string; kcal: number; protein?: number }
export interface Water { day: string; ml: number }
export interface Mind { day: string; what: string; secs: number; before?: number; after?: number }
export interface Study { day: string; start: number; secs: number; task?: string; finished?: boolean }
/** Something that popped up while studying, parked for later. */
export interface Thought { day: string; text: string }
export interface Checkin { day: string; place: Place; energy: 1 | 2 | 3 }

export interface KindMap {
  profile: Profile;
  notify: import('./notify').NotifySettings;
  session: Session;
  body: Body;
  fuel: Fuel;
  meal: Meal;
  water: Water;
  mind: Mind;
  checkin: Checkin;
  study: Study;
  thought: Thought;
}
export type Kind = keyof KindMap;

/** The unit of storage and sync: every entry merges by itself. */
export interface Rec<K extends Kind = Kind> {
  id: string;
  kind: K;
  updatedAt: number;
  deleted?: boolean;
  data: KindMap[K];
}
