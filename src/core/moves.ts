import { belly, oval, outline, SHAPE, shoe, smooth } from './body';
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
  /** Far foot's angle. */
  t2?: number;
  /** Foot angle, head angle (if not in line with the back), shoulder lift, knee spread when seated. */
  t?: number; n?: number; s?: number; w?: number;
  /** Back rounding (+) or arching (-), and how far knees sit outside (+) or inside (-) a straight leg from the front. */
  b?: number; kx?: number;
  /** Exactly where a knee is, for legs that point towards you. */
  q?: P; q2?: P;
}
export type Prop = ['line', number, number, number, number, number?] | ['box', number, number, number, number] | ['dot', number, number, number];
export interface Move {
  camera?: { name: 'Head end' | 'Front' | 'Rear'; grip: number; converge?: boolean };
  v?: 'f' | 'e'; // front, or from the head end of a bench
  k: Pose[];
  /** The far elbow or knee, when it bends the other way. */
  e2?: 1 | -1; kn2?: 1 | -1;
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
  /** Seen from above, lying on a mat. */
  top?: boolean;
  /** A strap or towel from the near hand to the near foot. */
  strap?: boolean;
}
const FLOOR = 148, UP = 22, FORE = 21, THIGH = 33, SHIN = 32, TORSO = 42;
const bench = (x: number, y: number, w: number): Prop[] => [['box', x, y, w, 7], ['line', x + 10, y + 7, x + 10, FLOOR], ['line', x + w - 10, y + 7, x + w - 10, FLOOR]];
const STAND: Pose = { h: [100, 81], f: [100, 145] };
const seated = (l = -6, x = 80): Pose => ({ h: [x, 110], l, f: [x + 34, 145] });
const SEAT: Prop[] = [['box', 62, 118, 36, 7], ['line', 78, 125, 78, FLOOR], ['line', 64, 116, 58, 66, 7]];
const LIE: Pose = { h: [94, 104], l: -90, f: [124, 145] };
const FLAT = bench(26, 113, 82);
const PLANKT: Pose = { h: [98, 117], l: 69.5, f: [36, 141], a: [140, 146], t: 60 };

/** Stretches and yoga poses add themselves here, so the same figure can draw them. */
export const EXTRA: Record<string, Move> = {};
const find = (id: string): Move | undefined => MOVES[id] ?? EXTRA[id];
const rowSeat: Prop[] = [...SEAT.slice(0, 2), ['line', 100, 72, 98, 93, 7], ['line', 100, 91, 133, 143]];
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
  bridge: { k: [{ h: [92, 139], l: -90, f: [128, 145], a: [93, 143] }, { h: [87, 117], l: -120, n: -92, f: [128, 145], a: [93, 143] }], w: 'none' },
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
  lowfly: { v: 'f', k: [{ ...STAND, f: [111, 145], a: [146, 67] }, { ...STAND, f: [111, 145], a: [104, 35] }], w: 'both', c: [190, 144] },
  highfly: { v: 'f', k: [{ ...STAND, f: [111, 145], a: [153, 28] }, { ...STAND, f: [111, 145], a: [105, 76] }], w: 'both', c: [190, 4] },
  flyone: { v: 'f', k: [{ ...STAND, f: [111, 145], a: [155, 45], a2: [85, 79] }, { ...STAND, f: [111, 145], a: [98, 48], a2: [85, 79] }], c: [190, 44] },
  cablerear: { v: 'f', k: [{ ...STAND, f: [111, 145], a: [103, 45] }, { ...STAND, f: [111, 145], a: [155, 42] }], w: 'both', c: [10, 41] },
  rearone: { v: 'f', k: [{ ...STAND, f: [111, 145], a: [94, 45], a2: [85, 79] }, { ...STAND, f: [111, 145], a: [155, 42], a2: [85, 79] }], c: [10, 41] },
  pressup: { k: [{ ...seated(-15), a: [85, 75] }, { ...seated(-15), a: [106, 49] }], props: [...SEAT.slice(0, 2), ['line', 67, 116, 54, 66, 7]], c: [128, 100] },
  pressdown: { k: [{ ...seated(), a: [89, 82] }, { ...seated(), a: [110, 94] }], props: SEAT, c: [123, 40] },
  converge: { v: 'f', seat: true, k: [{ h: [100, 108], a: [134, 80] }, { h: [100, 108], a: [109, 75] }], w: 'both', c: [159, 29] },
  convergeone: { v: 'f', seat: true, k: [{ h: [100, 108], a: [134, 80], a2: [66, 80] }, { h: [100, 108], a: [109, 75], a2: [66, 80] }], w: 'both', c: [159, 29] },
  lowrow: { k: [{ ...seated(10), a: [122, 94] }, { ...seated(10), a: [95, 97] }], c: [157, 138], props: rowSeat },
  highrow: { k: [{ ...seated(10), a: [121, 44] }, { ...seated(10), a: [98, 88] }], c: [165, 66], props: rowSeat },
  horizontalpress: { k: [{ ...seated(-12), f: [114, 107], a: [81, 109], t: -80 }, { ...seated(-12), f: [144, 107], a: [81, 109], t: -80 }], w: 'none', props: [...SEAT, ['line', 95, 135, 166, 135]] },
  standingcurl: { k: [{ ...STAND, a: [135, 61], f: [97, 145], f2: [103, 145] }, { ...STAND, a: [135, 61], f: [69, 107], f2: [103, 145], t: 58 }], arc: 'l', w: 'none', props: [['line', 136, 61, 136, FLOOR, 5]] },
  kneelingcurl: { k: [{ h: [90, 80], l: 25, a: [144, 62], f: [89, 144], f2: [60, 113], t2: 45 }, { h: [90, 80], l: 25, a: [144, 62], f: [60, 101], f2: [60, 113], t: 70, t2: 45 }], arc: 'l', w: 'none', props: [['line', 61, 122, 92, 122, 8], ['line', 78, 122, 78, FLOOR], ['line', 144, 62, 144, FLOOR, 5], ['line', 111, 67, 144, 67, 6]] },
  machinepress: { k: [{ ...seated(-6), a: [90, 82] }, { ...seated(-6), a: [118, 76] }], props: SEAT, c: [104, 6] },
  standpress: { k: [{ h: [96, 82], l: 4, f: [112, 145], f2: [80, 143], a: [110, 58] }, { h: [98, 82], l: 8, f: [112, 145], f2: [80, 143], a: [146, 46] }], c: [14, 50] },
  fly: { v: 'f', k: [{ h: [100, 81], f: [111, 145], a: [155, 44] }, { h: [100, 81], f: [111, 145], a: [107, 48] }], w: 'both', c: [190, 45] },
  pecdeck: { v: 'f', seat: true, k: [{ h: [100, 108], w: 14, a: [155, 71] }, { h: [100, 108], w: 14, a: [107, 93] }], w: 'none' },
  revpec: { v: 'f', seat: true, k: [{ h: [100, 108], w: 14, a: [107, 90] }, { h: [100, 108], w: 14, a: [156, 70] }], w: 'none' },
  lyingfly: { v: 'e', k: [{ h: [100, 104], a: [155, 100] }, { h: [100, 104], a: [106, 64] }], w: 'both' },
  dip: { k: [{ h: [98, 73], l: 4, f: [82, 124], a: [104, 73], t: 60 }, { h: [92, 98], l: 18, f: [70, 137], a: [104, 73], t: 60 }], w: 'none', props: [['line', 84, 76, 150, 76, 5], ['line', 140, 76, 140, FLOOR]] },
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
  lyingraise: { k: [{ h: [98, 140], l: -90, f: [162, 134], a: [98, 144], t: -20 }, { h: [98, 140], l: -90, f: [106, 76], a: [98, 144], t: -80 }], arc: 'l', w: 'none' },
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
  heelcurl: { k: [{ h: [90, 127], l: -104, n: -90, f: [150, 143], a: [92, 143], t: -50 }, { h: [87, 117], l: -120, n: -92, f: [126, 143], a: [93, 143], t: -50 }], w: 'none' },
  extrot: { v: 'f', k: [{ h: [100, 81], f: [109, 145], a: [98, 66], a2: [78, 81] }, { h: [100, 81], f: [109, 145], a: [138, 62], a2: [78, 81] }], w: 'hand', c: [10, 62] },
  yraise: { ...MOVES.rearfly, k: [{ h: [100, 86], a: [106, 126] }, { h: [100, 86], a: [142, 53] }] },
  baycurl: { ...MOVES.curl, c: [12, 140], k: [{ h: [100, 81], l: 4, f: [100, 145], r: [-14, 40] }, { h: [100, 81], l: 4, f: [100, 145], r: [10, 8] }] },
  vup: { k: [{ h: [98, 140], l: -90, f: [162, 138], r: [-42, -4], t: -10 }, { h: [98, 140], l: -36, f: [146, 98], r: [36, -8], t: -60 }], arc: 'l', w: 'none' },
  // No kit
  pistol: { k: [{ h: [92, 82], l: 6, f: [92, 145], f2: [122, 134], r: [41, 4] }, { h: [76, 112], l: 38, f: [92, 145], f2: [138, 122], r: [41, 0] }], w: 'none', props: bench(34, 120, 40) },
  plyopush: { k: [{ h: [96, 133], l: 85, f: [36, 142], a: [140, 146], t: 60 }, { h: [99, 112], l: 64, f: [36, 141], a: [146, 134], t: 60 }], w: 'none', secs: 1.8 },
  chairsquat: { k: [{ ...STAND, r: [38, 4] }, { h: [78, 112], l: 34, f: [100, 145], r: [41, 2] }], w: 'none', props: [['box', 46, 121, 40, 6], ['line', 52, 127, 52, FLOOR], ['line', 80, 127, 80, FLOOR], ['line', 48, 122, 44, 78, 5]] },
  wallpush: { k: [{ h: [104, 83], l: 12, f: [92, 145], a: [152, 52] }, { h: [114, 83], l: 18, f: [92, 144], a: [152, 58], t: 20 }], w: 'none', props: [['line', 157, FLOOR, 157, 0, 6]] },
  incpush: { k: [{ h: [92, 99], l: 48, f: [48, 142], a: [134, 112], t: 40 }, { h: [94, 109], l: 58, f: [48, 142], a: [134, 112], t: 40 }], w: 'none', props: [['box', 122, 114, 56, 8], ['line', 134, 122, 134, FLOOR], ['line', 168, 122, 168, FLOOR]] },
  handstand: { k: [{ h: [112, 64], l: 178, f: [118, 2], a: [112, 146], t: -90, n: 172 }, { h: [112, 63], l: 178, f: [118, 1], a: [112, 146], t: -90, n: 172 }], w: 'none', secs: 5, kn: 1, props: [['line', 134, FLOOR, 134, -18, 6]] },
  doorrow: { k: [{ h: [92, 86], l: -18, f: [122, 143], a: [121, 58] }, { h: [101, 84], l: -5, f: [122, 143], a: [118, 62] }], w: 'none', props: [['line', 126, FLOOR, 126, -8, 5]] },
  prone: { k: [{ h: [92, 141], l: 87, f: [28, 143], r: [42, -4], t: 180 }, { h: [92, 141], l: 82, f: [28, 143], r: [-4, -14], t: 180 }], w: 'none' },
  jumpsquat: { k: [{ h: [86, 104], l: 34, f: [100, 145], r: [-24, 30] }, { h: [101, 62], l: 0, f: [101, 126], r: [8, 41], t: 60 }], w: 'none', secs: 1.6 },
  shrimp: { k: [{ h: [100, 82], l: 4, f: [100, 145], f2: [76, 118], r: [36, 6] }, { h: [84, 113], l: 40, f: [100, 145], f2: [50, 128], r: [40, 2] }], w: 'none' },
  skater: { v: 'f', k: [{ h: [70, 92], l: 14, f: [96, 130], f2: [64, 145], a: [96, 76], a2: [52, 88] }, { h: [130, 92], l: -14, f: [136, 145], f2: [104, 130], a: [148, 88], a2: [104, 76] }], w: 'none', secs: 1.5 },
  quadkick: { k: [{ h: [84, 111], l: 80, f: [52, 143], f2: [52, 143], a: [128, 145], t: 180 }, { h: [84, 111], l: 80, f: [52, 143], f2: [44, 74], a: [128, 145], t: 180 }], arc: 'l', w: 'none' },
  lsit: { k: [{ h: [78, 118], l: 8, f: [142, 112], a: [86, 119], t: -50 }, { h: [78, 117], l: 8, f: [142, 110], a: [86, 118], t: -50 }], w: 'none', secs: 5, props: [['line', 80, 123, 96, 123, 5], ['line', 82, 125, 82, FLOOR], ['line', 94, 125, 94, FLOOR]] },
  dragonflag: { k: [{ h: [72, 82], l: -148, n: -96, f: [104, 28], a: [26, 104], t: -60 }, { h: [98, 97], l: -104, n: -92, f: [160, 80], a: [26, 104], t: -20 }], w: 'none', props: bench(16, 113, 92) },
  bear: { k: [{ h: [82, 116], l: 80, f: [54, 141], a: [126, 145], t: 55 }, { h: [82, 115], l: 80, f: [54, 141], a: [126, 145], t: 55 }], w: 'none', secs: 5 },
  hightap: { k: [{ ...PLANKT, a2: [140, 146] }, { ...PLANKT, a2: [130, 112] }], w: 'none', secs: 2 },
  revplank: { k: [{ h: [88, 118], l: -64, n: -46, f: [148, 143], a: [48, 143], t: -50 }, { h: [88, 117], l: -64, n: -46, f: [148, 143], a: [48, 143], t: -50 }], w: 'none', secs: 5, e: -1 },
  inchworm: { k: [{ h: [58, 84], l: 118, n: 160, f: [56, 145], a: [92, 145] }, { h: [72, 104], l: 92, f: [44, 143], a: [128, 145], t: 20 }, { ...PLANKT }], w: 'none', secs: 4 },
  jack: { v: 'f', k: [{ h: [100, 82], f: [106, 145], a: [120, 80] }, { h: [100, 86], f: [130, 145], a: [118, 1] }], arc: 'a', w: 'none', secs: 1.2 },
  highknees: { k: [{ h: [100, 80], l: 4, f: [122, 104], f2: [96, 143], r: [-14, 28], r2: [24, 16], t: 20 }, { h: [100, 80], l: 4, f: [96, 143], f2: [122, 104], r: [24, 16], r2: [-14, 28] }], w: 'none', secs: 0.9 },
  punch: { k: [{ h: [94, 86], l: 6, f: [114, 145], f2: [74, 142], r: [16, 2], r2: [18, 0] }, { h: [97, 86], l: 12, f: [114, 145], f2: [74, 141], r: [42, -2], r2: [14, 2] }], w: 'none', secs: 1.1 },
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
  shrug: 'shrug', adduct: 'adduct', abduct: 'sideleg', side: 'sidebend', power: 'swing', other: 'plank',
};
/** Nothing here looks like it, so its muscles are shown instead of a movement. */
export const noPicture = (e: Exercise): boolean => e.pattern === 'other' && !(e.move && find(e.move));
export function moveFor(e: Exercise): string {
  if (e.move && find(e.move)) return e.move;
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
  | { k: 'path'; d: string; pts: P[]; c: Ink; far?: boolean }
  | { k: 'dot'; x: number; y: number; r: number; c: Ink; far?: boolean; ring?: number };
export type Ink = 'edge' | 'cloth' | 'shoe' | 'hair' | 'shade' | 'body' | 'hot' | 'kit' | 'steel' | 'plate' | 'band' | 'floor';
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
    const [el, hand] = reach(top, a, UP, FORE, m.e ?? 1), [el2, hand2] = reach(top, a2, UP, FORE, m.e2 ?? m.e ?? 1);
    const [knee, foot] = reach(p.h, f as P, THIGH, SHIN, m.kn ?? -1), [knee2, foot2] = reach(p.h, f2 as P, THIGH, SHIN, m.kn2 ?? m.kn ?? -1);
    if (p.q) knee[0] = p.q[0], knee[1] = p.q[1]; if (p.q2) knee2[0] = p.q2[0], knee2[1] = p.q2[1];
    const toe = (q: P, t: number): P => [q[0] + Math.cos(t) * 10, q[1] + Math.sin(t) * 10 + (t ? 0 : 1.5)];
    const T = ((p.t ?? 0) * Math.PI) / 180;
    return { hip: [p.h, p.h], sh: [top, top], el: [el, el2], hand: [hand, hand2], knee: [knee, knee2], foot: [foot, foot2], head, toe: [toe(foot, T), toe(foot2, p.t2 !== undefined ? (p.t2 * Math.PI) / 180 : p.f2 ? 0.35 : T)], mid };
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
    const kp = s === 1 ? p.q : p.q2;
    if (kp) return { sh, hip, el, hand, knee: [...kp] as P, foot: f };
    const [knee, foot] = pick(hip, f, THIGH, SHIN);
    return { sh, hip, el, hand, knee, foot };
  };
  const R = side(1), L = side(-1);
  const toe = (q: P, s: number): P => [q[0] + 4 * s, q[1] + 3];
  return { hip: [R.hip, L.hip], sh: [R.sh, L.sh], el: [R.el, L.el], hand: [R.hand, L.hand], knee: [R.knee, L.knee], foot: [R.foot, L.foot], head, toe: [toe(R.foot, 1), toe(L.foot, -1)], mid };
}
const mixP = (a: P, b: P, t: number): P => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
function mixPose(a: Pose, b: Pose, t: number): Pose {
  const num = (k: 'l' | 't' | 't2' | 'n' | 's' | 'w' | 'b' | 'kx') => (a[k] === undefined && b[k] === undefined ? undefined : lerp(a[k] ?? (k === 'n' ? a.l ?? 0 : 0), b[k] ?? (k === 'n' ? b.l ?? 0 : 0), t));
  const pt = (k: 'a' | 'r' | 'a2' | 'r2' | 'f' | 'f2') => { const x = a[k] ?? (k === 'f2' ? a.f : k === 'a2' ? a.a : undefined), y = b[k] ?? (k === 'f2' ? b.f : k === 'a2' ? b.a : undefined); return a[k] || b[k] ? (x && y ? mixP(x, y, t) : x ?? y) : undefined; };
  return { h: mixP(a.h, b.h, t), l: num('l'), t: num('t'), t2: num('t2'), n: num('n'), s: num('s'), w: num('w'), b: num('b'), kx: num('kx'), q: a.q && b.q ? mixP(a.q, b.q, t) : undefined, q2: a.q2 && b.q2 ? mixP(a.q2, b.q2, t) : undefined, a: pt('a'), r: pt('r'), a2: a.a2 || b.a2 ? pt('a2') : undefined, r2: pt('r2'), f: pt('f'), f2: a.f2 || b.f2 ? pt('f2') : undefined };
}
// A second camera is only offered on lifts with an explicit stance and grip.
const pullGrips = new Map([['pulldown', 24], ['widepulldown', 30], ['underpull', 16], ['neutralpull', 16], ['closepulldown', 7]]);
export function alternateView(id: string): Partial<Move> | undefined {
  if (id === 'squat' || id === 'frontsquat')
    return { v: 'f', camera: { name: 'Front', grip: id === 'squat' ? 29 : 18 } };
  if (id === 'bench' || id === 'dbbench')
    return { v: 'e', props: [], camera: { name: 'Head end', grip: 29, converge: id === 'dbbench' } };
  const grip = pullGrips.get(id);
  if (grip) return { v: 'f', props: [], seat: true, camera: { name: 'Rear', grip } };
}

/** Keep the vertical positions from the side pose. Supply the widths the side camera
 * cannot see, including the narrowing path of the dumbbells and the stance of the squat. */
function across(m: Move, p: Pose, t: number): Fig {
  const { name, grip, converge } = m.camera!;
  const g = solve({ ...m, v: undefined }, p);
  const pair = (x: number, y: number): [P, P] => [[100 + x, y], [100 - x, y]];
  const sh = g.sh[0][1], hand = g.hand[0][1];
  g.sh = pair(14, sh);
  g.hip = pair(8, g.hip[0][1]);
  g.head = [100, name === 'Head end' ? sh : g.head[1]];
  g.mid = [100, g.mid[1]];
  g.foot = pair(name === 'Front' ? 16 : 13, g.foot[0][1]);
  g.knee = pair(name === 'Front' ? 12 + t * 5 : 13, g.knee[0][1]);
  if (name === 'Front') {
    const back = m.w === 'back';
    g.hand = pair(grip, sh);
    g.el = pair(back ? 27 : 22, sh + (back ? 17 : 4));
  } else if (name === 'Head end') {
    const x = converge ? lerp(10, grip, t) : grip;
    g.hand = pair(x, hand);
    g.el = pair(lerp((14 + x) / 2, grip, t), hand + 20);
  } else {
    g.hand = pair(grip, hand);
    g.el = pair(lerp((14 + grip) / 2, Math.max(17, grip), t) + 7 * Math.sin(Math.PI * t), g.el[0][1]);
  }
  return g;
}

/** The figure at a moment: t runs 0 to 1 from the first pose to the last. */
function figure(m: Move, t: number): Fig {
  const n = m.k.length - 1, i = Math.min(n - 1, Math.floor(t * n)), u = t * n - i, A = m.k[i], B = m.k[i + 1];
  const pose = mixPose(A, B, u);
  if (m.camera) return across(m, pose, t);
  const g = solve(m, pose);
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

export const movePeriod = (id: string) => find(id)?.secs ?? 3;
/** Where one joint is, for the ring that says "watch this". */
export function jointAt(id: string, t: number, j: Joint, not?: Partial<Move>): P { const g = figure({ ...find(id)!, ...not }, t), v = g[j]; return (typeof v[0] === 'number' ? v : v[0]) as P; }

/** Places people feel tight that aren't on the list of muscles you train. */
export type Lit = Muscle | 'hipflexors' | 'neck' | 'outer' | 'shins' | 'feet';
export function frame(e: Exercise, t: number, id = moveFor(e), not?: Partial<Move>): Shape[] {
  const m: Move = { ...(find(id) ?? MOVES.squat), ...not }, g = figure(m, t), front = !!m.v, out: Shape[] = [];
  // Keep the resting leg off the sled or roller in a one-sided demo.
  if (e.sides && ['legpress', 'horizontalpress', 'seatedcurl', 'legext', 'lyingcurl', 'calf', 'seatedcalf'].includes(id)) {
    const foot: P = id === 'lyingcurl' ? [22, 107] : id === 'legpress' ? [103, 144] : id === 'calf' ? [78, 128] : [98, 143];
    [g.knee[1], g.foot[1]] = reach(g.hip[1], foot, THIGH, SHIN, -1);
    g.toe[1] = [foot[0] + (id === 'lyingcurl' ? -10 : 10), foot[1] + 1];
  }
  if (e.id === 'lowrowone' || e.id === 'cablepressone' || e.id === 'onearmpulldown') {
    [g.el[1], g.hand[1]] = reach(g.sh[1], [g.hip[1][0] + 15, g.hip[1][1] - 8], UP, FORE, 1);
  }
  const hot = new Set<Lit>(e.primary);
  const line = (a: P, b: P, w: number, c: Ink, far?: boolean) => out.push({ k: 'line', x1: a[0], y1: a[1], x2: b[0], y2: b[1], w, c, far });
  const dot = (p: P, r: number, c: Ink, far?: boolean, ring?: number) => out.push({ k: 'dot', x: p[0], y: p[1], r, c, far, ring });
  const fill = (pts: P[], c: Ink, far?: boolean, tight = 0.5) => out.push({ k: 'path', d: smooth(pts, tight), pts, c, far });
  const flesh = (a: P, b: P, w: number, peak?: number) => fill(belly(a, b, w, peak), 'hot');
  if (m.top) fill([[58, -14], [142, -14], [142, 150], [58, 150]], 'floor', false, 0.12);
  else line([4, FLOOR + 1.5], [196, FLOOR + 1.5], 3, 'floor');
  if (!m.top) { const xs = [...g.foot, ...g.hip, g.head].map((q) => q[0]), lo = Math.min(...xs) - 6, hi = Math.max(...xs) + 6; fill(oval([(lo + hi) / 2, FLOOR + 1], (hi - lo) / 2, 1.9, 0), 'shade'); }
  for (const p of m.props ?? []) {
    if (p[0] === 'box') line([p[1] + p[4] / 2, p[2] + p[4] / 2], [p[1] + p[3] - p[4] / 2, p[2] + p[4] / 2], p[4], 'kit');
    else if (p[0] === 'line') line([p[1], p[2]], [p[3], p[4]], p[5] ?? 3.5, 'kit'); else dot([p[1], p[2]], p[3], p[3] < 6 ? 'band' : 'steel');
  }
  if (m.v === 'e') { line([78, g.sh[0][1] + 13], [122, g.sh[0][1] + 13], 7, 'kit'); line([100, g.sh[0][1] + 13], [100, FLOOR], 5, 'kit'); }
  if (m.seat) { line([84, 119], [116, 119], 7, 'kit'); line([100, 119], [100, FLOOR], 4, 'kit'); }
  if (e.id === 'assistpull') {
    const y = g.foot[0][1] + 5;
    line([82, y], [118, y], 5, 'kit'); line([82, y], [82, FLOOR], 3, 'steel');
  }
  if (id === 'horizontalpress') {
    const x = g.foot[0][0] + 6;
    line([x, 78], [x, 132], 6, 'kit');
  }
  if (e.kind === 'machine' && ['kneelingcurl', 'standingcurl', 'seatedcurl', 'lyingcurl'].includes(id)) {
    const roller = at(g.foot[0], g.knee[0], 0.16);
    line(g.knee[0], roller, 3, 'steel'); dot(roller, 7, 'kit');
  }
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
  const barAcross = (y: number, r: number) => { line([38, y], [162, y], 3.2, 'steel'); for (const x of [48, 152]) { line([x, y - r], [x, y + r], 7, 'plate'); line([x < 100 ? x + 7 : x - 7, y - r * 0.7], [x < 100 ? x + 7 : x - 7, y + r * 0.7], 5, 'plate'); } };
  const behind = m.camera?.name === 'Front' && w === 'back';
  if (behind) barAcross(hand[1], 17);
  if (m.camera?.name === 'Rear') {
    const y = hand[1], half = m.camera.grip + 5;
    line([100, -12], [100, y], 1.8, 'steel'); dot([100, -12], 4, 'kit');
    line([100 - half, y], [100 + half, y], 3.5, 'steel');
  } else if (cables && !onPads) {
    const c: P = e.id === 'cablefront' || e.id === 'overheadone' ? [24, 145] : e.id === 'cableupright' ? [100, 145] : e.id === 'cablepreacher' ? [170, 145] : m.c ?? (front ? [190, 146] : [182, 146]) as P, rope = e.needs.flat().some((n) => ['cable', 'crossover', 'latpulldown', 'cablerow'].includes(n));
    line([c[0], c[1]], hand, rope ? 1.6 : 4.5, rope ? 'steel' : 'kit'); dot(c, 4, 'kit');
    if (front && w === 'both') { line([200 - c[0], c[1]], g.hand[1], 1.6, 'steel'); dot([200 - c[0], c[1]], 4, 'kit'); }
  }

  // Far limbs first, then the body, then near limbs. A dark edge keeps an arm readable against the chest.
  const F = m.kn ?? -1, E = m.e ?? 1;
  const limb = (i: 0 | 1) => {
    const far = !front && i === 1, T = g.hip[i], K = g.knee[i], A = g.foot[i], s = front ? (i === 0 ? 1 : -1) : 1, side = front ? -s : i ? m.kn2 ?? F : F;
    if (m.v === 'e') return;
    const th = front ? SHAPE.thighF : SHAPE.thigh, sn = front ? SHAPE.shinF : SHAPE.shin;
    if (!far) { fill(outline([T, K], th, side, [0.6, 0.9], 1.5), 'edge'); fill(outline([K, A], sn, side, [0.9, 0.6], 1.4), 'edge'); }
    fill(outline([K, A], sn, side, [0.9, 1]), 'body', far); fill(outline([T, K], th, side, [0.9, 0.95]), 'body', far); fill(front ? oval([A[0] + s * 1.4, A[1] + 1.4], 4.7, 3.5, s * 0.12, 8) : shoe(A, g.toe[i]), 'shoe', far, 0.42);
    if (!far && hot.has('quads')) flesh(at(T, K, 0.12, side, front ? 0.8 : 3), at(T, K, 0.95, side, front ? 0 : 1.6), front ? 10 : 7.5);
    if (!far && hot.has('hamstrings')) flesh(at(T, K, 0.12, -side, front ? 0 : 3), at(T, K, 0.95, -side, front ? 0 : 1.4), front ? 9 : 7);
    if (!far && hot.has('adductors')) flesh(at(T, K, 0.08, -side, front ? 3.4 : 0), at(T, K, 0.8, -side, front ? 2 : 0), 6.5, 0.35);
    if (!far && hot.has('calves') && !m.seat) flesh(at(K, A, 0.06, -side, front ? 0 : 1.8), at(K, A, 0.66, -side, front ? 0 : 0.8), front ? 7.6 : 6.4, 0.4);
    if (!far && hot.has('shins')) flesh(at(K, A, 0.1, side, front ? 0 : 2), at(K, A, 0.86, side, front ? 0 : 1.4), front ? 6.4 : 5, 0.4);
    if (!far && hot.has('feet')) { if (front) fill(oval([A[0] + s * 1.4, A[1] + 1.4], 4.2, 3, s * 0.12, 8), 'hot'); else fill(shoe(A, g.toe[i]), 'hot', false, 0.42); }
    if (!m.seat) fill(outline([T, at(T, K, 0.52)], SHAPE.shorts.map(([t, x, y]) => [t / 0.52, x, y] as [number, number, number]), side, [0.9, 0.12]), 'cloth', far);
    // Glutes and hips sit under the shorts, so the light goes on top of them.
    if (!far && hot.has('quads')) flesh(at(T, K, 0.2, side, front ? 0.8 : 3), at(T, K, 0.95, side, front ? 0 : 1.6), front ? 8 : 5.6);
    if (!far && hot.has('hamstrings')) flesh(at(T, K, 0.2, -side, front ? 0 : 3), at(T, K, 0.95, -side, front ? 0 : 1.4), front ? 7 : 5.2);
    if (!far && hot.has('outer')) flesh(at(T, K, -0.02, side, front ? 4.4 : 0), at(T, K, 0.84, side, front ? 3.4 : 0), front ? 6 : 6.6, 0.3);
    if (!far && hot.has('adductors')) flesh(at(T, K, 0.1, -side, front ? 3.4 : 0), at(T, K, 0.8, -side, front ? 2 : 0), 5, 0.35);
  };
  const arm = (i: 0 | 1) => {
    const far = !front && i === 1, S = g.sh[i], L = g.el[i], H = g.hand[i], side = front ? (i === 0 ? -1 : 1) : i ? -(m.e2 ?? E) : -E;
    if (!far) { fill(outline([at(S, L, 0.06), L], SHAPE.upper, side, [0.5, 0.8], 1.6), 'edge'); fill(outline([L, H], SHAPE.fore, side, [0.8, 1.2], 1.5), 'edge'); }
    fill(outline([S, L], SHAPE.upper, side, [0.9, 0.95]), 'body', far); fill(outline([L, H], SHAPE.fore, side, [0.95, 1]), 'body', far); dot(H, 3.5, 'body', far);
    if (far) return;
    if (hot.has('biceps')) flesh(at(S, L, 0.18, side, front ? 0 : 1.7), at(S, L, 1, side, front ? 0 : 1), 6.2, 0.5);
    if (hot.has('triceps')) flesh(at(S, L, 0.12, -side, front ? 0 : 1.8), at(S, L, 0.95, -side, front ? 0 : 1), 6.2, 0.42);
    if (hot.has('forearms')) flesh(at(L, H, 0), at(L, H, 0.82), 6, 0.35);
    // The sleeve, then the shoulder muscle capping it.
    fill(outline([S, at(S, L, 0.42)], [[0, 6.2, 6.2], [0.5, 6, 6], [1, 5.6, 5.6]], side, [0.9, 0.15]), 'cloth');
    if (hot.has('shoulders')) flesh(at(S, L, -0.24), at(S, L, 0.5), 9.4, 0.4);
    if (hot.has('reardelts')) flesh(at(S, L, -0.2, -side, front ? 0 : 2.4), at(S, L, 0.45, -side, front ? 0 : 2.4), front ? 8.5 : 6, 0.4);
    if (hot.has('biceps') || hot.has('triceps')) { const q = hot.has('biceps') ? side : -side; flesh(at(S, L, 0.3, q, front ? 0 : 1.7), at(S, L, 1, q, front ? 0 : 1), 5, 0.4); }
  };
  const T0: P = front ? [(g.hip[0][0] + g.hip[1][0]) / 2, g.hip[0][1]] : g.hip[0], S0: P = front ? [(g.sh[0][0] + g.sh[1][0]) / 2, (g.sh[0][1] + g.sh[1][1]) / 2] : g.sh[0];
  if (!front) { arm(1); limb(1); }
  if (m.v === 'e') { line(g.sh[0], g.sh[1], 21, 'cloth'); if (['chest', 'upperback', 'lats', 'traps'].some((x) => hot.has(x as Muscle))) for (const q of [-1, 1]) flesh([100 + q * 2, g.sh[0][1] - (hot.has('chest') ? 3 : 4)], [100 + q * 17, g.sh[0][1] - (hot.has('chest') ? 2 : 3)], 9); fill(oval([100, g.sh[0][1] + 1], 8, 9.4, 0), 'hair'); fill(oval([100, g.sh[0][1] + 3], 7.2, 7.6, 0), 'body'); }
  else if (front) {
    limb(0); limb(1);
    const X = (y: number, off: number): P => { const c = at(T0, S0, y); const u = at(T0, S0, y, 1, off); return off ? u : c; }, up = 1 + (g.sh[0][1] < S0[1] - 0.1 ? 0 : 0);
    fill([X(-0.12, -9), X(0.02, -12.6), X(0.2, -11.4), X(0.42, -10.4), X(0.66, -13), [...at(g.sh[1], g.el[1], 0.12)] as P, [g.sh[1][0] - 1.5, g.sh[1][1] - 4.4], X(1.06 * up, -5.5), X(1.12, 0), X(1.06 * up, 5.5), [g.sh[0][0] + 1.5, g.sh[0][1] - 4.4], [...at(g.sh[0], g.el[0], 0.12)] as P, X(0.66, 13), X(0.42, 10.4), X(0.2, 11.4), X(0.02, 12.6), X(-0.12, 9)], 'cloth');
    fill(outline([at(S0, g.head, 0.02), at(S0, g.head, 0.6)], [[0, 4.4, 4.4], [1, 3.6, 3.6]], 1), 'body');
    { const u = at(S0, g.head, 1), tilt = Math.atan2(g.head[0] - S0[0], S0[1] - g.head[1]); fill(oval([u[0], u[1] - 1], 7.7, 9.3, tilt), 'hair'); fill(oval([u[0] - Math.sin(tilt) * -1.4, u[1] + 1.4], 6.9, 7.9, tilt), 'body'); }
    if (m.camera?.name === 'Rear') fill(oval([100, g.head[1] - 1], 7.9, 9.5, 0), 'hair');
    if (hot.has('neck')) flesh(at(S0, g.head, 0.05), at(S0, g.head, 0.62), 7);
    const pair = (a: P, b: P, c: P, d_: P, w: number, k?: number) => { flesh(a, b, w, k); flesh(c, d_, w, k); }, u = (y: number, o: number) => at(T0, S0, y, 1, o);
    if (hot.has('chest')) pair(u(0.8, 1.2), u(0.86, 12), u(0.8, -1.2), u(0.86, -12), 10.5, 0.5);
    if (hot.has('upperback')) pair(u(0.66, 2.4), u(0.96, 9), u(0.66, -2.4), u(0.96, -9), 9, 0.55);
    if (hot.has('lats')) pair(u(0.2, 4), u(0.78, 11.4), u(0.2, -4), u(0.78, -11.4), 8.5, 0.7);
    if (hot.has('abs')) for (const k of [0.1, 0.27, 0.44]) for (const q of [-1, 1]) fill(oval(u(k + 0.07, q * 2.7), 2.4, 3, 0, 8), 'hot');
    if (hot.has('obliques')) pair(u(0.06, 8), u(0.56, 9), u(0.06, -8), u(0.56, -9), 5.6);
    if (hot.has('traps')) pair(at(S0, g.head, 0.5), [g.sh[0][0] - 2, g.sh[0][1] - 3], at(S0, g.head, 0.5), [g.sh[1][0] + 2, g.sh[1][1] - 3], 6.4, 0.55);
    if (hot.has('glutes')) { fill(oval([g.hip[0][0] + 1.6, g.hip[0][1] - 0.5], 6, 6.6, 0), 'hot'); fill(oval([g.hip[1][0] - 1.6, g.hip[1][1] - 0.5], 6, 6.6, 0), 'hot'); }
    if (hot.has('lowerback')) pair(u(0.05, 2.6), u(0.42, 3), u(0.05, -2.6), u(0.42, -3), 4.6);
  } else {
    limb(0);
    const nk = at(S0, g.head, 0.62), tilt = Math.atan2(g.head[0] - S0[0], S0[1] - g.head[1]), h = g.head;
    fill(outline([S0, nk], SHAPE.neck, 1, [0.4, 0.8]), 'body');
    if (hot.has('neck')) flesh(at(S0, h, 0.12), at(S0, h, 0.7), 7);
    fill(outline([T0, g.mid, S0], SHAPE.trunk, 1, [0.75, 0.62]), 'cloth');
    // A head with a face, so you can see which way someone's looking.
    fill(oval([h[0] - Math.cos(tilt) * 0.9, h[1] - Math.sin(tilt) * 0.9 - 0.6], 8, 9.2, tilt), 'hair');
    fill([[-3.4, 7.2], [-4.4, 1], [-2.6, -5], [3.2, -7.2], [6.6, -3.6], [6.7, -0.6], [8.3, 1.7], [6.6, 2.9], [6.4, 6], [3, 8.4]].map(([x, y]) => [h[0] + x * Math.cos(tilt) - y * Math.sin(tilt), h[1] + x * Math.sin(tilt) + y * Math.cos(tilt)] as P), 'body', false, 0.42);
    // Working muscles on the trunk: front of the body one side of the line, back of it the other.
    const on = (a: number, b: number, off: number, width: number, k?: number) => { const c = (t: number) => (t < 0.5 ? at(T0, g.mid, t * 2, 1, off) : at(g.mid, S0, t * 2 - 1, 1, off)); flesh(c(a), c(b), width, k); };
    if (hot.has('chest')) on(0.58, 0.98, 4.6, 8.4, 0.55); if (hot.has('abs')) on(0.06, 0.62, 3.9, 5.8); if (hot.has('obliques')) on(0.1, 0.56, 0.4, 7);
    if (hot.has('upperback')) on(0.6, 1, -4, 7.4, 0.55); if (hot.has('lats')) on(0.24, 0.86, -3.4, 7.2, 0.6); if (hot.has('lowerback')) on(0.06, 0.46, -3.8, 5.4);
    if (hot.has('traps')) on(0.84, 1.24, -2.6, 6, 0.4); if (hot.has('hipflexors')) flesh(at(T0, g.knee[0], 0.34, F, 3.4), at(T0, g.mid, 0.7, 1, 4.4), 7.5, 0.5); if (hot.has('glutes')) fill(oval(at(T0, S0, -0.02, 1, -3.6), 6.6, 7.4, Math.atan2(S0[0] - T0[0], T0[1] - S0[1])), 'hot');
  }
  // Bands, bars and dumbbells in front of the body

  if (kind === 'band' || e.plusBand) {
    const ends = front ? g.hand : [where];
    if (e.anchor && ['lyingcurl', 'legext', 'kickback'].includes(id)) { const q: P = id === 'lyingcurl' ? [6, 122] : [186, 132]; line(q, id === 'kickback' ? g.foot[1] : g.foot[0], 3, 'band'); dot(q, 4, 'kit'); }
    else if (e.anchor) { const c = (m.c ?? [186, 40]) as P; ends.forEach((h, i) => { const q: P = i ? [200 - c[0], c[1]] : c; line(q, h, 3, 'band'); dot(q, 4, 'kit'); }); }
    else if (id === 'pullapart' || id === 'latpull') line(g.hand[0], g.hand[1], 3.4, 'band');
    else if (['pushup', 'floorpress', 'bench', 'incline'].includes(id)) line(at(g.sh[0], g.hip[0], 0.1, 1, id === 'pushup' ? 8 : 7), g.hand[0], 3, 'band');
    else if (id === 'bridge' || id === 'thrust') line(at(g.hip[0], g.sh[0], 0.05, 1, 9), [g.foot[0][0], FLOOR], 3, 'band');
    else if (['sideleg', 'cossack', 'abduct'].includes(id)) { line(g.foot[0], [100, g.sh[0][1] + 24], 3, 'band'); line(g.foot[1], [100, g.sh[0][1] + 24], 3, 'band'); }
    else if (id === 'standpress') { line(at(g.sh[0], g.hip[0], 0.12, 1, -8), hand, 3, 'band'); }
    else if (id === 'seatedrow' || id === 'kickback' || id === 'legext' || id === 'lyingcurl') { const q: P = id === 'seatedrow' ? [g.foot[0][0] + 6, g.foot[0][1] - 4] : [g.foot[1][0], g.foot[1][1]]; line(q, id === 'seatedrow' ? hand : g.foot[0], 3, 'band'); }
    else if (['pulldown', 'straightarm', 'overheadext', 'facepull'].includes(id) && id !== 'overheadext') line(g.hand[0], [g.hand[0][0] + 26, g.hand[0][1] - 4], 3, 'band');
    else ends.forEach((h, i) => line([front ? g.foot[i][0] : g.foot[0][0] + 3, Math.min(FLOOR - 1, g.foot[i % 2][1] + 3)], h, 3, 'band'));
  }
  // A rucksack that's worn rather than held
  const worn = needs.includes('pack') && ['pushup', 'calf', 'goodmorning'].includes(id);
  if (worn) dot(front ? [100, g.sh[0][1] + 12] : at(g.sh[0], g.hip[0], 0.22, 1, 14), 10, 'plate', false, 3);
  if (needs.includes('bottles')) for (const h of front ? g.hand : [hand]) line([h[0], h[1] - 6], [h[0], h[1] + 6], 5.5, 'kit');
  if (needs.includes('dipbelt')) { const h: P = front ? T0 : g.hip[0]; line(h, [h[0], h[1] + 22], 1.8, 'steel'); dot([h[0], h[1] + 28], 9, 'plate', false, 3); }
  if (kind === 'barbell' && w !== 'none' && !behind) { if (front) barAcross(g.hand[0][1], 17); else { const r = m.disc ?? 15; dot(where, r, 'plate', false, 3.4); dot(where, 2.6, 'steel'); } }
  if ((kind === 'dumbbell' || (kind === 'time' && needs.length > 0)) && w !== 'none' && !worn) {
    const kb = needs[0] === 'kettlebells', ball = needs[0] === 'medball' || needs[0] === 'sandbag' || needs.includes('pack');
    const one = (h: P) => { if (ball) dot(h, 9, 'plate', false, 3); else if (kb) { dot([h[0], h[1] + 9], 7.5, 'plate'); line([h[0] - 4, h[1] + 3], [h[0] + 4, h[1] + 3], 2.6, 'steel'); } else if (front) { line([h[0] - 7, h[1]], [h[0] + 7, h[1]], 3, 'steel'); line([h[0] - 7, h[1] - 3], [h[0] - 7, h[1] + 3], 5.5, 'plate'); line([h[0] + 7, h[1] - 3], [h[0] + 7, h[1] + 3], 5.5, 'plate'); } else dot(h, 7.2, 'plate', false, 3); };
    if (w === 'hip') one(where); else { one(hand); if (front && w === 'both') one(g.hand[1]); else if (front && !['twist', 'sidebend', 'halo'].includes(id)) one(g.hand[1]); }
  }
  if (kind === 'bodyweight' && ['slam', 'twist'].includes(id)) dot(hand, 9, 'plate', false, 3);
  if (m.strap) line(hand, g.foot[0], 2.6, 'band');
  if (id === 'rollout') dot([hand[0], hand[1] + 4], 9, 'plate', false, 3);
  if (id === 'ropes') for (const i of [0, 1] as const) { const h = g.hand[i], mid: P = [146, 112 + (h[1] - 80) * 0.7]; line(h, mid, 4, 'plate', i === 1); line(mid, [192, 144], 4, 'plate', i === 1); }
  if (cables && !front && !onPads) dot(where, 4.6, 'steel');
  arm(0); if (front) arm(1);
  if (barY !== null) { line([82, barY - 8], [90, barY - 8], 8, 'kit'); line([110, barY - 8], [118, barY - 8], 8, 'kit'); }
  return out;
}

/** How far the drawing misses what the pose asked for: used by the tests to catch impossible poses. */
export function misses(id: string, not?: Partial<Move>): number {
  const m: Move = { ...find(id)!, ...not }; let worst = 0;
  for (const p of m.k) {
    const g = solve(m, p), chk = (want: P | undefined, got: P) => { if (want) worst = Math.max(worst, Math.hypot(want[0] - got[0], want[1] - got[1])); };
    chk(p.a, g.hand[0]); chk(p.f, m.seat ? (p.f ?? g.foot[0]) : g.foot[0]);
    if (p.r && !m.v) chk([g.sh[0][0] + p.r[0], g.sh[0][1] + p.r[1]], g.hand[0]);
    if (!m.seat && p.f2) chk(p.f2, g.foot[1]); if (p.a2) chk(p.a2, g.hand[1]);
  }
  return worst;
}
