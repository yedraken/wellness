export type Muscle =
  | 'chest' | 'lats' | 'upperback' | 'shoulders' | 'reardelts' | 'biceps' | 'triceps' | 'forearms'
  | 'quads' | 'hamstrings' | 'glutes' | 'calves' | 'abs' | 'lowerback' | 'traps' | 'obliques' | 'adductors';

export const MUSCLES: { id: Muscle; name: string }[] = [
  { id: 'chest', name: 'Chest' },
  { id: 'lats', name: 'Lats' },
  { id: 'upperback', name: 'Upper back' },
  { id: 'traps', name: 'Traps' },
  { id: 'shoulders', name: 'Shoulders' },
  { id: 'reardelts', name: 'Rear delts' },
  { id: 'biceps', name: 'Biceps' },
  { id: 'triceps', name: 'Triceps' },
  { id: 'forearms', name: 'Forearms' },
  { id: 'quads', name: 'Quads' },
  { id: 'hamstrings', name: 'Hamstrings' },
  { id: 'glutes', name: 'Glutes' },
  { id: 'adductors', name: 'Inner thighs' },
  { id: 'calves', name: 'Calves' },
  { id: 'abs', name: 'Abs' },
  { id: 'obliques', name: 'Side abs' },
  { id: 'lowerback', name: 'Lower back' },
];
export const muscleName = (m: Muscle) => MUSCLES.find((x) => x.id === m)?.name ?? m;

export type Pattern =
  | 'hpush' | 'ipush' | 'vpush' | 'fly' | 'hpull' | 'vpull' | 'lateral' | 'reardelt' | 'curl' | 'triceps' | 'grip'
  | 'squat' | 'lunge' | 'legext' | 'hinge' | 'legcurl' | 'glute' | 'calf' | 'abs' | 'carry' | 'backext'
  | 'shrug' | 'adduct' | 'abduct' | 'side' | 'power' | 'other';
export const PATTERNS: { id: Pattern; name: string }[] = [
  { id: 'hpush', name: 'Press forwards' }, { id: 'ipush', name: 'Press up at an angle' }, { id: 'vpush', name: 'Press overhead' }, { id: 'fly', name: 'Chest fly' },
  { id: 'hpull', name: 'Row' }, { id: 'vpull', name: 'Pull down or pull up' }, { id: 'lateral', name: 'Raise to the side' }, { id: 'reardelt', name: 'Rear shoulder' }, { id: 'shrug', name: 'Shrug' },
  { id: 'curl', name: 'Curl' }, { id: 'triceps', name: 'Straighten the arm' }, { id: 'grip', name: 'Grip or forearm' }, { id: 'squat', name: 'Squat' }, { id: 'lunge', name: 'Lunge or step' }, { id: 'legext', name: 'Straighten the knee' },
  { id: 'hinge', name: 'Hip hinge' }, { id: 'legcurl', name: 'Leg curl' }, { id: 'glute', name: 'Hip thrust or kickback' }, { id: 'abduct', name: 'Legs apart' }, { id: 'adduct', name: 'Legs together' }, { id: 'calf', name: 'Calf raise' },
  { id: 'abs', name: 'Abs' }, { id: 'side', name: 'Side bend or twist' }, { id: 'backext', name: 'Lower back' }, { id: 'carry', name: 'Carry' }, { id: 'power', name: 'Throw, jump or swing' }, { id: 'other', name: 'None of these' },
];

/** How the load works, which decides how it progresses. */
export type LoadKind = 'barbell' | 'dumbbell' | 'machine' | 'band' | 'bodyweight' | 'time';

export type Place = 'gym' | 'mix' | 'bands' | 'none' | 'lazy';
export const PLACES: { id: Place; name: string; hint: string }[] = [
  { id: 'gym', name: 'My gym', hint: 'Uses the kit your gym has' },
  { id: 'mix', name: 'Mix', hint: 'Your kit and your bands together, often in the same exercise' },
  { id: 'bands', name: 'Bands', hint: 'Your bands, plus what’s in the house' },
  { id: 'none', name: 'No kit', hint: 'Your body, plus what’s in the house' },
  { id: 'lazy', name: 'Lazy', hint: 'About 15 minutes, nothing to set up' },
];

/** The same workout, three sizes. Saved as `energy`, which is what the choice used to be called. */
export const LENGTHS: { id: 1 | 2 | 3; name: string; hint: string }[] = [
  { id: 1, name: 'Quick', hint: 'Short on time or energy. Every main muscle still gets hit, with fewer sets and shorter rests' },
  { id: 2, name: 'Normal', hint: 'The plan as it’s written' },
  { id: 3, name: 'Long', hint: 'An extra set on your two big lifts, and two more exercises for what got the least' },
];

/** Another device can be on a newer version, with places and lengths this one has never heard of. */
export const placeOf = (id?: string) => PLACES.find((p) => p.id === id) ?? PLACES[0];
export const lengthOf = (n?: number): 1 | 2 | 3 => (n === 1 || n === 3 ? n : 2);

export interface Exercise {
  id: string;
  name: string;
  pattern: Pattern;
  primary: Muscle[];
  secondary: Muscle[];
  kind: LoadKind;
  /** Timed ones: counted in metres rather than seconds, and done with a weight. */
  far?: boolean;
  loaded?: boolean;
  /** Anything else you say it works that isn't one of the muscles here, such as shins. */
  also?: string;
  /** Any one of these sets of equipment is enough. An empty set means nothing is needed. */
  needs: string[][];
  cues: string[];
  /** Needs a door anchor, post or bar. Never offered in lazy mode. */
  anchor?: boolean;
  /** Fine for a no-setup session: floor or standing, no anchor. */
  lazy?: boolean;
  /** Reps or seconds are for each side. */
  sides?: boolean;
  /** Reps (or seconds) that suit it, when the usual range doesn't. */
  range?: [number, number];
  /** A harder bodyweight version to move to. */
  harder?: string;
  /** Straight talk about what this can't do. */
  note?: string;
  /** Which moving picture to show. Worked out from the movement if it isn't set. */
  move?: string;
  /** Uses a band on top of the weight, so a set has both. */
  plusBand?: boolean;
  /** Made by the person using the app. */
  own?: boolean;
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
  /** Metres, for carries, sleds and anything else you count by distance. */
  m?: number;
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
  /** How to make light kit hard enough: see HOW in ladder.ts. */
  how?: string;
  /** Your own note about this exercise on the day. */
  note?: string;
  skipped?: boolean;
}

export interface Session {
  day: string; // local yyyy-mm-dd it started on
  start: number;
  end?: number;
  status: 'active' | 'done';
  plan: string; // '' for a workout that isn't from a plan
  planDay: string;
  /** What it was called at the time, so renaming or deleting a plan doesn't rewrite history. */
  name?: string;
  place: Place;
  energy: 1 | 2 | 3;
  slots: SlotLog[];
  moodBefore?: number;
  moodAfter?: number;
  note?: string;
  /** Done during a lighter week, so its weights are meant to be low. */
  light?: boolean;
  lastTouch: number;
}

export interface Gym {
  /** What this gym doesn't have. Everything else is assumed to be there, including kit added to the app later. */
  missing: string[];
  /** Kit of your own that isn't in the app's list. */
  extra: { id: string; name: string }[];
  /** Dumbbells available, kg each. */
  dbMin: number;
  dbMax: number;
  dbStep: number;
  barKg: number;
  /** Plate sizes available in pairs, kg. */
  plates: number[];
  machineStep: number;
}

/** Your own settings for one exercise. */
export interface ExPref { step?: number; note?: string; hide?: boolean; fav?: boolean }
export type Goal = 'lose' | 'hold' | 'gain';

export interface Profile {
  name: string;
  plan: string;
  trainDays: number[]; // 0 = Sunday
  bands: Band[];
  hasAnchor: boolean;
  /** Things around the house that count as kit. Not set means the usual ones. */
  house?: string[];
  /** How strong you are at bodyweight moves: picks where to start on each ladder. */
  level?: 1 | 2 | 3;
  /** How long you usually go for: 1 quick, 2 normal, 3 long. */
  length?: 1 | 2 | 3;
  /** What you've got for loosening muscles, and the flexibility goal you're working on. */
  flexGear?: ('roller' | 'ball' | 'bar')[];
  flexLen?: 1 | 2 | 3;
  flexGoal?: { id: string; start: string };
  /** The gym you're using now. */
  gym: Gym;
  gymId: string;
  gymName: string;
  /** The others, ready to switch to. */
  gyms: { id: string; name: string; gym: Gym }[];
  prefs: Record<string, ExPref>;
  goal?: Goal;
  needsOff?: boolean;
  cardioCounts?: boolean;
  /** Places you've said are tight, most annoying first. */
  tight?: import('./stretch').Area[];
  /** Reads out each stretch as you go. On unless it's switched off. */
  noVoice?: boolean;
  /** Slot swaps the person made: key `${place}:${exercise it replaced}` → exercise. */
  swaps: Record<string, string>;
  /** Exercises that hurt: id → day it can come back. */
  avoid: Record<string, string>;
  lighterUntil?: string;
  /** Keep every weight where it is instead of building up. */
  holding?: boolean;
  fuelMode: 'total' | 'meals';
  kcalTarget?: number;
  proteinTarget?: number;
  waterTarget: number; // ml
  /** Websites that stay open during deep focus. */
  sites?: string[];
  setupDone: boolean;
  /** Plates you've found and put on your bar, in order, and which bar. */
  plates?: string[];
  bar?: string;
  /** Levels, bags, streaks and challenges are switched off. */
  noRewards?: boolean;
}

export interface Body { day: string; kg?: number; waist?: number; chest?: number; arm?: number; thigh?: number; hips?: number }
export interface Fuel { day: string; kcal?: number; protein?: number }
export interface Meal { day: string; name: string; kcal: number; protein?: number }
export interface Water { day: string; ml: number }
export interface Mind { day: string; what: string; secs: number; before?: number; after?: number }
export interface Study { day: string; start: number; secs: number; task?: string; finished?: boolean; /** The length you set, if you set one. */ mins?: number; early?: boolean; /** Deep focus was on, and how often you drifted. */ deep?: boolean; strays?: number }
/** Something that popped up while studying, parked for later. */
export interface Thought { day: string; text: string }
export interface Cardio { day: string; start: number; what: string; mins: number; km?: number; effort?: 1 | 2 | 3; kcal?: number; bpm?: number; note?: string; /** What it worked, when you said so. */ main?: Muscle[]; help?: Muscle[] }
/** How a muscle feels, when you'd rather overrule the estimate. */
export interface Sore { muscle: Muscle; feel: 'sore' | 'fine'; at: number }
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
  cardio: Cardio;
  sore: Sore;
  exercise: Exercise;
  plan: import('./plans').Plan;
  stretch: import('./stretch').StretchLog;
  flex: import('./stretch').FlexLog;
  routine: import('./stretch').Routine;
  visit: import('./rewards').Visit;
  bag: import('./rewards').Bag;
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
