import { addDays } from './dates';
import { AREAS, routineSecs, stretch, type Area, type Item, type Routine, type StretchLog } from './stretch';

/**
 * Loosening one tight muscle, four ways in a row: ease it with pressure, move it, stretch it, then strengthen it while
 * it's long. Trials find rolling, stretching and strength training all add about as much movement as each other, and a
 * tight feeling often isn't a short muscle, so this mixes them and lets your own ratings say what suits you.
 */
export type Part = 'ease' | 'move' | 'hold' | 'strong';
export const PARTS: { id: Part; name: string; why: string }[] = [
  { id: 'ease', name: 'Ease it', why: 'Steady pressure, so it lets go a little' }, { id: 'move', name: 'Move it', why: 'Gentle movement through its range' },
  { id: 'hold', name: 'Stretch it', why: 'Long enough to count' }, { id: 'strong', name: 'Strengthen it', why: 'Strength at full stretch helps it last' },
];
type Four = Record<Part, string[]>;
const F = (ease: string, move: string, hold: string, strong: string): Four => ({ ease: ease.split(' ').filter(Boolean), move: move.split(' '), hold: hold.split(' '), strong: strong.split(' ') });
/** Best first. Everything here is worth doing; the app works through them so you find out which suit you. */
export const WAYS: Record<Area, Four> = {
  neck: F('neckball rubneck', 'necknod chintuck shrugdrop', 'necktilt levator', 'neckhold chintuck'),
  traps: F('trapball rubneck', 'shrugdrop armcircle necknod', 'trapseat levator necktilt', 'shrugslow wallslide'),
  shoulders: F('rearball armsqueeze', 'towelpass armcircle', 'crossbody chestclasp puppy triceps', 'wallslide proney hang'),
  chest: F('chestball rubchest', 'openbook armcircle towelpass', 'chestdoor chesthigh rollangel chestclasp', 'deeppush wallslide'),
  biceps: F('armsqueeze', 'armcircle towelpass', 'wallbicep floorbicep', 'curllow'),
  triceps: F('armsqueeze', 'armcircle towelpass', 'triceps wallelbow', 'triceplow'),
  wrists: F('forearmball', 'wristkneel', 'wrist prayer', 'wristlower hang'),
  upperback: F('backball rollback', 'rollext catcow chairtwist openbook', 'thread hugreach seattwist', 'proney wallslide birddog'),
  sides: F('latroll', 'catcow openbook armcircle', 'doorlat childside sidebend counter triceps', 'wallslide hang'),
  lowerback: F('belly', 'catcow kneerock tilt', 'child twist doublehug ninety kneehug', 'birddog bridgeslow'),
  stomach: F('belly', 'standback tilt catcow', 'cobra longreach sphinx', 'rolldown'),
  hipflexors: F('hipball', 'hipcircle legswing greatest', 'hipflexor couch bedhang lowlunge lizard', 'kneelift bridgeslow revnordic'),
  glutes: F('gluteball rollglute', 'hipcircle ninetyswitch', 'figurefour pigeon pigeonbed chairfour kneehug', 'bridgeslow sidelift hamhinge'),
  outer: F('rollouter gluteball', 'ninetyswitch hipcircle kneerock', 'ninety90 crosslean figurefour seattwist', 'sidelift bridgeslow'),
  inner: F('rollinner rubthigh', 'frogrock deepsquat ninetyswitch', 'butterfly frog sidelunge straddle happybaby', 'cossackslow adsqueeze'),
  quads: F('rollquad rubthigh', 'heelkick legswing', 'quadstand couch pronequad kneelback', 'revnordic'),
  hamstrings: F('rollham rubthigh', 'hamfloss legswing', 'hamstrap halfsplit doorham seatfold hamstand', 'hamhinge bridgeslow'),
  calves: F('rollcalf rublow', 'anklerock anklecircle', 'calfwall soleus calfstep downdog', 'calfslow'),
  shins: F('rollshin rublow', 'anklecircle anklerock', 'shinkneel shinstand', 'toelift'),
  feet: F('footballroll rublow', 'anklecircle', 'toepull toesit', 'footdome calfslow'),
};
/** What to push against, for the stretches where pushing makes sense. */
export const PUSH: Record<string, string> = {
  hamstrap: 'Press your heel into the strap', halfsplit: 'Press your heel into the floor', doorham: 'Press your heel into the frame', seatfold: 'Press your heels into the floor', hamstand: 'Press your heel into the step',
  hipflexor: 'Drag your back knee forwards, without it moving', couch: 'Press your shin into the wall', lowlunge: 'Drag your knees towards each other', quadstand: 'Press your foot into your hand', pronequad: 'Press your foot into the strap', bedhang: 'Lift your hanging leg an inch',
  figurefour: 'Press your ankle into your knee', pigeon: 'Press your front shin into the floor', pigeonbed: 'Press your shin into the table', chairfour: 'Press your ankle down into your knee', ninety90: 'Press your front shin into the floor',
  butterfly: 'Press your knees up into your hands', frog: 'Squeeze your knees towards each other', sidelunge: 'Press your straight leg into the floor', straddle: 'Press your heels into the floor', calfwall: 'Press the ball of your back foot down', soleus: 'Press the ball of your back foot down', calfstep: 'Press the ball of your foot down',
  chestdoor: 'Press your forearm into the frame', chesthigh: 'Press your forearm into the frame', wallbicep: 'Press your palm into the wall', triceps: 'Press your elbow into your hand', wallelbow: 'Press your elbow into the wall', crossbody: 'Press your arm into the other one', doorlat: 'Pull on the frame', trapseat: 'Try to shrug that shoulder',
  necktilt: 'Press your head very lightly into your hand', levator: 'Press your head very lightly into your hand', wrist: 'Press your fingers into your hand', prayer: 'Press your palms together',
};
export const canPush = (id: string, secs: number) => !!PUSH[id] && secs >= 40;
/** Settle in, then push for 6 and sink for 14, over and over. */
export const SETTLE = 14, PUSHFOR = 6, SINK = 14;
export type Beat = 'settle' | 'push' | 'sink';
export function beatAt(t: number, secs: number): { beat: Beat; n: number } {
  if (t < SETTLE) return { beat: 'settle', n: 0 };
  const u = t - SETTLE, n = Math.floor(u / (PUSHFOR + SINK));
  // Never leave you pushing when the time runs out.
  if (SETTLE + n * (PUSHFOR + SINK) + PUSHFOR + 4 > secs) return { beat: 'sink', n };
  return { beat: u % (PUSHFOR + SINK) < PUSHFOR ? 'push' : 'sink', n: n + 1 };
}

// ───────────── What you've got to hand
export type Gear = 'roller' | 'ball' | 'bar';
export const GEAR: { id: Gear; name: string }[] = [{ id: 'roller', name: 'Foam roller' }, { id: 'ball', name: 'Tennis ball' }, { id: 'bar', name: 'Pull-up bar' }];
const NEEDS: Record<Gear, string[]> = {
  roller: ['rollback', 'rollquad', 'rollcalf', 'rollglute', 'rollext', 'rollangel', 'latroll', 'rollouter', 'rollinner', 'rollham', 'rollshin'],
  ball: ['neckball', 'trapball', 'rearball', 'chestball', 'backball', 'hipball', 'gluteball', 'footballroll', 'forearmball'], bar: ['hang'],
};
/** Some work with a rolled-up towel instead, so they're never ruled out. */
const TOWEL = new Set(['neckball', 'rollext', 'rollangel', 'hipball']);
export const hasGear = (id: string, gear: Gear[]) => TOWEL.has(id) || (Object.keys(NEEDS) as Gear[]).every((g) => gear.includes(g) || !NEEDS[g].includes(id));

// ───────────── What has worked for you
export interface Try { id: string; n: number; rated: number; drop: number; last: number }
/** How each exercise has gone in sessions for this muscle, and how much looser you said you felt afterwards. */
export function tries(logs: StretchLog[], area: Area): Map<string, Try> {
  const out = new Map<string, Try>();
  for (const l of logs) {
    if (l.area !== area) continue;
    const drop = l.before !== undefined && l.after !== undefined ? l.before - l.after : undefined;
    for (const id of new Set(l.items.map((x) => x.id))) {
      const t = out.get(id) ?? { id, n: 0, rated: 0, drop: 0, last: 0 };
      t.n++; t.last = Math.max(t.last, l.start);
      if (drop !== undefined) { t.drop = (t.drop * t.rated + drop) / (t.rated + 1); t.rated++; }
      out.set(id, t);
    }
  }
  return out;
}
/** Ones you've done at least twice with ratings, that left you looser. */
export const helped = (logs: StretchLog[], area: Area): Try[] => [...tries(logs, area).values()].filter((t) => t.rated >= 2 && t.drop >= 0.5).sort((a, b) => b.drop - a.drop);
/** How much to believe a pattern, from how many times it's happened. Two good sessions might just be two good days. */
export const sureness = (n: number) => (n < 4 ? 'Early days' : n < 8 ? 'Looking good' : 'Pretty sure');
export interface Helped { name: string; /** Sessions you rated, one way or another. */ n: number; looser: number; tighter: number; /** Average drop out of ten, where you rated before and after. */ drop: number | null }
/** Whole routines and muscle sessions, by how you said they left you. Needs two ratings before it says anything. */
export function routinesHelped(logs: StretchLog[]): Helped[] {
  const m = new Map<string, { n: number; looser: number; tighter: number; drops: number[] }>();
  for (const l of logs) {
    const d = l.before !== undefined && l.after !== undefined ? l.before - l.after : undefined;
    if (d === undefined && l.feel === undefined) continue;
    const x = m.get(l.name) ?? { n: 0, looser: 0, tighter: 0, drops: [] }; m.set(l.name, x); x.n++;
    if (d !== undefined ? d > 0 : l.feel === 3) x.looser++; if (d !== undefined ? d < 0 : l.feel === 1) x.tighter++; if (d !== undefined) x.drops.push(d);
  }
  return [...m].filter(([, x]) => x.n >= 2).map(([name, x]) => ({ name, n: x.n, looser: x.looser, tighter: x.tighter, drop: x.drops.length >= 2 ? Math.round((x.drops.reduce((a, b) => a + b, 0) / x.drops.length) * 10) / 10 : null })).sort((a, b) => b.looser / b.n - a.looser / a.n || b.n - a.n);
}
/** Anything new first, until you've tried them all; then the ones that helped most, but never the same one twice running. */
export function order(ids: string[], seen: Map<string, Try>): string[] {
  const latest = Math.max(0, ...ids.map((id) => seen.get(id)?.last ?? 0));
  const score = (id: string) => { const t = seen.get(id); return !t ? 100 : (t.last === latest && ids.length > 1 ? -50 : 0) + (t.rated ? t.drop : 0); };
  return ids.map((id, i) => ({ id, i, s: score(id), last: seen.get(id)?.last ?? 0 })).sort((a, b) => b.s - a.s || a.last - b.last || a.i - b.i).map((x) => x.id);
}

export type Len = 1 | 2 | 3;
export interface Dose extends Item { part: Part }
/**
 * The session for one muscle. Quick is one move, one stretch and one strengthener; normal adds easing and a second
 * stretch; long does it all for longer. `swap` picks a different exercise for a part, `[ease, move, hold, second hold, strong]`.
 */
export function loosen(area: Area, len: Len, gear: Gear[], logs: StretchLog[] = [], swap: number[] = []): Dose[] {
  const w = WAYS[area], seen = tries(logs, area), out: Dose[] = [], used = new Set<string>();
  const pick = (part: Part, by: number, secs: number, first = false) => {
    const l = order(w[part].filter((id) => hasGear(id, gear)), seen).filter((id) => !used.has(id));
    if (!l.length) return;
    const id = l[((by % l.length) + l.length) % l.length];
    used.add(id);
    const s = part === 'hold' ? secs : Math.min(secs, Math.max(30, stretch(id).secs));
    out.push({ id, part, secs: s, ...(part === 'hold' && !first && canPush(id, s) ? { pr: true } : {}) });
  };
  const n = (i: number) => swap[i] ?? 0;
  if (len > 1) { const had = out.length; pick('ease', n(0), len === 3 ? 60 : 45); if (out.length === had && w.move.length > 1) pick('move', n(0) + 1, 40); }
  pick('move', n(1), len === 3 ? 45 : 30);
  pick('hold', n(2), len === 1 ? 45 : len === 2 ? 60 : 90);
  if (len > 1) pick('hold', n(3), len === 2 ? 45 : 75, len === 2);
  pick('strong', n(4), len === 3 ? 45 : 30);
  return out;
}
export const loosenMins = (d: Item[]) => Math.max(1, Math.round(routineSecs(d) / 60));

/** What usually sits behind it, and what to change, in plain words. */
export interface About { why: string; day: string; see?: string }
export const ABOUT: Record<Area, About> = {
  neck: { why: 'Hours of holding your head still, stress, and sleeping awkwardly.', day: 'Bring your screen up to eye level, and look away and move your neck every half hour.', see: 'the pain runs down an arm, your hand feels weak or numb, or it followed a knock or fall' },
  traps: { why: 'Shoulders creeping up when you’re concentrating, cold or stressed, and carrying bags on one side.', day: 'Rest your forearms on the desk, and drop your shoulders every time you check your phone.', see: 'it comes with chest pain or spreads down your arm' },
  shoulders: { why: 'Lots of pressing without much pulling, and arms that rarely go overhead.', day: 'Reach overhead a few times a day, and match every press with a row.', see: 'you can’t lift your arm, or it hurts at night' },
  chest: { why: 'Heavy pressing, and long spells with your arms in front of you.', day: 'Stand in a doorway and open your chest whenever you walk through one.', see: 'it’s a tight or crushing feeling inside your chest. That’s an emergency, so call 999' },
  biceps: { why: 'Curls and pulling, and stopping short of straight arms.', day: 'Finish every curl and pull-up with straight arms.' },
  triceps: { why: 'Pressing and dips, and not much time with your elbows overhead.', day: 'Do one overhead triceps move each week, light and slow.' },
  wrists: { why: 'Typing, gaming, gripping bars and phones.', day: 'Shake your hands out every half hour, and keep your wrists straight when you type.', see: 'your fingers tingle or go numb, especially at night' },
  upperback: { why: 'Sitting in one shape for hours.', day: 'Change position every half hour. The best posture is the next one.' },
  sides: { why: 'Pull-ups, rows and pulldowns.', day: 'Let your arms go right up at the top of every pulldown.' },
  lowerback: { why: 'Sitting still, a sudden jump in lifting, stress and poor sleep. It feels stiff far more often than it’s damaged.', day: 'Keep moving. Short walks through the day do more than rest.', see: 'it goes down your leg with numbness or weakness. If you’re numb between your legs, or have trouble peeing or pooing, go to A&E' },
  stomach: { why: 'Ab work, coughing, and holding your stomach in.', day: 'Let it go when you breathe. A few slow belly breaths an hour is plenty.', see: 'it’s pain rather than tightness, or there’s a lump' },
  hipflexors: { why: 'Sitting, sprinting, kicking and lots of leg raises. They’re often tired as much as short.', day: 'Stand up every half hour, and train them as well as stretching them.', see: 'it pinches or clicks painfully deep in your groin' },
  glutes: { why: 'Sitting on them all day, then asking a lot of them.', day: 'Take the stairs, and keep your wallet out of your back pocket.', see: 'it goes down your leg with tingling or numbness' },
  outer: { why: 'Running, cycling and single-leg work that’s gone up quickly.', day: 'Build up your distance slowly, and don’t hang on one hip when you stand.' },
  inner: { why: 'Wide squats, football, and never moving sideways.', day: 'Warm up with a few side lunges.', see: 'it hurts when you cough, or there’s a lump in your groin' },
  quads: { why: 'Squats, lunges, cycling and stairs.', day: 'Work them through their full range, and give them a couple of days between hard sessions.', see: 'your knee swells or gives way' },
  hamstrings: { why: 'Sprinting, deadlifts and sitting. They often feel tight because they’re weak at full stretch.', day: 'Do a slow hinge every week. It loosens them as well as stretching does.', see: 'it was a sudden sharp pull, or there’s bruising' },
  calves: { why: 'Running, jumping, and shoes with a heel.', day: 'Let your heels sink off a step while the kettle boils.', see: 'one calf is swollen, hot, red or painful. That can be a clot, so get help today' },
  shins: { why: 'Running more than you’re used to, hills and hard ground.', day: 'Add distance slowly, and change old trainers.', see: 'one spot on the bone hurts to touch, or it hurts at rest' },
  feet: { why: 'Long days standing, thin soles, and tight calves.', day: 'Roll a ball under your foot while you brush your teeth.', see: 'the first steps in the morning are painful for more than a few weeks' },
};

// ───────────── Goals that run over weeks
export interface Goal { id: string; name: string; about: string; test: string; perWeek: number; weeks: number; areas: Area[]; /** Sessions to rotate through. Each is in order of importance, so a quick one keeps what matters. */ days: { name: string; list: string[] }[] }
const D = (name: string, list: string) => ({ name, list: list.split(' ') });
export const GOALS: Goal[] = [
  { id: 'loose', name: 'Loosen up all over', about: 'Every part of you, over four short sessions a week. Start here if everything’s tight.', test: 'toes', perWeek: 4, weeks: 6, areas: AREAS.map((a) => a.id), days: [
    D('Hips and thighs', 'hipflexor hamstrap figurefour butterfly quadstand hipcircle hamfloss bridgeslow cossackslow ninety90'), D('Back, sides and stomach', 'catcow thread doorlat twist cobra kneerock child birddog wallslide longreach'),
    D('Neck, shoulders, chest and arms', 'necktilt chestdoor crossbody trapseat triceps wallbicep towelpass proney shrugdrop chesthigh'), D('Lower legs, feet and wrists', 'calfwall soleus toepull wrist shinkneel anklerock calfslow prayer footdome toelift')] },
  { id: 'toes', name: 'Touch your toes', about: 'Hamstrings, calves and back, with slow hinges to make it stick.', test: 'toes', perWeek: 3, weeks: 6, areas: ['hamstrings', 'calves', 'lowerback'], days: [D('Hamstrings first', 'hamstrap hamhinge seatfold hamfloss calfwall fold child bridgeslow'), D('Folding', 'halfsplit hamfloss doorham hamhinge downdog fold calfstep birddog')] },
  { id: 'front', name: 'Front splits', about: 'Hamstrings on the front leg, hip and thigh on the back one. Expect months, not weeks.', test: 'front', perWeek: 3, weeks: 12, areas: ['hipflexors', 'hamstrings', 'quads'], days: [D('Back leg', 'couch hipflexor halfsplit greatest revnordic lizard kneelift bridgeslow'), D('Front leg', 'halfsplit hamstrap hipflexor legswing hamhinge doorham lizard kneelift')] },
  { id: 'side', name: 'Side splits', about: 'Inner thighs and hips, both stretched and strengthened. Expect months, not weeks.', test: 'side', perWeek: 3, weeks: 12, areas: ['inner', 'outer', 'glutes'], days: [D('Frog', 'frog cossackslow straddle frogrock butterfly ninety90 adsqueeze sidelift'), D('Wide legs', 'straddle sidelunge frog ninetyswitch cossackslow butterfly deepsquat adsqueeze')] },
  { id: 'squat', name: 'Sit in a deep squat', about: 'Ankles, hips and inner thighs, so you can sit right down with your heels flat.', test: 'wall', perWeek: 4, weeks: 6, areas: ['calves', 'inner', 'glutes'], days: [D('Ankles', 'anklerock deepsquat soleus calfslow butterfly toelift calfstep ninetyswitch'), D('Hips', 'deepsquat frog cossackslow anklerock pigeon ninetyswitch soleus bridgeslow')] },
  { id: 'over', name: 'Arms straight overhead', about: 'Shoulders, lats, chest and upper back, for pressing, hanging and handstands.', test: 'over', perWeek: 4, weeks: 6, areas: ['shoulders', 'sides', 'chest', 'upperback'], days: [D('Lats and upper back', 'doorlat wallslide rollext wallelbow proney puppy childside catcow'), D('Chest and shoulders', 'chestdoor towelpass proney puppy rollangel triceps wallslide openbook')] },
  { id: 'desk', name: 'Undo the desk', about: 'Hips, chest, neck and upper back: the places that stiffen up when you sit all day.', test: 'neck', perWeek: 4, weeks: 4, areas: ['hipflexors', 'chest', 'neck', 'traps', 'upperback'], days: [D('Hips and back', 'hipflexor openbook bridgeslow catcow couch figurefour thread kneelift'), D('Neck, chest and shoulders', 'chestdoor trapseat wallslide necktilt chintuck rollext levator proney')] },
];
export const goalOf = (id?: string) => GOALS.find((g) => g.id === id);
export interface GoalState { id: string; start: string }
/** Sessions done since you started, counting at most one a day. */
export const sessionsDone = (g: GoalState, logs: StretchLog[]) => new Set(logs.filter((l) => l.goal === g.id && l.day >= g.start).map((l) => l.day)).size;
export const totalOf = (g: Goal) => g.perWeek * g.weeks;
/** Three stages: holds get longer, then pushing and relaxing joins in, then longer again. */
export const stageOf = (g: Goal, done: number): 1 | 2 | 3 => (done < totalOf(g) / 3 ? 1 : done < (totalOf(g) * 2) / 3 ? 2 : 3);
export const STAGES = ['Getting used to it', 'Going further', 'Making it yours'];
export function goalSession(g: Goal, done: number, len: Len, gear: Gear[]): Routine {
  const day = g.days[done % g.days.length], stage = stageOf(g, done), keep = len === 1 ? 4 : len === 2 ? 7 : day.list.length;
  const hold = [40, 50, 60][stage - 1] + (len === 3 ? 15 : len === 1 ? -5 : 0);
  const items = day.list.filter((id) => hasGear(id, gear)).slice(0, keep).map((id): Item => {
    const s = stretch(id), still = s.sort === 'stretch' || s.sort === 'yoga', secs = still ? hold : Math.min(45, Math.max(30, s.secs - 5 + stage * 5));
    return { id, secs, ...(still && stage > 1 && canPush(id, secs) ? { pr: true } : {}) };
  });
  // Moving first, then stretching and strengthening, lying down last.
  const rank = (x: Item) => (stretch(x.id).sort === 'move' ? 0 : 1) * 3 + stretch(x.id).level;
  return { id: 'goal', name: `${g.name}: ${day.name.charAt(0).toLowerCase()}${day.name.slice(1)}`, about: `Session ${Math.min(done + 1, totalOf(g))} of ${totalOf(g)}. ${STAGES[stage - 1]}.`, items: [...items].sort((a, b) => rank(a) - rank(b)) };
}
/** Time to measure again: when you start, then every two weeks. */
export const checkDue = (test: string, flex: { day: string; test: string }[], today: string) => { const last = flex.filter((f) => f.test === test).map((f) => f.day).sort().at(-1); return !last || last <= addDays(today, -14); };
/** How many of this week's sessions are done. */
export const goalWeek = (g: GoalState, logs: StretchLog[], monday: string) => new Set(logs.filter((l) => l.goal === g.id && l.day >= monday && l.day >= g.start).map((l) => l.day)).size;
