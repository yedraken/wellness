import type { Exercise, Muscle, Pattern } from './types';

/**
 * Moving pictures, worked out rather than filmed. Each movement is two or three poses of one jointed
 * figure; the elbows and knees are solved so hands stay on the bar and feet stay on the floor.
 *
 * Side view faces right. Lean is degrees from upright, forwards positive (90 = face down, -90 = on your back).
 */
type P = [number, number];
export interface Pose {
  h: P; l?: number;
  /** Hand: fixed point (a) or measured from the shoulder (r). a2/r2 = the far arm. */
  a?: P; r?: P; a2?: P; r2?: P;
  f?: P; f2?: P;
  /** Foot angle, head angle (if not in line with the back), shoulder lift, knee spread when seated. */
  t?: number; n?: number; s?: number; w?: number;
  /** Back rounding (+) or arching (-), and how far knees sit outside (+) or inside (-) a straight leg from the front. */
  b?: number; kx?: number;
}
export type Prop = ['line', number, number, number, number, number?] | ['box', number, number, number, number] | ['dot', number, number, number];
export interface Move {
  v?: 'f' | 'e'; // front, or from the head end of a bench
  k: Pose[];
  /** Which way elbow and knee bend. */
  e?: 1 | -1; kn?: 1 | -1;
  /** Limbs that swing in an arc instead of tracking a straight line. */
  arc?: 'a' | 'l' | 'al';
  /** Where the weight goes, and where a cable comes from. */
  w?: 'hand' | 'both' | 'back' | 'front' | 'hip' | 'pad' | 'none';
  c?: P;
  props?: Prop[];
  seat?: boolean;
  /** Seconds for one there-and-back. */
  secs?: number;
  disc?: number;
}
const FLOOR = 148, UP = 22, FORE = 21, THIGH = 33, SHIN = 32, TORSO = 42;
const bench = (x: number, y: number, w: number): Prop[] => [['box', x, y, w, 7], ['line', x + 10, y + 7, x + 10, FLOOR], ['line', x + w - 10, y + 7, x + w - 10, FLOOR]];
const STAND: Pose = { h: [100, 81], f: [100, 145] };
const seated = (l = -6, x = 80): Pose => ({ h: [x, 110], l, f: [x + 34, 145] });
const SEAT: Prop[] = [['box', 62, 118, 36, 7], ['line', 78, 125, 78, FLOOR], ['line', 64, 116, 58, 66, 7]];
const LIE: Pose = { h: [94, 104], l: -90, f: [124, 145] };
const FLAT = bench(26, 113, 82);
const PLANKT: Pose = { h: [98, 117], l: 69.5, f: [36, 141], a: [140, 146], t: 60 };

export const MOVES: Record<string, Move> = {
  // Squats and legs
  squat: { k: [{ ...STAND, r: [9, 4] }, { h: [83, 113], l: 40, f: [100, 145], r: [9, 5] }], w: 'back' },
  frontsquat: { k: [{ ...STAND, r: [11, 2] }, { h: [87, 114], l: 20, f: [100, 145], r: [11, 0] }], w: 'front' },
  goblet: { k: [{ ...STAND, r: [15, 13] }, { h: [87, 114], l: 24, f: [100, 145], r: [16, 13] }] },
  hack: { k: [{ h: [92, 86], l: -25, f: [128, 136], r: [6, 12] }, { h: [104, 113], l: -25, f: [128, 136], r: [6, 12] }], w: 'pad', props: [['line', 108, 146, 150, 126, 5]] },
  legpress: { k: [{ h: [70, 118], l: -50, f: [100, 94], a: [76, 106], t: -45 }, { h: [70, 118], l: -50, f: [121, 78], a: [76, 106], t: -45 }], w: 'none', props: [['line', 28, 98, 64, 130, 7], ['line', 64, 130, 84, 130, 7], ['line', 70, 130, 70, FLOOR], ['line', 110, 146, 172, 96, 3]] },
  lunge: { k: [{ h: [98, 85], l: 3, f: [120, 145], f2: [80, 141], r: [0, 42] }, { h: [98, 111], l: 6, f: [120, 145], f2: [68, 141], r: [0, 42] }] },
  barlunge: { k: [{ h: [98, 85], l: 3, f: [120, 145], f2: [80, 141], r: [9, 4] }, { h: [98, 111], l: 6, f: [120, 145], f2: [68, 141], r: [9, 4] }], w: 'back' },
  bss: { k: [{ h: [98, 84], l: 6, f: [118, 145], f2: [62, 112], r: [0, 42] }, { h: [92, 112], l: 14, f: [118, 145], f2: [58, 114], r: [0, 42] }], props: bench(22, 118, 44) },
  wallsit: { k: [{ h: [76, 113], l: 0, f: [109, 145], r: [16, 34] }, { h: [76, 114], l: 0, f: [109, 145], r: [16, 34] }], w: 'none', secs: 5, props: [['line', 64, FLOOR, 64, 24, 6]] },
  stepup: { k: [{ h: [96, 86], l: 18, f: [126, 125], f2: [88, 145], r: [0, 42] }, { h: [124, 64], l: 2, f: [126, 125], f2: [110, 118], r: [0, 42] }], props: [['box', 108, 129, 52, 19]] },
  sissy: { k: [{ h: [92, 81], f: [90, 145], a: [110, 72] }, { h: [90, 101], l: -30, f: [88, 143], a: [107, 80], t: 40 }], w: 'none', props: [['line', 113, 148, 113, 40, 4]] },
  legext: { k: [{ ...seated(), f: [112, 143], a: [82, 110] }, { ...seated(), f: [143, 104], a: [82, 110], t: -60 }], arc: 'l', w: 'none', props: SEAT },
  seatedcurl: { k: [{ ...seated(), f: [143, 108], a: [82, 110], t: -60 }, { ...seated(), f: [104, 141], a: [82, 110], t: 30 }], arc: 'l', w: 'none', props: SEAT },
  lyingcurl: { k: [{ h: [84, 104], l: 90, f: [20, 108], a: [150, 116], t: 200 }, { h: [84, 104], l: 90, f: [60, 76], a: [150, 116], t: 110 }], arc: 'l', w: 'none', props: bench(48, 112, 104) },
  calf: { k: [{ h: [100, 79], f: [100, 143], r: [2, 42] }, { h: [101, 70], f: [101, 134], r: [2, 42], t: 48 }], props: [['box', 94, 146, 30, 4]] },
  calfpress: { k: [{ h: [64, 138], l: -8, f: [128, 140], a: [92, 118], t: -115 }, { h: [64, 138], l: -8, f: [128, 140], a: [92, 118], t: -40 }] },
  seatedcalf: { k: [{ ...seated(4), f: [114, 143], r: [26, 34] }, { h: [80, 108], l: 4, f: [114, 135], r: [26, 34], t: 45 }], w: 'none', props: SEAT.slice(0, 2) },
  sideleg: { v: 'f', k: [{ h: [100, 81], f: [109, 145], a: [122, 81] }, { h: [100, 81], f: [143, 133], f2: [91, 145], a: [122, 81] }], arc: 'l', w: 'none' },
  sidelying: { k: [{ h: [96, 138], l: -90, f: [160, 143], f2: [160, 137], r: [-14, -10], n: -70 }, { h: [96, 138], l: -90, f: [160, 143], f2: [150, 103], r: [-14, -10], n: -70 }], arc: 'l', w: 'none' },
  abduct: { v: 'f', seat: true, k: [{ h: [100, 108], w: 10, a: [122, 104] }, { h: [100, 108], w: 32, a: [122, 104] }], w: 'none' },
  adduct: { v: 'f', seat: true, k: [{ h: [100, 108], w: 32, a: [122, 104] }, { h: [100, 108], w: 10, a: [122, 104] }], w: 'none' },
  cossack: { v: 'f', k: [{ h: [100, 90], f: [136, 145], f2: [64, 145], a: [106, 62] }, { h: [123, 110], f: [136, 145], f2: [64, 145], a: [128, 84], a2: [118, 84] }], w: 'none' },
  // Hips
  deadlift: { k: [{ h: [79, 110], l: 53, f: [100, 145], a: [111, 126] }, { h: [100, 81], l: -2, f: [100, 145], a: [106, 82] }], disc: 20 },
  hinge: { k: [{ ...STAND, r: [3, 42] }, { h: [83, 87], l: 70, f: [100, 145], r: [-3, 42] }] },
  sldl: { k: [{ h: [100, 81], f: [100, 145], f2: [93, 142], r: [2, 42] }, { h: [98, 83], l: 80, f: [100, 145], f2: [36, 78], r: [0, 42], t: 0 }], arc: 'l' },
  goodmorning: { k: [{ ...STAND, r: [9, 4] }, { h: [84, 86], l: 66, f: [100, 145], r: [8, 8] }], w: 'back' },
  bridge: { k: [{ h: [92, 139], l: -90, f: [128, 145], a: [90, 144] }, { h: [87, 117], l: -120, n: -92, f: [128, 145], a: [86, 144] }], w: 'none' },
  thrust: { k: [{ h: [88, 130], l: -56, n: -40, f: [130, 145], a: [90, 118] }, { h: [98, 107], l: -90, n: -78, f: [130, 145], a: [96, 98] }], w: 'hip', props: bench(18, 112, 42) },
  kickback: { k: [{ h: [92, 83], l: 26, f: [92, 145], f2: [100, 141], a: [146, 70] }, { h: [92, 83], l: 32, f: [92, 145], f2: [38, 116], a: [146, 70] }], arc: 'l', w: 'none', props: [['line', 150, FLOOR, 150, 34, 4]] },
  swing: { k: [{ h: [80, 96], l: 62, f: [100, 145], a: [86, 110] }, { h: [100, 81], l: -3, f: [100, 145], a: [139, 48] }], arc: 'a', secs: 1.7 },
  // Chest
  pushup: { k: [PLANKT, { h: [96, 134], l: 85, f: [36, 142], a: [140, 146], t: 60 }], w: 'none' },
  pike: { k: [{ h: [92, 82], l: 126, f: [58, 143], a: [142, 146], t: 50 }, { h: [92, 88], l: 142, f: [58, 143], a: [146, 146], t: 50 }], w: 'none', e: 1 },
  plank: { k: [{ h: [97, 126], l: 86, f: [34, 141], a: [156, 145], t: 60 }, { h: [97, 124.5], l: 86, f: [34, 141], a: [156, 145], t: 60 }], w: 'none', secs: 5 },
  bench: { k: [{ ...LIE, a: [55, 61] }, { ...LIE, a: [63, 91] }], props: FLAT },
  floorpress: { k: [{ h: [94, 139], l: -90, f: [128, 145], a: [55, 96] }, { h: [94, 139], l: -90, f: [128, 145], a: [68, 122] }] },
  incline: { k: [{ h: [96, 114], l: -46, f: [128, 145], a: [72, 42] }, { h: [96, 114], l: -46, f: [128, 145], a: [82, 78] }], props: [['line', 52, 82, 92, 122, 7], ['line', 92, 122, 116, 122, 7], ['line', 100, 122, 100, FLOOR], ['line', 66, 98, 56, FLOOR]] },
  machinepress: { k: [{ ...seated(-6), a: [90, 82] }, { ...seated(-6), a: [118, 76] }], props: SEAT, c: [104, 6] },
  standpress: { k: [{ h: [96, 82], l: 4, f: [112, 145], f2: [80, 143], a: [110, 58] }, { h: [98, 82], l: 8, f: [112, 145], f2: [80, 143], a: [146, 46] }], c: [14, 50] },
  fly: { v: 'f', k: [{ h: [100, 81], f: [111, 145], a: [155, 44] }, { h: [100, 81], f: [111, 145], a: [107, 66] }], w: 'both', c: [190, 6] },
  pecdeck: { v: 'f', seat: true, k: [{ h: [100, 108], w: 14, a: [155, 71] }, { h: [100, 108], w: 14, a: [107, 93] }], w: 'none' },
  revpec: { v: 'f', seat: true, k: [{ h: [100, 108], w: 14, a: [107, 90] }, { h: [100, 108], w: 14, a: [156, 70] }], w: 'none' },
  lyingfly: { v: 'e', k: [{ h: [100, 104], a: [155, 100] }, { h: [100, 104], a: [106, 64] }], w: 'both' },
  dip: { k: [{ h: [98, 73], l: 4, f: [82, 126], a: [104, 73], t: 60 }, { h: [92, 98], l: 18, f: [74, 146], a: [104, 73], t: 60 }], w: 'none', props: [['line', 84, 76, 150, 76, 5], ['line', 140, 76, 140, FLOOR]] },
  benchdip: { k: [{ h: [86, 108], l: 2, f: [138, 143], a: [74, 107], t: -50 }, { h: [90, 130], l: 4, f: [138, 143], a: [74, 107], t: -50 }], w: 'none', props: bench(24, 110, 56) },
  seateddip: { k: [{ ...seated(4), a: [94, 78] }, { ...seated(4), a: [90, 109] }], props: SEAT, c: [150, 90] },
  // Back
  pullup: { v: 'f', k: [{ h: [100, 80], f: [105, 143], a: [130, -2] }, { h: [100, 54], f: [105, 117], a: [130, -2] }], w: 'none', props: [['line', 30, -2, 170, -2, 5]] },
  hang: { v: 'f', k: [{ h: [100, 80], f: [105, 143], a: [130, -2] }, { h: [100, 79], f: [106, 142], a: [130, -2] }], w: 'none', secs: 5, props: [['line', 30, -2, 170, -2, 5]] },
  pulldown: { k: [{ ...seated(-8), a: [93, 28] }, { ...seated(-14), a: [96, 66] }], c: [100, -16], props: SEAT.slice(0, 2) },
  latpull: { v: 'f', k: [{ h: [100, 81], f: [109, 145], a: [117, -1] }, { h: [100, 81], f: [109, 145], a: [150, 24] }], w: 'both' },
  straightarm: { k: [{ h: [90, 83], l: 22, f: [98, 145], a: [142, 20] }, { h: [94, 82], l: 12, f: [98, 145], a: [106, 83] }], arc: 'a', c: [186, -12] },
  pullover: { k: [{ ...LIE, a: [56, 61] }, { ...LIE, a: [12, 88] }], arc: 'a', props: FLAT },
  bentrow: { k: [{ h: [80, 90], l: 62, f: [96, 145], r: [-1, 42] }, { h: [80, 90], l: 62, f: [96, 145], r: [-20, 16] }] },
  onearmrow: { k: [{ h: [80, 92], l: 70, f: [96, 145], f2: [66, 145], r: [-2, 42], a2: [142, 110] }, { h: [80, 92], l: 70, f: [96, 145], f2: [66, 145], r: [-24, 14], a2: [142, 110] }], props: bench(126, 113, 58) },
  chestrow: { k: [{ h: [80, 104], l: 48, f: [56, 145], r: [2, 42], t: 30 }, { h: [80, 104], l: 48, f: [56, 145], r: [-16, 20], t: 30 }], props: [['line', 92, 114, 128, 82, 7], ['line', 110, 99, 122, FLOOR], ['line', 92, 114, 80, FLOOR]] },
  seatedrow: { k: [{ h: [70, 122], l: 14, f: [128, 126], a: [122, 88], t: -70 }, { h: [70, 122], l: -8, f: [128, 126], a: [84, 100], t: -70 }], c: [188, 100], props: [['box', 46, 131, 40, 7], ['line', 60, 138, 60, FLOOR], ['line', 137, 108, 137, FLOOR, 5]] },
  invrow: { k: [{ h: [95, 121], l: 70, f: [36, 143], a: [131, 64], t: -40 }, { h: [87, 107], l: 54, f: [36, 143], a: [126, 64], t: -40 }], kn: 1, e: 1, w: 'none', props: [['dot', 128, 62, 5], ['line', 176, 62, 176, FLOOR, 4], ['line', 128, 62, 176, 62, 3]] },
  shrug: { v: 'f', k: [{ h: [100, 81], f: [109, 145], a: [120, 82] }, { h: [100, 81], f: [109, 145], a: [120, 74], s: 8 }], secs: 2.2 },
  rearfly: { v: 'e', k: [{ h: [100, 86], a: [106, 126] }, { h: [100, 86], a: [156, 80] }], arc: 'a', w: 'both' },
  pullapart: { v: 'f', k: [{ h: [100, 81], f: [109, 145], a: [110, 54] }, { h: [100, 81], f: [109, 145], a: [156, 42] }], w: 'both' },
  facepull: { k: [{ h: [98, 82], l: -3, f: [104, 145], f2: [90, 145], a: [138, 34] }, { h: [98, 82], l: -6, f: [104, 145], f2: [90, 145], a: [106, 27] }], e: -1, c: [188, 30] },
  // Shoulders
  ohp: { v: 'f', k: [{ h: [100, 81], f: [110, 145], a: [126, 32] }, { h: [100, 81], f: [110, 145], a: [120, -3] }] },
  seatedohp: { v: 'f', seat: true, k: [{ h: [100, 108], w: 13, a: [126, 59] }, { h: [100, 108], w: 13, a: [120, 24] }] },
  lateral: { v: 'f', k: [{ h: [100, 81], f: [109, 145], a: [121, 81] }, { h: [100, 81], f: [109, 145], a: [156, 40] }], arc: 'a', w: 'both' },
  frontraise: { k: [{ ...STAND, r: [4, 42] }, { ...STAND, l: -2, r: [42, 1] }], arc: 'a' },
  uprightrow: { v: 'f', k: [{ h: [100, 81], f: [109, 145], a: [109, 80] }, { h: [100, 81], f: [109, 145], a: [108, 48] }] },
  halo: { v: 'f', k: [{ h: [100, 81], f: [110, 145], a: [124, 20], a2: [118, 22] }, { h: [100, 81], f: [110, 145], a: [82, 22], a2: [76, 20] }], w: 'hand' },
  // Arms
  curl: { k: [{ ...STAND, r: [4, 42] }, { ...STAND, r: [17, 6] }], arc: 'a' },
  preacher: { k: [{ ...seated(12, 72), a: [116, 92] }, { ...seated(12, 72), a: [100, 58] }], arc: 'a', c: [104, 86], props: [['box', 54, 118, 36, 7], ['line', 70, 125, 70, FLOOR], ['line', 90, 76, 118, 104, 7], ['line', 108, 96, 108, FLOOR]] },
  pushdown: { k: [{ h: [98, 81], l: 6, f: [100, 145], r: [18, 8] }, { h: [98, 81], l: 6, f: [100, 145], r: [7, 42] }], arc: 'a', c: [124, -14] },
  overheadext: { k: [{ ...STAND, r: [-12, -13] }, { ...STAND, r: [3, -42] }], arc: 'a' },
  skull: { k: [{ ...LIE, a: [55, 61] }, { ...LIE, a: [34, 86] }], arc: 'a', props: FLAT },
  kickbacktri: { k: [{ h: [80, 90], l: 64, f: [98, 145], r: [-19, 18] }, { h: [80, 90], l: 64, f: [98, 145], r: [-42, -2] }], arc: 'a' },
  wrist: { k: [{ ...seated(30), a: [124, 111] }, { ...seated(30), a: [124, 101] }], props: SEAT.slice(0, 2), secs: 2 },
  // Middle
  crunch: { k: [{ h: [104, 140], l: -90, f: [142, 145], r: [-13, -6] }, { h: [104, 140], l: -60, n: -44, f: [142, 145], r: [-4, -15] }], w: 'none' },
  seatcrunch: { k: [{ ...seated(-6), r: [10, -8] }, { ...seated(38), n: 56, b: 5, r: [12, 0] }], w: 'none', props: SEAT },
  cablecrunch: { k: [{ h: [90, 111], l: 12, f: [58, 143], r: [10, -10], t: 180 }, { h: [84, 113], l: 72, n: 100, f: [58, 143], r: [14, 2], t: 180 }], c: [150, -14] },
  hangraise: { k: [{ h: [100, 81], f: [100, 145], a: [100, -3] }, { h: [97, 80], l: -5, f: [134, 82], a: [100, -3] }], e: -1, w: 'none', props: [['dot', 100, -5, 5], ['line', 100, -5, 168, -5, 3], ['line', 168, -5, 168, FLOOR, 4]] },
  lyingraise: { k: [{ h: [98, 140], l: -90, f: [162, 134], a: [92, 145], t: -20 }, { h: [98, 140], l: -90, f: [106, 76], a: [92, 145], t: -80 }], arc: 'l', w: 'none' },
  hollow: { k: [{ h: [100, 141], l: -78, f: [162, 126], r: [-41, -10], t: -20 }, { h: [100, 141], l: -76, f: [162, 123], r: [-41, -12], t: -20 }], w: 'none', secs: 5 },
  deadbug: { k: [{ h: [104, 140], l: -90, f: [134, 104], f2: [134, 104], a: [64, 98], a2: [64, 98] }, { h: [104, 140], l: -90, f: [134, 104], f2: [168, 132], a: [64, 98], a2: [22, 126] }], arc: 'al', w: 'none' },
  climber: { k: [{ ...PLANKT, f: [36, 141], f2: [96, 138] }, { ...PLANKT, f: [96, 138], f2: [36, 141] }], w: 'none', secs: 1.4 },
  rollout: { k: [{ h: [72, 111], l: 62, f: [42, 143], a: [118, 133], t: 180 }, { h: [100, 124], l: 78, f: [42, 143], a: [178, 134], t: 180 }], w: 'hand' },
  sideplank: { k: [{ h: [97, 137], l: 72, f: [34, 143], a: [146, 145], a2: [130, 82], t: 0 }, { h: [98, 124], l: 82, f: [34, 143], a: [148, 145], a2: [136, 76], t: 0 }], w: 'none' },
  sidebend: { v: 'f', k: [{ h: [100, 81], l: -6, f: [109, 145], a: [121, 82], a2: [90, 60] }, { h: [100, 81], l: 24, f: [109, 145], a: [140, 86], a2: [98, 62] }], w: 'hand' },
  twist: { v: 'f', k: [{ h: [100, 81], f: [112, 145], a: [80, 44], a2: [70, 46] }, { h: [100, 81], f: [112, 145], a: [126, 68], a2: [116, 72] }], w: 'hand', c: [10, 2] },
  birddog: { k: [{ h: [80, 111], l: 78, f: [48, 143], f2: [48, 143], a: [124, 145], a2: [124, 145], t: 180 }, { h: [80, 111], l: 80, f: [48, 143], f2: [17, 102], a: [124, 145], a2: [163, 92], t: 180 }], arc: 'al', w: 'none' },
  backext: { k: [{ h: [92, 92], l: 128, f: [46, 130], r: [6, 14] }, { h: [92, 92], l: 50, f: [46, 130], r: [14, 8] }], w: 'none', props: [['line', 84, 112, 108, 92, 8], ['line', 98, 102, 104, FLOOR], ['line', 98, 104, 46, 144, 3]] },
  seatedback: { k: [{ ...seated(34), r: [12, 14] }, { ...seated(-18), r: [12, 14] }], w: 'none', props: SEAT.slice(0, 2) },
  revhyper: { k: [{ h: [92, 88], l: 90, f: [94, 143], a: [156, 106], t: 60 }, { h: [92, 88], l: 90, f: [28, 90], a: [156, 106], t: 200 }], arc: 'l', w: 'none', props: [['box', 92, 97, 66, 7], ['line', 104, 104, 104, FLOOR], ['line', 146, 104, 146, FLOOR]] },
  superman: { k: [{ h: [92, 141], l: 90, f: [28, 143], r: [40, 2], t: 180 }, { h: [92, 141], l: 74, f: [30, 130], r: [40, -8], t: 180 }], w: 'none' },
  // Carries and power
  carry: { k: [{ h: [100, 82], l: 2, f: [116, 145], f2: [80, 141], r: [2, 42] }, { h: [100, 82], l: 2, f: [80, 141], f2: [116, 145], r: [2, 42] }], secs: 1.8 },
  overcarry: { k: [{ h: [100, 82], l: 0, f: [116, 145], f2: [80, 141], r: [2, -42] }, { h: [100, 82], l: 0, f: [80, 141], f2: [116, 145], r: [2, -42] }], secs: 1.8 },
  sled: { k: [{ h: [78, 100], l: 56, f: [84, 145], f2: [30, 138], a: [142, 84] }, { h: [78, 100], l: 56, f: [30, 138], f2: [84, 145], a: [142, 84] }], w: 'none', secs: 1.6, props: [['box', 136, 134, 54, 10], ['line', 146, 134, 146, 66, 5], ['line', 178, 134, 178, 104, 5]] },
  jump: { k: [{ h: [58, 112], l: 42, f: [68, 145], r: [-22, 34] }, { h: [100, 62], l: 6, f: [106, 108], r: [38, -8], t: 0 }, { h: [136, 60], l: 0, f: [138, 123], r: [8, 42] }], w: 'none', secs: 2.4, props: [['box', 114, 127, 56, 21]] },
  slam: { k: [{ h: [98, 81], l: -4, f: [100, 145], r: [8, -42] }, { h: [84, 104], l: 58, f: [100, 145], r: [14, 40] }], arc: 'a', secs: 1.8 },
  ropes: { k: [{ h: [80, 98], l: 30, f: [96, 145], f2: [84, 145], r: [30, -2], r2: [28, 30] }, { h: [80, 98], l: 30, f: [96, 145], f2: [84, 145], r: [28, 30], r2: [30, -2] }], w: 'none', secs: 0.9 },
  thruster: { k: [{ h: [87, 114], l: 18, f: [100, 145], r: [10, 2] }, { ...STAND, r: [3, -42] }] },
};

/** Close relatives: the same idea with a different start, angle or prop. */
Object.assign(MOVES, {
  boxsquat: { ...MOVES.squat, props: [['box', 52, 122, 40, 26]] },
  toeraise: { k: [{ h: [92, 82], l: -4, f: [104, 144] }, { h: [92, 82], l: -4, f: [104, 144], t: -38 }], w: 'none', props: [['line', 78, FLOOR, 78, 20, 6]] },
  legpresscalf: { ...MOVES.legpress, k: [{ h: [70, 118], l: -50, f: [116, 80], a: [76, 106], t: -88 }, { h: [70, 118], l: -50, f: [116, 80], a: [76, 106], t: -34 }] },
  legin: { ...MOVES.sideleg, k: [{ h: [100, 81], f: [140, 135], f2: [91, 145], a: [122, 81] }, { h: [100, 81], f: [96, 142], f2: [91, 145], a: [122, 81] }] },
  seattwist: { v: 'f', seat: true, k: [{ h: [100, 108], w: 12, a: [74, 92], a2: [66, 94] }, { h: [100, 108], w: 12, a: [134, 94], a2: [126, 92] }], w: 'hand' },
  clean: { k: [{ h: [79, 110], l: 53, f: [100, 145], a: [111, 126] }, { h: [100, 78], l: -4, f: [100, 142], a: [102, 77], t: 14 }, { h: [89, 102], l: 14, f: [100, 145], a: [110, 62] }], disc: 20, secs: 2.8 },
  burpee: { k: [{ h: [72, 81], l: 0, f: [72, 145], a: [75, -3] }, { h: [74, 112], l: 66, f: [72, 145], a: [118, 134], t: 0 }, { ...PLANKT }], w: 'none', secs: 3.4 },
  heelcurl: { k: [{ h: [90, 127], l: -104, n: -90, f: [150, 143], a: [90, 144], t: -50 }, { h: [87, 117], l: -120, n: -92, f: [126, 143], a: [86, 144], t: -50 }], w: 'none' },
  extrot: { v: 'f', k: [{ h: [100, 81], f: [109, 145], a: [98, 66], a2: [78, 81] }, { h: [100, 81], f: [109, 145], a: [138, 62], a2: [78, 81] }], w: 'hand', c: [10, 62] },
  yraise: { ...MOVES.rearfly, k: [{ h: [100, 86], a: [106, 126] }, { h: [100, 86], a: [142, 53] }] },
  baycurl: { ...MOVES.curl, c: [12, 140], k: [{ h: [100, 81], l: 4, f: [100, 145], r: [-14, 40] }, { h: [100, 81], l: 4, f: [100, 145], r: [10, 8] }] },
  vup: { k: [{ h: [98, 140], l: -90, f: [162, 138], r: [-42, -4], t: -10 }, { h: [98, 140], l: -36, f: [146, 98], r: [36, -8], t: -60 }], arc: 'l', w: 'none' },
  kneepushup: { ...MOVES.pushup, k: [{ h: [98, 117], l: 69.5, f: [46, 132], a: [140, 146], t: 200 }, { h: [95, 124], l: 98, f: [46, 131], a: [140, 146], t: 200 }] },
} satisfies Record<string, Move>);
MOVES.hinge.c = [12, 140]; MOVES.overheadext.c = [12, 116];

/** Pictures for the exercises that were here before the pictures were. */
const BY_ID: Record<string, string> = Object.fromEntries(Object.entries({
  bench: 'bench dbbench smithbench', floorpress: 'bandfloorpress', machinepress: 'chestpress', incline: 'incdb incbar', standpress: 'lmpress bandpress bandincpress bandpallof',
  fly: 'cablefly bandfly', pecdeck: 'pecdeck', revpec: 'revpec', lyingfly: 'dbfly squeezefly', pushup: 'bandpushup pushup feetuppushup closepushup', kneepushup: 'kneepushup', legpresscalf: 'calfpress', heelcurl: 'slidercurl', halo: 'kbhalo', dip: 'dip', pike: 'pikepushup',
  pullup: 'pullup assistpull', pulldown: 'pulldown cablepulldown bandpulldown', straightarm: 'bandpullover', latpull: 'bandlatpull', chestrow: 'csrow', seatedrow: 'cablerow rowmachine bandrow', seatedohp: 'dbohp shoulderpress',
  curl: 'dbcurl ezcurl cablecurl bandcurl', preacher: 'preachercurl', pushdown: 'pushdown bandpushdown', overheadext: 'dbtriceps bandtriceps', skull: 'skull', facepull: 'facepull bandfacepull',
  goblet: 'gobletsquat bandsquat tke bwsquat', legpress: 'legpress', hack: 'hacksquat', bss: 'bss', wallsit: 'wallsit', deadlift: 'deadlift trapdl', seatedcurl: 'legcurlm', bridge: 'dbbridge bandbridge bridge', kickback: 'cablekick',
  goodmorning: 'bandgm', superman: 'superman', calfpress: 'bandcalf', seatcrunch: 'abmachine', hangraise: 'legraise', deadbug: 'deadbug banddeadbug',
}).flatMap(([m, ids]) => ids.split(' ').map((id) => [id, m])));
const BY_PATTERN: Record<Pattern, string> = {
  hpush: 'bench', ipush: 'incline', vpush: 'ohp', fly: 'fly', hpull: 'seatedrow', vpull: 'pulldown', lateral: 'lateral', reardelt: 'facepull', curl: 'curl', triceps: 'pushdown', grip: 'wrist',
  squat: 'squat', hinge: 'hinge', lunge: 'lunge', legext: 'legext', legcurl: 'lyingcurl', glute: 'thrust', calf: 'calf', abs: 'crunch', carry: 'carry', backext: 'backext',
  shrug: 'shrug', adduct: 'adduct', abduct: 'sideleg', side: 'sidebend', power: 'swing',
};
export function moveFor(e: Exercise): string {
  if (e.move && MOVES[e.move]) return e.move;
  if (BY_ID[e.id]) return BY_ID[e.id];
  const p = e.pattern, k = e.kind;
  if (p === 'hpush') return k === 'machine' ? 'machinepress' : k === 'bodyweight' ? 'pushup' : k === 'band' ? 'standpress' : 'bench';
  if (p === 'ipush') return k === 'machine' ? 'machinepress' : k === 'bodyweight' ? 'pushup' : k === 'band' ? 'standpress' : 'incline';
  if (p === 'hpull') return k === 'machine' ? 'seatedrow' : k === 'dumbbell' && e.sides ? 'onearmrow' : k === 'bodyweight' ? 'invrow' : 'bentrow';
  if (p === 'vpull') return k === 'bodyweight' ? 'pullup' : 'pulldown';
  if (p === 'squat') return k === 'barbell' ? 'squat' : 'goblet';
  if (p === 'reardelt') return k === 'dumbbell' ? 'rearfly' : k === 'machine' ? 'facepull' : 'pullapart';
  if (p === 'glute') return k === 'band' || k === 'bodyweight' ? 'bridge' : 'thrust';
  if (p === 'triceps') return k === 'machine' ? 'pushdown' : k === 'bodyweight' ? 'pushup' : 'overheadext';
  if (p === 'abs') return k === 'time' ? 'plank' : k === 'machine' ? 'cablecrunch' : 'crunch';
  return BY_PATTERN[p] ?? 'squat';
}

// ───────────── Working it out
export type Shape =
  | { k: 'line'; x1: number; y1: number; x2: number; y2: number; w: number; c: Ink; far?: boolean }
  | { k: 'dot'; x: number; y: number; r: number; c: Ink; far?: boolean; ring?: number };
export type Ink = 'edge' | 'body' | 'hot' | 'kit' | 'steel' | 'plate' | 'band' | 'floor';
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const at = (p: P, q: P, d: number, off = 0, w = 0): P => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1; return [p[0] + dx * d + (-dy / L) * off * w, p[1] + dy * d + (dx / L) * off * w]; };
/** Finds the elbow or knee. Returns [joint, end], with the end pulled in if it was out of reach. */
function reach(a: P, b: P, l1: number, l2: number, sign: number): [P, P] {
  const dx = b[0] - a[0], dy = b[1] - a[1], D = Math.hypot(dx, dy) || 0.01, d = Math.min(D, l1 + l2 - 0.2), ux = dx / D, uy = dy / D;
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), up = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  return [[a[0] + ux * along - uy * up * sign, a[1] + uy * along + ux * up * sign], [a[0] + ux * d, a[1] + uy * d]];
}
const ang = (a: P, b: P) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const turn = (a: number, b: number, t: number) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * t; };

interface Fig { hip: [P, P]; sh: [P, P]; el: [P, P]; hand: [P, P]; knee: [P, P]; foot: [P, P]; head: P; toe: [P, P]; mid: P }
export type Joint = 'el' | 'hand' | 'knee' | 'hip' | 'sh' | 'foot' | 'mid' | 'head'
function solve(m: Move, p: Pose): Fig {
  const front = m.v === 'f' || m.v === 'e';
  const l = ((p.l ?? 0) * Math.PI) / 180, dir: P = [Math.sin(l), -Math.cos(l)];
  const top: P = [p.h[0] + dir[0] * TORSO, p.h[1] + dir[1] * TORSO];
  const n = ((p.n ?? p.l ?? 0) * Math.PI) / 180;
  const head: P = m.v === 'e' ? [p.h[0], p.h[1]] : [top[0] + Math.sin(n) * 15, top[1] - Math.cos(n) * 15];
  const lift = p.s ?? 0;
  const mid: P = [(p.h[0] + top[0]) / 2 + dir[1] * (p.b ?? 0), (p.h[1] + top[1]) / 2 - dir[0] * (p.b ?? 0)];
  if (!front) {
    const a: P = p.a ?? [top[0] + (p.r?.[0] ?? 2), top[1] + (p.r?.[1] ?? 42)], a2: P = p.a2 ?? (p.r2 ? [top[0] + p.r2[0], top[1] + p.r2[1]] : a);
    const f = p.f ?? [p.h[0], 145], f2 = p.f2 ?? f;
    const [el, hand] = reach(top, a, UP, FORE, m.e ?? 1), [el2, hand2] = reach(top, a2, UP, FORE, m.e ?? 1);
    const [knee, foot] = reach(p.h, f as P, THIGH, SHIN, m.kn ?? -1), [knee2, foot2] = reach(p.h, f2 as P, THIGH, SHIN, m.kn ?? -1);
    const toe = (q: P, t: number): P => [q[0] + Math.cos(t) * 10, q[1] + Math.sin(t) * 10 + (t ? 0 : 1.5)];
    const T = ((p.t ?? 0) * Math.PI) / 180;
    return { hip: [p.h, p.h], sh: [top, top], el: [el, el2], hand: [hand, hand2], knee: [knee, knee2], foot: [foot, foot2], head, toe: [toe(foot, T), toe(foot2, p.f2 ? 0.35 : T)], mid };
  }
  const side = (s: 1 | -1) => {
    const sh: P = m.v === 'e' ? [p.h[0] + 15 * s, p.h[1]] : [top[0] + Math.cos(l) * 14 * s, top[1] + Math.sin(l) * 14 * s - lift + 2];
    const hip: P = [p.h[0] + 7.5 * s, p.h[1]];
    const a: P = s === 1 ? p.a! : p.a2 ?? [2 * p.h[0] - p.a![0], p.a![1]];
    const pick = (o: P, e: P, l1: number, l2: number) => { const u = reach(o, e, l1, l2, 1), v = reach(o, e, l1, l2, -1); return (u[0][0] - v[0][0]) * s > 0 ? u : v; };
    const [el, hand] = pick(sh, a, UP, FORE);
    if (m.seat) { const k: P = [p.h[0] + (p.w ?? 12) * s, p.h[1] + 6]; return { sh, hip, el, hand, knee: k, foot: [k[0], k[1] + 30] as P }; }
    const f: P = s === 1 ? p.f ?? [109, 145] : p.f2 ?? [2 * p.h[0] - (p.f?.[0] ?? 109), p.f?.[1] ?? 145];
    if (p.kx !== undefined) return { sh, hip, el, hand, knee: [(hip[0] + f[0]) / 2 + p.kx * s, (hip[1] + f[1]) / 2 - 2] as P, foot: f };
    const [knee, foot] = pick(hip, f, THIGH, SHIN);
    return { sh, hip, el, hand, knee, foot };
  };
  const R = side(1), L = side(-1);
  const toe = (q: P, s: number): P => [q[0] + 4 * s, q[1] + 3];
  return { hip: [R.hip, L.hip], sh: [R.sh, L.sh], el: [R.el, L.el], hand: [R.hand, L.hand], knee: [R.knee, L.knee], foot: [R.foot, L.foot], head, toe: [toe(R.foot, 1), toe(L.foot, -1)], mid };
}
const mixP = (a: P, b: P, t: number): P => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
function mixPose(a: Pose, b: Pose, t: number): Pose {
  const num = (k: 'l' | 't' | 'n' | 's' | 'w' | 'b' | 'kx') => (a[k] === undefined && b[k] === undefined ? undefined : lerp(a[k] ?? (k === 'n' ? a.l ?? 0 : 0), b[k] ?? (k === 'n' ? b.l ?? 0 : 0), t));
  const pt = (k: 'a' | 'r' | 'a2' | 'r2' | 'f' | 'f2') => { const x = a[k] ?? (k === 'f2' ? a.f : k === 'a2' ? a.a : undefined), y = b[k] ?? (k === 'f2' ? b.f : k === 'a2' ? b.a : undefined); return a[k] || b[k] ? (x && y ? mixP(x, y, t) : x ?? y) : undefined; };
  return { h: mixP(a.h, b.h, t), l: num('l'), t: num('t'), n: num('n'), s: num('s'), w: num('w'), b: num('b'), kx: num('kx'), a: pt('a'), r: pt('r'), a2: a.a2 || b.a2 ? pt('a2') : undefined, r2: pt('r2'), f: pt('f'), f2: a.f2 || b.f2 ? pt('f2') : undefined };
}
/** The figure at a moment: t runs 0 to 1 from the first pose to the last. */
function figure(m: Move, t: number): Fig {
  const n = m.k.length - 1, i = Math.min(n - 1, Math.floor(t * n)), u = t * n - i, A = m.k[i], B = m.k[i + 1];
  const g = solve(m, mixPose(A, B, u));
  if (!m.arc) return g;
  const a = solve(m, A), b = solve(m, B);
  const swing = (o: 'sh' | 'hip', j: 'el' | 'knee', e: 'hand' | 'foot', l1: number, l2: number) => {
    for (const s of [0, 1] as const) {
      const p = g[o][s], up = turn(ang(a[o][s], a[j][s]), ang(b[o][s], b[j][s]), u), lo = turn(ang(a[j][s], a[e][s]), ang(b[j][s], b[e][s]), u);
      g[j][s] = [p[0] + Math.cos(up) * l1, p[1] + Math.sin(up) * l1];
      const was = g[e][s]; g[e][s] = [g[j][s][0] + Math.cos(lo) * l2, g[j][s][1] + Math.sin(lo) * l2];
      if (e === 'foot') g.toe[s] = [g.toe[s][0] + g[e][s][0] - was[0], g.toe[s][1] + g[e][s][1] - was[1]];
    }
  };
  if (m.arc.includes('a')) swing('sh', 'el', 'hand', UP, FORE);
  if (m.arc.includes('l')) swing('hip', 'knee', 'foot', THIGH, SHIN);
  return g;
}

export const movePeriod = (id: string) => MOVES[id]?.secs ?? 3;
/** Where one joint is, for the ring that says "watch this". */
export function jointAt(id: string, t: number, j: Joint, not?: Partial<Move>): P { const g = figure({ ...MOVES[id], ...not }, t), v = g[j]; return (typeof v[0] === 'number' ? v : v[0]) as P; }

export function frame(e: Exercise, t: number, id = moveFor(e), not?: Partial<Move>): Shape[] {
  const m: Move = { ...(MOVES[id] ?? MOVES.squat), ...not }, g = figure(m, t), front = !!m.v, out: Shape[] = [];
  const hot = new Set<Muscle>(e.primary);
  const line = (a: P, b: P, w: number, c: Ink, far?: boolean) => out.push({ k: 'line', x1: a[0], y1: a[1], x2: b[0], y2: b[1], w, c, far });
  const dot = (p: P, r: number, c: Ink, far?: boolean, ring?: number) => out.push({ k: 'dot', x: p[0], y: p[1], r, c, far, ring });
  line([4, FLOOR + 1.5], [196, FLOOR + 1.5], 3, 'floor');
  for (const p of m.props ?? []) {
    if (p[0] === 'box') line([p[1] + p[4] / 2, p[2] + p[4] / 2], [p[1] + p[3] - p[4] / 2, p[2] + p[4] / 2], p[4], 'kit');
    else if (p[0] === 'line') line([p[1], p[2]], [p[3], p[4]], p[5] ?? 3.5, 'kit'); else dot([p[1], p[2]], p[3], 'kit');
  }
  if (m.v === 'e') { line([78, g.sh[0][1] + 13], [122, g.sh[0][1] + 13], 7, 'kit'); line([100, g.sh[0][1] + 13], [100, FLOOR], 5, 'kit'); }
  if (m.seat) { line([84, 119], [116, 119], 7, 'kit'); line([100, 119], [100, FLOOR], 4, 'kit'); }
  if (id === 'hack') { const s = g.sh[0], h = g.hip[0]; line(at(s, h, -0.1, 1, -11), at(s, h, 1.1, 1, -11), 7, 'kit'); }
  if (id === 'legpress') { const f = g.foot[0]; line([f[0] + 2, f[1] - 18], [f[0] + 20, f[1] + 8], 6, 'kit'); }

  // Weights that sit behind the body
  let barY: number | null = null;
  const w = m.w ?? 'hand', kind = e.kind, hand = g.hand[0], sh = g.sh[0], needs = e.needs[0] ?? [];
  const where: P = w === 'back' ? at(sh, g.hip[0], 0.02, 1, 7) : w === 'front' ? [sh[0] + 9, sh[1]] : w === 'hip' ? at(g.hip[0], sh, 0.02, 1, 11) : w === 'pad' ? sh : hand;
  const cables = kind === 'machine' && w !== 'none' && w !== 'pad';
  if (needs.includes('smith') && !front) line([where[0], -16], [where[0], FLOOR], 2, 'steel');
  const onPads = kind === 'machine' && ['calf', 'shrug'].includes(id) && !e.needs.flat().includes('cable');
  if (onPads) { const q = g.sh; if (front) barY = q[0][1]; else line([q[0][0] - 14, q[0][1] - 8], [q[0][0] + 14, q[0][1] - 8], 7, 'kit'); }
  if (cables && !onPads) {
    const c = m.c ?? (front ? [190, 146] : [182, 146]) as P, rope = e.needs.flat().some((n) => ['cable', 'crossover', 'latpulldown', 'cablerow'].includes(n));
    line([c[0], c[1]], hand, rope ? 1.6 : 4.5, rope ? 'steel' : 'kit'); dot(c, 4, 'kit');
    if (front && w === 'both') { line([200 - c[0], c[1]], g.hand[1], 1.6, 'steel'); dot([200 - c[0], c[1]], 4, 'kit'); }
  }

  // Far limbs first, then the body, then near limbs
  const limb = (i: 0 | 1) => {
    const far = !front && i === 1;
    if (m.v !== 'e') {
      if (!front && !far) { line(g.hip[i], g.knee[i], 14, 'edge'); line(g.knee[i], at(g.knee[i], g.foot[i], 0.86), 12, 'edge'); }
      const F = m.kn ?? -1, legs = m.seat;
      line(g.hip[i], g.knee[i], 11, 'body', far); line(g.knee[i], g.foot[i], 9, 'body', far); line(g.foot[i], g.toe[i], 6, 'body', far);
      if (!far) {
        const T = g.hip[i], K = g.knee[i], A = g.foot[i], s = front ? (i === 0 ? 1 : -1) : 1;
        if (hot.has('quads')) line(at(T, K, 0.18, F, front ? 0 : 2.4), at(T, K, 0.86, F, front ? 0 : 2.4), front ? 8 : 6, 'hot');
        if (hot.has('hamstrings')) line(at(T, K, 0.2, -F, front ? 0 : 2.4), at(T, K, 0.86, -F, front ? 0 : 2.4), 6, 'hot');
        if (hot.has('adductors')) line(at(T, K, 0.12, s, front ? 3 : 0), at(T, K, 0.7, s, front ? 3 : 0), 5, 'hot');
        if (hot.has('calves') && !legs) line(at(K, A, 0.14, -F, front ? 0 : 2), at(K, A, 0.55, -F, front ? 0 : 2), 6, 'hot');
      }
    }
  };
  const arm = (i: 0 | 1) => {
    const far = !front && i === 1, E = m.e ?? 1, S = g.sh[i], L = g.el[i], H = g.hand[i];
    if (!far) { line(at(S, L, 0.12), L, 11.5, 'edge'); line(L, H, 10, 'edge'); }
    line(S, L, 8.5, 'body', far); line(L, H, 7, 'body', far); dot(H, 4, 'body', far);
    if (far) return;
    if (hot.has('biceps')) line(at(S, L, 0.25, -E, front ? 0 : 1.6), at(S, L, 0.88, -E, front ? 0 : 1.6), 5, 'hot');
    if (hot.has('triceps')) line(at(S, L, 0.2, E, front ? 0 : 1.6), at(S, L, 0.85, E, front ? 0 : 1.6), 5, 'hot');
    if (hot.has('forearms')) line(at(L, H, 0.08), at(L, H, 0.7), 5, 'hot');
    if (hot.has('shoulders')) dot(S, 6.2, 'hot'); if (hot.has('reardelts')) dot(front ? S : at(S, g.hip[0], 0.03, 1, 3), 5, 'hot');
  };
  const T0: P = front ? [(g.hip[0][0] + g.hip[1][0]) / 2, g.hip[0][1]] : g.hip[0], S0: P = front ? [(g.sh[0][0] + g.sh[1][0]) / 2, (g.sh[0][1] + g.sh[1][1]) / 2] : g.sh[0];
  if (!front) { arm(1); limb(1); }
  limb(0); if (front) limb(1);
  if (m.v === 'e') { line(g.sh[0], g.sh[1], 20, 'body'); if (['chest', 'upperback', 'lats', 'traps'].some((x) => hot.has(x as Muscle))) line([g.sh[1][0] + 4, g.sh[0][1] - (hot.has('chest') ? 4 : 5)], [g.sh[0][0] - 4, g.sh[0][1] - (hot.has('chest') ? 4 : 5)], 7, 'hot'); dot([100, g.sh[0][1] + 1], 9.5, 'body'); }
  else {
    if (front) { line(g.sh[0], g.sh[1], 11, 'body'); line(g.hip[0], g.hip[1], 10, 'body'); line(S0, T0, 24, 'body'); } else { line(T0, g.mid, 15.5, 'body'); line(g.mid, S0, 15.5, 'body'); }
    line(S0, at(S0, g.head, 0.8), 7, 'body'); dot(g.head, 9, 'body');
    // Working muscles on the trunk: front of the body one side of the line, back of it the other.
    const on = (a: number, b: number, off: number, width: number) => line(at(T0, S0, a, 1, off), at(T0, S0, b, 1, off), width, 'hot');
    if (front) {
      const pair = (a: number, b: number, off: number, width: number) => { on(a, b, off, width); on(a, b, -off, width); };
      if (hot.has('chest')) pair(0.78, 0.88, 6, 10); if (hot.has('traps')) line(at(g.sh[1], g.sh[0], 0.25), at(g.sh[1], g.sh[0], 0.75), 5, 'hot');
      if (hot.has('lats')) pair(0.42, 0.72, 9, 7); if (hot.has('upperback')) pair(0.7, 0.92, 6, 8); if (hot.has('abs')) on(0.15, 0.6, 0, 9); if (hot.has('obliques')) pair(0.12, 0.45, 9, 6);
      if (hot.has('glutes')) { dot(g.hip[0], 6, 'hot'); dot(g.hip[1], 6, 'hot'); }
    } else {
      if (hot.has('chest')) on(0.68, 0.92, 4, 7); if (hot.has('abs')) on(0.12, 0.58, 4.2, 6); if (hot.has('obliques')) on(0.12, 0.5, 0, 7);
      if (hot.has('upperback')) on(0.68, 0.94, -4, 7); if (hot.has('lats')) on(0.4, 0.74, -3.6, 7); if (hot.has('lowerback')) on(0.08, 0.36, -4.2, 6);
      if (hot.has('traps')) on(0.92, 1.12, -2, 6); if (hot.has('glutes')) dot(at(T0, S0, -0.02, 1, -4), 7, 'hot');
    }
  }
  // Bands, bars and dumbbells in front of the body
  const barAcross = (y: number, r: number) => { line([38, y], [162, y], 3.2, 'steel'); for (const x of [48, 152]) { line([x, y - r], [x, y + r], 7, 'plate'); line([x < 100 ? x + 7 : x - 7, y - r * 0.7], [x < 100 ? x + 7 : x - 7, y + r * 0.7], 5, 'plate'); } };
  if (kind === 'band') {
    const ends = front ? g.hand : [where];
    if (e.anchor && ['lyingcurl', 'legext', 'kickback'].includes(id)) { const q: P = id === 'lyingcurl' ? [6, 122] : [186, 132]; line(q, id === 'kickback' ? g.foot[1] : g.foot[0], 3, 'band'); dot(q, 4, 'kit'); }
    else if (e.anchor) { const c = (m.c ?? [186, 40]) as P; ends.forEach((h, i) => { const q: P = i ? [200 - c[0], c[1]] : c; line(q, h, 3, 'band'); dot(q, 4, 'kit'); }); }
    else if (id === 'pullapart' || id === 'latpull') line(g.hand[0], g.hand[1], 3.4, 'band');
    else if (id === 'pushup' || id === 'floorpress') line(at(g.sh[0], g.hip[0], 0.1, 1, id === 'pushup' ? 8 : 7), g.hand[0], 3, 'band');
    else if (id === 'bridge') line(at(g.hip[0], g.sh[0], 0.05, 1, 9), [g.foot[0][0], FLOOR], 3, 'band');
    else if (['sideleg', 'cossack', 'abduct'].includes(id)) { line(g.foot[0], [100, g.sh[0][1] + 24], 3, 'band'); line(g.foot[1], [100, g.sh[0][1] + 24], 3, 'band'); }
    else if (id === 'standpress') { line(at(g.sh[0], g.hip[0], 0.12, 1, -8), hand, 3, 'band'); }
    else if (id === 'seatedrow' || id === 'kickback' || id === 'legext' || id === 'lyingcurl') { const q: P = id === 'seatedrow' ? [g.foot[0][0] + 6, g.foot[0][1] - 4] : [g.foot[1][0], g.foot[1][1]]; line(q, id === 'seatedrow' ? hand : g.foot[0], 3, 'band'); }
    else if (['pulldown', 'straightarm', 'overheadext', 'facepull'].includes(id) && id !== 'overheadext') line(g.hand[0], [g.hand[0][0] + 26, g.hand[0][1] - 4], 3, 'band');
    else ends.forEach((h, i) => line([front ? g.foot[i][0] : g.foot[0][0] + 3, Math.min(FLOOR - 1, g.foot[i % 2][1] + 3)], h, 3, 'band'));
  }
  if (needs.includes('dipbelt')) { const h: P = front ? T0 : g.hip[0]; line(h, [h[0], h[1] + 22], 1.8, 'steel'); dot([h[0], h[1] + 28], 9, 'plate', false, 3); }
  if (kind === 'barbell' && w !== 'none') { if (front) barAcross(g.hand[0][1], 17); else { const r = m.disc ?? 15; dot(where, r, 'plate', false, 3.4); dot(where, 2.6, 'steel'); } }
  if ((kind === 'dumbbell' || (kind === 'time' && needs.length > 0)) && w !== 'none') {
    const kb = needs[0] === 'kettlebells', ball = needs[0] === 'medball' || needs[0] === 'sandbag';
    const one = (h: P) => { if (ball) dot(h, 9, 'plate', false, 3); else if (kb) { dot([h[0], h[1] + 9], 7.5, 'plate'); line([h[0] - 4, h[1] + 3], [h[0] + 4, h[1] + 3], 2.6, 'steel'); } else if (front) { line([h[0] - 7, h[1]], [h[0] + 7, h[1]], 3, 'steel'); line([h[0] - 7, h[1] - 3], [h[0] - 7, h[1] + 3], 5.5, 'plate'); line([h[0] + 7, h[1] - 3], [h[0] + 7, h[1] + 3], 5.5, 'plate'); } else dot(h, 7.2, 'plate', false, 3); };
    if (w === 'hip') one(where); else { one(hand); if (front && w === 'both') one(g.hand[1]); else if (front && !['twist', 'sidebend', 'halo'].includes(id)) one(g.hand[1]); }
  }
  if (kind === 'bodyweight' && ['slam', 'twist'].includes(id)) dot(hand, 9, 'plate', false, 3);
  if (id === 'rollout') dot([hand[0], hand[1] + 4], 9, 'plate', false, 3);
  if (id === 'ropes') for (const i of [0, 1] as const) { const h = g.hand[i], mid: P = [146, 112 + (h[1] - 80) * 0.7]; line(h, mid, 4, 'plate', i === 1); line(mid, [192, 144], 4, 'plate', i === 1); }
  if (cables && !front && !onPads) dot(where, 4.6, 'steel');
  arm(0); if (front) arm(1);
  if (barY !== null) { line([82, barY - 8], [90, barY - 8], 8, 'kit'); line([110, barY - 8], [118, barY - 8], 8, 'kit'); }
  return out;
}

/** How far the drawing misses what the pose asked for: used by the tests to catch impossible poses. */
export function misses(id: string, not?: Partial<Move>): number {
  const m: Move = { ...MOVES[id], ...not }; let worst = 0;
  for (const p of m.k) {
    const g = solve(m, p), chk = (want: P | undefined, got: P) => { if (want) worst = Math.max(worst, Math.hypot(want[0] - got[0], want[1] - got[1])); };
    chk(p.a, g.hand[0]); chk(p.f, m.seat ? (p.f ?? g.foot[0]) : g.foot[0]);
    if (p.r && !m.v) chk([g.sh[0][0] + p.r[0], g.sh[0][1] + p.r[1]], g.hand[0]);
    if (!m.seat && p.f2) chk(p.f2, g.foot[1]); if (p.a2) chk(p.a2, g.hand[1]);
  }
  return worst;
}
