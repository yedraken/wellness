import type { Exercise, LoadKind, Muscle, Pattern } from './types';

type Extra = Partial<Pick<Exercise, 'anchor' | 'lazy' | 'sides' | 'harder' | 'note'>>;
const list: Exercise[] = [];
const M = (s: string) => (s ? (s.split(' ') as Muscle[]) : []);
/** needs: "a+b|c" = (a and b) or c. "" = nothing. */
const N = (s: string) => s.split('|').map((x) => (x ? x.split('+') : []));
const ex = (id: string, name: string, pattern: Pattern, kind: LoadKind, needs: string, primary: string, secondary: string, cues: string[], extra: Extra = {}) =>
  list.push({ id, name, pattern, kind, needs: N(needs), primary: M(primary), secondary: M(secondary), cues, ...extra });

const ANCHOR_CHECK = 'Tug the anchor hard before each set. Never face a stretched band that could slip.';

// ───────────── Chest
ex('bench', 'Barbell bench press', 'hpush', 'barbell', 'barbell+bench+rack|barbell+incline+rack', 'chest', 'triceps shoulders', ['Squeeze your shoulder blades back and down', 'Lower to mid-chest, elbows about 45° out', 'Use safeties or a spotter near your limit']);
ex('dbbench', 'Dumbbell bench press', 'hpush', 'dumbbell', 'dumbbells+bench|dumbbells+incline', 'chest', 'triceps shoulders', ['Lower until you feel a stretch across your chest', 'Press up and slightly in']);
ex('chestpress', 'Machine chest press', 'hpush', 'machine', 'chestpress', 'chest', 'triceps shoulders', ['Set the seat so the handles line up with mid-chest', 'Keep your back on the pad']);
ex('smithbench', 'Smith machine bench press', 'hpush', 'barbell', 'smith+bench|smith+incline', 'chest', 'triceps shoulders', ['Set the safety stops first', 'Touch mid-chest, then press']);
ex('incdb', 'Incline dumbbell press', 'ipush', 'dumbbell', 'dumbbells+incline', 'chest', 'shoulders triceps', ['Bench at about 30°', 'Keep your wrists stacked over your elbows']);
ex('incbar', 'Incline barbell press', 'ipush', 'barbell', 'barbell+incline+rack', 'chest', 'shoulders triceps', ['Bench at about 30°', 'Lower to your upper chest']);
ex('lmpress', 'Landmine press', 'ipush', 'barbell', 'landmine+barbell', 'shoulders chest', 'triceps abs', ['Lean slightly into the bar', 'Press up and forward'], { sides: true });
ex('cablefly', 'Cable fly', 'fly', 'machine', 'cable', 'chest', 'shoulders', ['Soft elbows, as if hugging a tree', 'Pause when your hands meet']);
ex('pecdeck', 'Pec deck', 'fly', 'machine', 'pecdeck', 'chest', '', ['Handles at chest height', 'Slow on the way back']);
ex('dbfly', 'Dumbbell fly', 'fly', 'dumbbell', 'dumbbells+bench|dumbbells+incline', 'chest', 'shoulders', ['Go light', 'Stop when your elbows reach bench height']);
ex('dip', 'Dip', 'hpush', 'bodyweight', 'dipbars', 'chest triceps', 'shoulders', ['Lean forward a little for chest', 'Stop when your upper arms are level with the floor']);
ex('bandpushup', 'Banded push-up', 'hpush', 'band', 'loop', 'chest', 'triceps shoulders abs', ['Loop across your upper back, one end under each palm', 'Keep a straight line from head to heels'], { lazy: true });
ex('bandpress', 'Standing band chest press', 'hpush', 'band', 'loop+anchor', 'chest', 'triceps shoulders', ['Anchor behind you at chest height', 'Stagger your feet and press straight out', ANCHOR_CHECK], { anchor: true });
ex('bandfloorpress', 'Band floor press', 'hpush', 'band', 'loop', 'chest', 'triceps', ['Lie on the band, with it across your upper back', 'Press up from elbows on the floor'], { lazy: true });
ex('bandincpress', 'Band incline press', 'ipush', 'band', 'loop', 'chest shoulders', 'triceps', ['Loop behind your upper back, under your armpits', 'Press up and forward at about 45°'], { lazy: true });
ex('bandfly', 'Band fly', 'fly', 'band', 'loop+anchor', 'chest', 'shoulders', ['Anchor at chest height, one arm at a time', 'Sweep across to your midline', ANCHOR_CHECK], { anchor: true, sides: true });
ex('squeezefly', 'Lying band fly', 'fly', 'band', 'loop', 'chest', 'shoulders', ['Lie on the band with an end in each hand', 'Sweep your arms up until your hands meet'], { lazy: true });
ex('pushup', 'Push-up', 'hpush', 'bodyweight', '', 'chest', 'triceps shoulders abs', ['Hands just wider than your shoulders', 'Chest to a fist off the floor'], { lazy: true, harder: 'feetuppushup' });
ex('kneepushup', 'Knee push-up', 'hpush', 'bodyweight', '', 'chest', 'triceps shoulders', ['Straight line from knees to head', 'Lower under control'], { lazy: true, harder: 'pushup' });
ex('feetuppushup', 'Feet-raised push-up', 'ipush', 'bodyweight', '', 'chest', 'shoulders triceps abs', ['Feet on a sofa or step', 'Don’t let your hips sag'], { lazy: true });

// ───────────── Back
ex('pullup', 'Pull-up', 'vpull', 'bodyweight', 'pullupbar', 'lats', 'biceps upperback', ['Start from a full hang', 'Drive your elbows to your ribs']);
ex('assistpull', 'Assisted pull-up', 'vpull', 'bodyweight', 'assistpull|pullupbar+loop', 'lats', 'biceps upperback', ['Use just enough help to hit the reps', 'With a band: hitch it over the bar and stand in the loop'], { harder: 'pullup' });
ex('pulldown', 'Lat pulldown', 'vpull', 'machine', 'latpulldown', 'lats', 'biceps upperback', ['Lean back slightly', 'Pull to your collarbone, not behind your neck']);
ex('cablepulldown', 'Kneeling cable pulldown', 'vpull', 'machine', 'cable', 'lats', 'biceps', ['Kneel facing the stack', 'Elbows down to your ribs']);
ex('row', 'Barbell row', 'hpull', 'barbell', 'barbell', 'upperback lats', 'biceps lowerback reardelts', ['Hinge to about 45° with a flat back', 'Pull to your belly button']);
ex('dbrow', 'One-arm dumbbell row', 'hpull', 'dumbbell', 'dumbbells', 'lats upperback', 'biceps reardelts', ['Brace your free hand on a bench or rack', 'Pull your elbow towards your hip'], { sides: true });
ex('csrow', 'Chest-supported dumbbell row', 'hpull', 'dumbbell', 'dumbbells+incline', 'upperback lats', 'biceps reardelts', ['Chest on a 30° bench', 'Squeeze your shoulder blades for a beat']);
ex('cablerow', 'Seated cable row', 'hpull', 'machine', 'cablerow|cable', 'upperback lats', 'biceps reardelts', ['Sit tall, don’t rock', 'Pull to your stomach']);
ex('rowmachine', 'Machine row', 'hpull', 'machine', 'rowmachine', 'upperback lats', 'biceps', ['Chest stays on the pad', 'Let your shoulders reach forward between reps']);
ex('bandrow', 'Seated band row', 'hpull', 'band', 'loop', 'upperback lats', 'biceps reardelts', ['Sit with legs out and loop the band round your feet', 'Pull to your ribs and pause'], { lazy: true });
ex('bandbentrow', 'Bent-over band row', 'hpull', 'band', 'loop', 'lats upperback', 'biceps lowerback', ['Stand on the band and hinge with a flat back', 'Widen your feet to make it harder'], { lazy: true });
ex('bandpulldown', 'Kneeling band pulldown', 'vpull', 'band', 'loop+anchor', 'lats', 'biceps upperback', ['Anchor over the top of a door', 'Kneel and pull your elbows to your ribs', ANCHOR_CHECK], { anchor: true });
ex('bandpullover', 'Band straight-arm pulldown', 'vpull', 'band', 'loop+anchor', 'lats', 'triceps', ['High anchor, arms nearly straight', 'Sweep your hands to your thighs', ANCHOR_CHECK], { anchor: true });
ex('bandlatpull', 'Overhead band pull-down', 'vpull', 'band', 'loop', 'lats', 'upperback reardelts', ['Hold the band overhead with taut arms', 'Pull it apart and down to your collarbone'], { lazy: true, note: 'Without an anchor nothing fully replaces a pulldown. This keeps your lats working until you can get to one.' });

// ───────────── Shoulders
ex('ohp', 'Barbell overhead press', 'vpush', 'barbell', 'barbell+rack', 'shoulders', 'triceps abs', ['Squeeze your glutes, ribs down', 'Move your head through once the bar passes']);
ex('dbohp', 'Seated dumbbell press', 'vpush', 'dumbbell', 'dumbbells+incline|dumbbells+bench', 'shoulders', 'triceps', ['Back supported if you can', 'Lower to ear height']);
ex('shoulderpress', 'Machine shoulder press', 'vpush', 'machine', 'shoulderpress', 'shoulders', 'triceps', ['Handles start at shoulder height', 'Don’t shrug at the top']);
ex('bandohp', 'Band overhead press', 'vpush', 'band', 'loop', 'shoulders', 'triceps abs', ['Stand on the band and hold it at your shoulders', 'Press up without leaning back'], { lazy: true });
ex('pikepushup', 'Pike push-up', 'vpush', 'bodyweight', '', 'shoulders', 'triceps chest', ['Hips high, head between your arms', 'Lower the top of your head towards the floor'], { lazy: true });
ex('dblateral', 'Dumbbell lateral raise', 'lateral', 'dumbbell', 'dumbbells', 'shoulders', '', ['Lead with your elbows', 'Stop at shoulder height']);
ex('cablelateral', 'Cable lateral raise', 'lateral', 'machine', 'cable', 'shoulders', '', ['Cable runs behind or in front of you', 'Slow on the way down'], { sides: true });
ex('lateralmachine', 'Machine lateral raise', 'lateral', 'machine', 'lateralmachine', 'shoulders', '', ['Push with your elbows, not your hands']);
ex('bandlateral', 'Band lateral raise', 'lateral', 'band', 'loop', 'shoulders', '', ['Stand on one end, lift with the opposite hand', 'Use your lightest band'], { lazy: true, sides: true });
ex('dbreverse', 'Dumbbell reverse fly', 'reardelt', 'dumbbell', 'dumbbells', 'reardelts', 'upperback', ['Hinge until your chest faces the floor', 'Little fingers lead']);
ex('facepull', 'Cable face pull', 'reardelt', 'machine', 'cable', 'reardelts upperback', 'shoulders', ['Rope to eye level', 'Finish with your knuckles pointing back']);
ex('revpec', 'Reverse pec deck', 'reardelt', 'machine', 'pecdeck', 'reardelts', 'upperback', ['Chest on the pad', 'Open your arms wide, not back']);
ex('bandpullapart', 'Band pull-apart', 'reardelt', 'band', 'loop', 'reardelts upperback', '', ['Arms straight at chest height', 'Pull until the band touches your chest'], { lazy: true });
ex('bandfacepull', 'Band face pull', 'reardelt', 'band', 'loop+anchor', 'reardelts upperback', 'shoulders', ['Anchor at face height', 'Pull towards your ears', ANCHOR_CHECK], { anchor: true });

// ───────────── Arms
ex('dbcurl', 'Dumbbell curl', 'curl', 'dumbbell', 'dumbbells', 'biceps', 'forearms', ['Elbows stay by your sides', 'Lower for a slow count of two']);
ex('ezcurl', 'EZ-bar curl', 'curl', 'barbell', 'ezbar|barbell', 'biceps', 'forearms', ['Don’t swing', 'Full stretch at the bottom']);
ex('cablecurl', 'Cable curl', 'curl', 'machine', 'cable', 'biceps', 'forearms', ['Step back so there’s tension at the bottom']);
ex('preachercurl', 'Preacher curl', 'curl', 'machine', 'preacher', 'biceps', '', ['Armpits over the pad', 'Stop just short of locking out']);
ex('bandcurl', 'Band curl', 'curl', 'band', 'loop', 'biceps', 'forearms', ['Stand on the band', 'Wider feet make it harder'], { lazy: true });
ex('pushdown', 'Cable push-down', 'triceps', 'machine', 'cable', 'triceps', '', ['Pin your elbows to your sides', 'Lock out and squeeze']);
ex('dbtriceps', 'Overhead dumbbell extension', 'triceps', 'dumbbell', 'dumbbells', 'triceps', '', ['Elbows point up', 'Lower behind your head slowly']);
ex('skull', 'Lying triceps extension', 'triceps', 'barbell', 'ezbar+bench|barbell+bench', 'triceps', '', ['Lower to just behind your head', 'Keep your upper arms still']);
ex('bandtriceps', 'Overhead band extension', 'triceps', 'band', 'loop', 'triceps', '', ['Stand on one end, band behind your back', 'Elbows point up, press to straight'], { lazy: true });
ex('bandpushdown', 'Band push-down', 'triceps', 'band', 'loop+anchor', 'triceps', '', ['High anchor', 'Elbows pinned, push to straight', ANCHOR_CHECK], { anchor: true });
ex('closepushup', 'Close-hand push-up', 'triceps', 'bodyweight', '', 'triceps chest', 'shoulders abs', ['Hands under your chest', 'Elbows brush your ribs'], { lazy: true });
ex('wristcurl', 'Dumbbell wrist curl', 'grip', 'dumbbell', 'dumbbells', 'forearms', '', ['Forearms on your thighs', 'Let the weight roll to your fingers']);
ex('farmer', 'Farmer’s carry', 'carry', 'time', 'dumbbells|kettlebells|trapbar', 'forearms', 'upperback abs', ['Heavy, tall and steady', 'Short, quick steps']);
ex('bandwrist', 'Band wrist curl', 'grip', 'band', 'loop', 'forearms', '', ['Stand on the band, forearms on your thighs if seated', 'Curl only at the wrist'], { lazy: true });

// ───────────── Quads
ex('squat', 'Barbell back squat', 'squat', 'barbell', 'barbell+rack', 'quads glutes', 'hamstrings lowerback abs', ['Brace before you go down', 'Knees track over your toes', 'Set the safety bars']);
ex('gobletsquat', 'Goblet squat', 'squat', 'dumbbell', 'dumbbells|kettlebells', 'quads glutes', 'abs', ['Hold the weight at your chest', 'Sit down between your knees']);
ex('legpress', 'Leg press', 'squat', 'machine', 'legpress', 'quads glutes', 'hamstrings', ['Lower back stays on the pad', 'Don’t snap your knees straight']);
ex('hacksquat', 'Hack squat', 'squat', 'machine', 'hacksquat', 'quads', 'glutes', ['Feet mid-platform', 'Go as deep as you can control']);
ex('smithsquat', 'Smith machine squat', 'squat', 'barbell', 'smith', 'quads glutes', '', ['Feet slightly in front of the bar', 'Set the stops']);
ex('dblunge', 'Dumbbell split squat', 'lunge', 'dumbbell', 'dumbbells', 'quads glutes', 'hamstrings', ['Most of your weight on the front foot', 'Back knee towards the floor'], { sides: true });
ex('bss', 'Bulgarian split squat', 'lunge', 'dumbbell', 'dumbbells+bench|dumbbells+incline', 'quads glutes', 'hamstrings', ['Back foot on the bench', 'Go light: this one bites'], { sides: true });
ex('legextm', 'Leg extension', 'legext', 'machine', 'legext', 'quads', '', ['Knees line up with the pivot', 'Pause at the top']);
ex('bandsquat', 'Band front squat', 'squat', 'band', 'loop', 'quads glutes', 'abs', ['Stand in the loop, other end at your shoulders', 'Sit deep, chest up'], { lazy: true });
ex('bandlunge', 'Band split squat', 'lunge', 'band', 'loop', 'quads glutes', 'hamstrings', ['Front foot on the band, other end over your shoulders', 'Straight down, straight up'], { lazy: true, sides: true });
ex('bandlegext', 'Band leg extension', 'legext', 'band', 'loop+anchor', 'quads', '', ['Anchor low behind your chair, loop round your ankle', 'Straighten and pause', ANCHOR_CHECK], { anchor: true, sides: true });
ex('tke', 'Band squat hold and pulse', 'legext', 'band', 'loop', 'quads', 'glutes', ['Stand in the loop as for a front squat', 'Stay in the bottom half and pulse'], { lazy: true });
ex('bwsquat', 'Bodyweight squat', 'squat', 'bodyweight', '', 'quads glutes', '', ['Heels down', 'Three seconds down'], { lazy: true, harder: 'bwsplit' });
ex('bwsplit', 'Bodyweight split squat', 'lunge', 'bodyweight', '', 'quads glutes', 'hamstrings', ['Hold a wall for balance', 'Front heel stays down'], { lazy: true, sides: true });
ex('wallsit', 'Wall sit', 'legext', 'time', '', 'quads', 'glutes', ['Thighs level with the floor', 'Breathe'], { lazy: true });

// ───────────── Hamstrings, glutes, lower back
ex('rdl', 'Romanian deadlift', 'hinge', 'barbell', 'barbell', 'hamstrings glutes', 'lowerback forearms', ['Push your hips back, soft knees', 'Stop when your hamstrings are tight, not at the floor']);
ex('dbrdl', 'Dumbbell Romanian deadlift', 'hinge', 'dumbbell', 'dumbbells', 'hamstrings glutes', 'lowerback', ['Weights slide down your thighs', 'Flat back all the way']);
ex('deadlift', 'Deadlift', 'hinge', 'barbell', 'barbell', 'hamstrings glutes lowerback', 'upperback forearms quads', ['Bar over mid-foot', 'Push the floor away', 'Reset every rep']);
ex('trapdl', 'Trap-bar deadlift', 'hinge', 'barbell', 'trapbar', 'glutes quads hamstrings', 'upperback forearms', ['Stand in the middle', 'Stand up tall, don’t lean back']);
ex('kbswing', 'Kettlebell swing', 'hinge', 'dumbbell', 'kettlebells', 'glutes hamstrings', 'lowerback abs', ['Snap your hips; your arms are just ropes']);
ex('legcurlm', 'Leg curl', 'legcurl', 'machine', 'legcurl', 'hamstrings', 'calves', ['Pad just above your heels', 'Slow on the way back']);
ex('hipthrust', 'Barbell hip thrust', 'glute', 'barbell', 'barbell+bench', 'glutes', 'hamstrings', ['Upper back on the bench, bar padded', 'Finish with shins upright']);
ex('hipthrustm', 'Machine hip thrust', 'glute', 'machine', 'hipthrust', 'glutes', 'hamstrings', ['Pause at the top']);
ex('dbbridge', 'Dumbbell glute bridge', 'glute', 'dumbbell', 'dumbbells', 'glutes', 'hamstrings', ['Weight on your hips', 'Drive through your heels']);
ex('cablekick', 'Cable kickback', 'glute', 'machine', 'cable', 'glutes', 'hamstrings', ['Kick back, not up', 'Don’t arch your back'], { sides: true });
ex('backextb', 'Back extension', 'backext', 'bodyweight', 'backext', 'lowerback glutes', 'hamstrings', ['Pad below your hip bones', 'Stop when your body is straight']);
ex('bandrdl', 'Band Romanian deadlift', 'hinge', 'band', 'loop', 'hamstrings glutes', 'lowerback', ['Stand on the band, hold the other end', 'Hips back, flat back'], { lazy: true });
ex('bandgm', 'Band good morning', 'backext', 'band', 'loop', 'lowerback hamstrings', 'glutes', ['Stand in the loop, other end across your upper back', 'Bow with a flat back'], { lazy: true });
ex('bandlegcurl', 'Band leg curl', 'legcurl', 'band', 'loop+anchor', 'hamstrings', 'calves', ['Low anchor, loop round your ankle, lie face down', 'Heel to your bum', ANCHOR_CHECK], { anchor: true, sides: true });
ex('slidercurl', 'Sliding leg curl', 'legcurl', 'bodyweight', '', 'hamstrings', 'glutes', ['Heels on a towel or socks on a smooth floor', 'Hips stay up as your heels slide'], { lazy: true });
ex('bandbridge', 'Band hip thrust', 'glute', 'band', 'loop', 'glutes', 'hamstrings', ['Band across your hips, held down by your hands or feet', 'Pause at the top'], { lazy: true });
ex('bridge', 'Single-leg glute bridge', 'glute', 'bodyweight', '', 'glutes', 'hamstrings', ['Drive through one heel', 'Keep your hips level'], { lazy: true, sides: true });
ex('superman', 'Superman hold', 'backext', 'time', '', 'lowerback', 'glutes upperback', ['Lift your arms and legs just off the floor', 'Look down, long neck'], { lazy: true });

// ───────────── Calves
ex('calfm', 'Machine calf raise', 'calf', 'machine', 'calfmachine', 'calves', '', ['Full stretch at the bottom', 'Pause at the top']);
ex('calfpress', 'Leg-press calf raise', 'calf', 'machine', 'legpress', 'calves', '', ['Balls of your feet on the edge', 'Keep the safety catches in']);
ex('dbcalf', 'Dumbbell calf raise', 'calf', 'dumbbell', 'dumbbells', 'calves', '', ['Stand on a step or plate', 'One leg if it’s easy'], {});
ex('bandcalf', 'Seated band calf press', 'calf', 'band', 'loop', 'calves', '', ['Legs out, loop round the balls of your feet', 'Point your toes slowly'], { lazy: true });
ex('bwcalf', 'Single-leg calf raise', 'calf', 'bodyweight', '', 'calves', '', ['Use a stair', 'Two seconds up, two down'], { lazy: true, sides: true });

// ───────────── Abs
ex('cablecrunch', 'Cable crunch', 'abs', 'machine', 'cable', 'abs', '', ['Curl your ribs to your hips', 'Hips stay still']);
ex('abmachine', 'Machine crunch', 'abs', 'machine', 'abmachine', 'abs', '', ['Exhale as you curl']);
ex('legraise', 'Hanging knee raise', 'abs', 'bodyweight', 'pullupbar', 'abs', 'forearms', ['Curl your hips up, don’t swing']);
ex('plank', 'Plank', 'abs', 'time', '', 'abs', 'shoulders', ['Squeeze your glutes', 'Ribs down, breathe'], { lazy: true });
ex('deadbug', 'Dead bug', 'abs', 'bodyweight', '', 'abs', '', ['Lower back pressed into the floor', 'Opposite arm and leg'], { lazy: true, sides: true });
ex('bandpallof', 'Band anti-twist press', 'abs', 'band', 'loop+anchor', 'abs', 'shoulders', ['Stand side-on to a chest-height anchor', 'Press out and don’t let it turn you', ANCHOR_CHECK], { anchor: true, sides: true });
ex('banddeadbug', 'Band dead bug', 'abs', 'band', 'loop', 'abs', 'lats', ['Hold the band taut over your chest', 'Lower one leg at a time'], { lazy: true, sides: true });

export const EXERCISES: readonly Exercise[] = list;
const byId = new Map(list.map((e) => [e.id, e]));
export const findExercise = (id: string): Exercise | undefined => byId.get(id);
/** Never throws: a newer version on another device may have synced an exercise this one doesn't know. */
export const exercise = (id: string): Exercise =>
  byId.get(id) ?? { id, name: id, pattern: 'abs', primary: [], secondary: [], kind: 'bodyweight', needs: [['unknown']], cues: [] };
