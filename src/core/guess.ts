import { allExercises } from './exercises';
import { moveFor } from './moves';
import type { Exercise, LoadKind, Muscle, Pattern } from './types';

/**
 * A first guess at what something works, from its name, for when you do your own thing. It only fills in the form:
 * you can see and change all of it. The unusual things come first, then anything that shares a name with an exercise
 * already in the app.
 */
export type Guess = Pick<Exercise, 'pattern' | 'primary' | 'secondary' | 'kind'> & Partial<Pick<Exercise, 'move' | 'sides' | 'far' | 'loaded' | 'also'>> & { like?: string };
type Row = [RegExp, string, string, Pattern, LoadKind, Partial<Guess>?];
const far = { loaded: true, far: true };
const ODD: Row[] = [
  // Strongman and sandbags
  [/\b(tyre|tire) flip/, 'glutes quads', 'lowerback hamstrings upperback biceps', 'other', 'machine'],
  [/\bsled (drag|row)|prowler (drag|row)|\bsled pull/, 'upperback hamstrings', 'glutes forearms biceps', 'other', 'time', far],
  [/\bsled|prowler|car push|push(ing)? (a |the )?car/, 'quads glutes', 'calves', 'power', 'time', { ...far, move: 'sled' }],
  [/\b(tyre|tire) (drag|pull)|truck pull|car pull/, 'quads hamstrings', 'glutes calves upperback forearms', 'other', 'time', far],
  [/\byoke/, 'upperback traps', 'quads glutes abs', 'other', 'time', far],
  [/farmer|suitcase|rucking|\bruck\b/, 'forearms traps', 'upperback abs obliques', 'carry', 'time', far],
  [/\b(carry|carries|walk with)\b/, 'upperback abs', 'glutes forearms traps', 'carry', 'time', far],
  [/atlas|stone (lift|load|to)|\bstones?\b|\bkegs?\b|sandbag (to|over|load|shoulder|clean)|\bshouldering/, 'glutes upperback', 'hamstrings lowerback biceps quads', 'other', 'machine'],
  [/log (press|clean)|axle press|viking press/, 'shoulders', 'triceps chest abs', 'vpush', 'barbell'],
  // Whole body and power
  [/turkish|get.?up/, 'shoulders abs', 'glutes obliques quads', 'other', 'dumbbell', { sides: true }],
  [/windmill/, 'obliques shoulders', 'hamstrings glutes', 'other', 'dumbbell', { sides: true }],
  [/\b(mace|macebell|club|clubbell)\b/, 'shoulders', 'upperback forearms abs', 'other', 'dumbbell'],
  [/sledge ?hammer|\baxe\b|chopping wood/, 'abs obliques', 'lats shoulders forearms', 'other', 'time'],
  [/wall ball|thruster/, 'quads shoulders', 'glutes triceps abs', 'other', 'dumbbell'],
  [/devil.?s press|man ?maker/, 'shoulders glutes', 'chest hamstrings upperback abs', 'other', 'dumbbell'],
  [/\bsnatch|\bclean\b|\bjerk|high pull/, 'glutes traps', 'hamstrings quads shoulders upperback', 'power', 'barbell', { move: 'clean' }],
  [/battle ?rope/, 'shoulders', 'abs forearms', 'power', 'time', { move: 'ropes' }],
  [/burpee/, 'chest quads', 'shoulders abs triceps', 'power', 'bodyweight', { move: 'burpee' }],
  // Rings, bars and hands
  [/muscle.?up/, 'lats chest', 'triceps upperback biceps', 'other', 'bodyweight'],
  [/front lever/, 'lats abs', 'upperback reardelts', 'other', 'time'], [/back lever|german hang|skin the cat/, 'chest shoulders', 'lats biceps abs', 'other', 'time'],
  [/planche/, 'shoulders', 'chest triceps abs', 'other', 'time'], [/human flag/, 'obliques lats', 'shoulders upperback', 'other', 'time', { sides: true }],
  [/iron cross|maltese/, 'chest lats', 'biceps shoulders', 'other', 'time'], [/toes to bar|knees to (elbow|chest)/, 'abs', 'lats forearms', 'abs', 'bodyweight', { move: 'hangraise' }],
  [/hand ?stand (walk)/, 'shoulders', 'traps triceps abs', 'other', 'time', { far: true }], [/ring (row)/, 'upperback lats', 'biceps reardelts abs', 'hpull', 'bodyweight'],
  [/ring (dip)/, 'chest triceps', 'shoulders abs', 'hpush', 'bodyweight', { move: 'dip' }],
  [/rope climb|pegboard/, 'lats biceps', 'forearms upperback abs', 'other', 'time', { far: true }],
  // Climbing and grip
  [/finger ?board|hang ?board|campus|\bhangs?\b/, 'forearms', 'lats biceps shoulders', 'carry', 'time', { loaded: true, move: 'hang' }],
  [/(?<!mountain |stair )climb|boulder/, 'forearms lats', 'biceps upperback abs', 'other', 'time'], [/gripper|grip trainer|plate pinch|wrist roller|arm wrestl/, 'forearms', 'biceps', 'grip', 'machine'],
  // Moving about
  [/bear crawl|crab walk|lizard|animal/, 'shoulders abs', 'quads triceps', 'other', 'time', { far: true }],
  [/sprint|hill run|shuttle|stair run/, 'hamstrings quads', 'glutes calves', 'other', 'time', { far: true }],
  [/(monster|lateral|side|band(ed)?) walk/, 'glutes', 'quads', 'abduct', 'band'],
  [/pogo|\bhops?\b|\bskip|jump rope/, 'calves', 'quads', 'other', 'time'], [/\bbound|broad jump|depth jump|\bjumps?\b/, 'quads glutes', 'calves hamstrings', 'power', 'bodyweight', { move: 'jump' }],
  [/heavy bag|\bpunch|boxing|pad ?work/, 'shoulders', 'obliques abs triceps', 'other', 'time'], [/\bkicks?\b|muay|kickbox/, 'glutes quads', 'obliques abs adductors', 'other', 'time'],
  // Small and stubborn muscles
  [/copenhagen/, 'adductors', 'obliques abs', 'adduct', 'time', { sides: true }], [/tib(ialis)? raise|shin raise/, 'calves', '', 'calf', 'bodyweight', { also: 'shins' }],
  [/^neck|neck (curl|extension|flexion|harness|bridge|raise)/, 'traps', '', 'other', 'machine', { also: 'neck' }], [/reverse nordic|sissy/, 'quads', 'abs', 'legext', 'bodyweight'], [/nordic/, 'hamstrings', 'glutes calves', 'legcurl', 'bodyweight'],
  [/jefferson curl/, 'lowerback hamstrings', 'upperback', 'other', 'dumbbell'], [/hip flexor|psoas/, 'quads abs', '', 'other', 'bodyweight', { sides: true, also: 'hip flexors' }],
  [/dragon flag|ab ?wheel|roll.?out|body ?saw/, 'abs', 'lats obliques', 'other', 'bodyweight'], [/\bpole\b|aerial|silks|trapeze/, 'lats forearms', 'shoulders biceps abs obliques', 'other', 'time'],
  // Jobs that are a workout
  [/digging|shovel|gardening/, 'lowerback upperback', 'glutes quads shoulders forearms', 'other', 'time'], [/moving (house|boxes|furniture)|lifting boxes/, 'glutes lowerback', 'quads upperback biceps forearms', 'other', 'time'],
];
const tidy = (s: string) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const one = (w: string) => (w.length > 3 && !w.endsWith('ss') ? w.replace(/(e?s)$/, (x) => (x === 'es' ? 'e' : '')) : w).replace(/e$/, '');
const DULL = new Set(['the', 'a', 'my', 'with', 'and', 'on', 'to', 'from', 'one', 'single', 'arm', 'leg', 'slow', 'heavy', 'light', 'machin', 'dumbbell', 'barbell', 'db', 'bb', 'kb', 'kettlebell', 'band', 'cabl']);
/** Too many different things end in these to go on the word alone. */
const VAGUE = new Set(['pres', 'press', 'rotation', 'rais', 'extension', 'hold', 'lift', 'fly', 'drop']);
const split = (x: string) => x.split(' ').filter(Boolean) as Muscle[];
const wordsOf = (s: string) => tidy(s).replace(/\b(push|pull|sit|chin|step|press) (up|down)s?\b/g, '$1$2').split(' ').map(one).filter(Boolean);

/** The exercise in the app with this exact name, if there is one. */
export const sameName = (name: string): Exercise | undefined => { const n = wordsOf(name).join(' '); return n ? allExercises().find((e) => wordsOf(e.name).join(' ') === n) : undefined; };

export function guessFrom(name: string): Guess | null {
  const n = tidy(name);
  if (n.length < 3) return null;
  const kindOf = (d: LoadKind): LoadKind => (/\bbands?|banded\b/.test(n) ? 'band' : /\b(dumbbells?|db|kettlebells?|kb)\b/.test(n) ? 'dumbbell' : /\b(barbell|bb)\b/.test(n) ? 'barbell' : /\b(cable|machine)\b/.test(n) ? 'machine' : d);
  // "Paused suitcase carry" is a suitcase carry. A reverse nordic isn't a nordic.
  const typed = wordsOf(name), whole = allExercises().filter((e) => !e.own && !e.plusBand && (typed.includes('revers') || typed.includes('behind') ? wordsOf(e.name).length === typed.length : true) && wordsOf(e.name).length > 1 && wordsOf(e.name).every((w) => typed.includes(w))).sort((a, b) => wordsOf(b.name).length - wordsOf(a.name).length)[0];
  const row = whole ? undefined : ODD.find((r) => r[0].test(n));
  if (row) return { primary: split(row[1]), secondary: split(row[2]), pattern: row[3], kind: row[4] === 'time' ? 'time' : kindOf(row[4]), ...row[5] };
  const mine = wordsOf(name), telling = mine.filter((w) => !DULL.has(w));
  if (!telling.length) return null;
  let best: { e: Exercise; s: number } | null = whole ? { e: whole, s: 1e3 } : null;
  if (!whole) for (const e of allExercises()) {
    if (e.own || e.plusBand) continue;
    const w = wordsOf(e.name), hit = telling.filter((x) => w.includes(x));
    // The last word says what the movement is: a "curl" can't be a "press" because both are "incline".
    if (!hit.length || !hit.includes(telling[telling.length - 1]) || (hit.length < 2 && (w[w.length - 1] !== hit[0] || (VAGUE.has(hit[0]) && telling.length > 1)))) continue;
    const s = hit.length * 10 + mine.filter((x) => DULL.has(x) && w.includes(x)).length * 3 - w.filter((x) => !mine.includes(x)).length;
    if (!best || s > best.s) best = { e, s };
  }
  if (!best) return null;
  const e = best.e;
  return { primary: [...e.primary], secondary: [...e.secondary], pattern: e.pattern, kind: e.kind === 'time' ? 'time' : kindOf(e.kind), move: moveFor(e), like: e.name, ...(e.sides ? { sides: true } : {}), ...(e.loaded ? { loaded: true } : {}) };
}
