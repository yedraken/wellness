import type { Exercise, LoadKind, Muscle, Pattern } from './types';

type Extra = Partial<Pick<Exercise, 'plusBand' | 'anchor' | 'lazy' | 'sides' | 'harder' | 'note' | 'move' | 'range'>>;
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
ex('cablefly', 'Cable fly', 'fly', 'machine', 'crossover|cable', 'chest', 'shoulders', ['Soft elbows, as if hugging a tree', 'Pause when your hands meet']);
ex('pecdeck', 'Machine pec fly (pec deck)', 'fly', 'machine', 'pecdeck', 'chest', '', ['Handles at chest height', 'Slow on the way back']);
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
ex('feetuppushup', 'Feet-raised push-up', 'ipush', 'bodyweight', '', 'chest', 'shoulders triceps abs', ['Feet on a sofa or step', 'Don’t let your hips sag'], { harder: 'archerpushup', lazy: true });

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
ex('pikepushup', 'Pike push-up', 'vpush', 'bodyweight', '', 'shoulders', 'triceps chest', ['Hips high, head between your arms', 'Lower the top of your head towards the floor'], { lazy: true, harder: 'elevpike' });
ex('dblateral', 'Dumbbell lateral raise', 'lateral', 'dumbbell', 'dumbbells', 'shoulders', '', ['Lead with your elbows', 'Stop at shoulder height']);
ex('cablelateral', 'Cable lateral raise', 'lateral', 'machine', 'cable', 'shoulders', '', ['Cable runs behind or in front of you', 'Slow on the way down'], { sides: true });
ex('lateralmachine', 'Machine lateral raise', 'lateral', 'machine', 'lateralmachine', 'shoulders', '', ['Push with your elbows, not your hands']);
ex('bandlateral', 'Band lateral raise', 'lateral', 'band', 'loop', 'shoulders', '', ['Stand on one end, lift with the opposite hand', 'Use your lightest band'], { lazy: true, sides: true });
ex('dbreverse', 'Dumbbell reverse fly', 'reardelt', 'dumbbell', 'dumbbells', 'reardelts', 'upperback', ['Hinge until your chest faces the floor', 'Little fingers lead']);
ex('facepull', 'Cable face pull', 'reardelt', 'machine', 'cable', 'reardelts upperback', 'shoulders', ['Rope to eye level', 'Finish with your knuckles pointing back']);
ex('revpec', 'Machine rear delt fly (reverse pec deck)', 'reardelt', 'machine', 'pecdeck', 'reardelts', 'upperback', ['Chest on the pad', 'Open your arms wide, not back']);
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
ex('closepushup', 'Close-hand push-up', 'triceps', 'bodyweight', '', 'triceps chest', 'shoulders abs', ['Hands under your chest', 'Elbows brush your ribs'], { lazy: true, harder: 'archerpushup' });
ex('wristcurl', 'Dumbbell wrist curl', 'grip', 'dumbbell', 'dumbbells', 'forearms', '', ['Forearms on your thighs', 'Let the weight roll to your fingers']);
ex('farmer', 'Farmer’s carry', 'carry', 'time', 'dumbbells|kettlebells|trapbar', 'forearms traps', 'upperback abs', ['Heavy, tall and steady', 'Short, quick steps']);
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
ex('bwsplit', 'Bodyweight split squat', 'lunge', 'bodyweight', '', 'quads glutes', 'hamstrings', ['Hold a wall for balance', 'Front heel stays down'], { lazy: true, harder: 'bwrevlunge', sides: true });
ex('wallsit', 'Wall sit', 'legext', 'time', '', 'quads', 'glutes', ['Thighs level with the floor', 'Breathe'], { lazy: true });

// ───────────── Hamstrings, glutes, lower back
ex('rdl', 'Romanian deadlift', 'hinge', 'barbell', 'barbell', 'hamstrings glutes', 'lowerback forearms', ['Push your hips back, soft knees', 'Stop when your hamstrings are tight, not at the floor']);
ex('dbrdl', 'Dumbbell Romanian deadlift', 'hinge', 'dumbbell', 'dumbbells', 'hamstrings glutes', 'lowerback', ['Weights slide down your thighs', 'Flat back all the way']);
ex('deadlift', 'Deadlift', 'hinge', 'barbell', 'barbell', 'hamstrings glutes lowerback', 'upperback forearms quads', ['Bar over mid-foot', 'Push the floor away', 'Reset every rep']);
ex('trapdl', 'Trap-bar deadlift', 'hinge', 'barbell', 'trapbar', 'glutes quads hamstrings', 'upperback forearms', ['Stand in the middle', 'Stand up tall, don’t lean back']);
ex('kbswing', 'Kettlebell swing', 'power', 'dumbbell', 'kettlebells', 'glutes hamstrings', 'lowerback abs', ['Snap your hips; your arms are just ropes']);
ex('legcurlm', 'Seated leg curl', 'legcurl', 'machine', 'legcurl', 'hamstrings', 'calves', ['Pad just above your heels', 'Slow on the way back']);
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

// ═════════════ Version 1.2: the rest of a well-stocked gym
// Chest
ex('decbar', 'Decline barbell press', 'hpush', 'barbell', 'barbell+decline', 'chest', 'triceps', ['Hook your feet in first', 'Lower to the bottom of your chest'], { move: 'bench' });
ex('decdb', 'Decline dumbbell press', 'hpush', 'dumbbell', 'dumbbells+decline', 'chest', 'triceps', ['Have someone hand you the weights if they’re heavy', 'Press up over your lower chest'], { move: 'bench' });
ex('inclinepressm', 'Machine incline press', 'ipush', 'machine', 'inclinepress', 'chest', 'shoulders triceps', ['Handles level with your upper chest', 'Shoulder blades stay on the pad'], { move: 'pressup' });
ex('declinepressm', 'Machine decline press', 'hpush', 'machine', 'declinepress', 'chest', 'triceps', ['Push down and forwards', 'Don’t let your shoulders roll up'], { move: 'pressdown' });
ex('smithinc', 'Smith machine incline press', 'ipush', 'barbell', 'smith+incline', 'chest', 'shoulders triceps', ['Bench at about 30°', 'Bar comes down to your upper chest'], { move: 'incline' });
ex('swissbench', 'Neutral-grip bench press', 'hpush', 'barbell', 'swissbar+bench|swissbar+incline', 'chest triceps', 'shoulders', ['Palms face each other', 'Kinder on sore shoulders than a straight bar'], { move: 'bench' });
ex('squeezepress', 'Dumbbell squeeze press', 'hpush', 'dumbbell', 'dumbbells+bench|dumbbells+incline', 'chest', 'triceps', ['Press the dumbbells together the whole time', 'Go lighter than you think'], { move: 'bench' });
ex('cablepress', 'Standing cable press', 'hpush', 'machine', 'crossover|cable', 'chest', 'triceps shoulders abs', ['Stagger your feet', 'Press forwards and slightly in'], { move: 'standpress' });
ex('lowfly', 'Low-to-high cable fly', 'fly', 'machine', 'crossover|cable', 'chest', 'shoulders', ['Pulleys at the bottom', 'Sweep up until your hands meet at chin height'], { move: 'lowfly' });
ex('highfly', 'High-to-low cable fly', 'fly', 'machine', 'crossover|cable', 'chest', 'shoulders', ['Pulleys at the top', 'Sweep down to your hips'], { move: 'highfly' });
ex('incfly', 'Incline dumbbell fly', 'fly', 'dumbbell', 'dumbbells+incline', 'chest', 'shoulders', ['Bench at about 30°', 'Stop when you feel the stretch'], { move: 'lyingfly' });
ex('wdip', 'Weighted dip', 'hpush', 'machine', 'dipbars+dipbelt', 'chest triceps', 'shoulders', ['Log only the added weight', 'Own ten clean dips first'], { move: 'dip' });
ex('seateddip', 'Seated dip machine', 'triceps', 'machine', 'dipmachine', 'triceps chest', 'shoulders', ['Lean forward slightly', 'Push down until your arms are straight'], { move: 'seateddip' });
ex('assistdip', 'Assisted dip', 'hpush', 'bodyweight', 'assistpull', 'chest triceps', 'shoulders', ['Use enough help to hit the reps', 'Take a little help away as you get stronger'], { move: 'dip', harder: 'dip' });
ex('ringpushup', 'Ring push-up', 'hpush', 'bodyweight', 'rings', 'chest', 'triceps shoulders abs', ['Turn your hands out at the top', 'Keep the rings close to you'], { move: 'pushup' });
ex('deficitpushup', 'Deficit push-up', 'hpush', 'bodyweight', 'box', 'chest', 'triceps shoulders', ['Hands on two low steps', 'Let your chest go below your hands'], { move: 'pushup' });
ex('platepress', 'Plate squeeze press', 'fly', 'dumbbell', 'barbell', 'chest', 'shoulders', ['Squeeze a plate between flat palms', 'Push it straight out and back'], { move: 'standpress' });

// Back
ex('chinup', 'Chin-up', 'vpull', 'bodyweight', 'pullupbar', 'lats biceps', 'upperback', ['Palms face you', 'Chest up to the bar'], { move: 'pullup' });
ex('neutralpullup', 'Neutral-grip pull-up', 'vpull', 'bodyweight', 'pullupbar', 'lats', 'biceps upperback', ['Palms face each other', 'Usually the kindest grip on your shoulders'], { move: 'pullup' });
ex('wpullup', 'Weighted pull-up', 'vpull', 'machine', 'pullupbar+dipbelt', 'lats', 'biceps upperback', ['Log only the added weight', 'Full hang to chin over the bar'], { move: 'pullup' });
ex('closepulldown', 'Close-grip pulldown', 'vpull', 'machine', 'latpulldown', 'lats', 'biceps upperback', ['Use the V handle', 'Pull to your upper chest'], { move: 'pulldown' });
ex('widepulldown', 'Wide-grip pulldown', 'vpull', 'machine', 'latpulldown', 'lats', 'upperback biceps', ['Hands just wider than your shoulders', 'Lead with your elbows'], { move: 'pulldown' });
ex('onearmpulldown', 'One-arm pulldown', 'vpull', 'machine', 'latpulldown|cable', 'lats', 'biceps', ['Let your shoulder reach up at the top', 'Elbow down to your hip pocket'], { move: 'pulldown', sides: true });
ex('platepulldown', 'Plate-loaded pulldown', 'vpull', 'machine', 'pulldownmachine', 'lats', 'biceps upperback', ['Thighs snug under the pad', 'Pause at the bottom'], { move: 'pulldown' });
ex('straightarm', 'Straight-arm pulldown', 'vpull', 'machine', 'cable', 'lats', 'triceps abs', ['Arms nearly straight, slight lean', 'Sweep the bar to your thighs'], { move: 'straightarm' });
ex('pullovermachine', 'Machine pullover', 'vpull', 'machine', 'pullover', 'lats', 'chest', ['Push with your elbows', 'Big stretch at the top'], { move: 'straightarm' });
ex('dbpullover', 'Dumbbell pullover', 'vpull', 'dumbbell', 'dumbbells+bench', 'lats chest', 'triceps', ['Lie along the bench', 'Lower behind your head until your lats stretch'], { move: 'pullover' });
ex('tbarrow', 'T-bar row', 'hpull', 'machine', 'tbar|landmine+barbell', 'upperback lats', 'biceps lowerback', ['Flat back, chest up', 'Pull to your lower chest'], { move: 'bentrow' });
ex('pendlay', 'Pendlay row', 'hpull', 'barbell', 'barbell', 'upperback lats', 'biceps lowerback', ['Every rep starts dead on the floor', 'Back level with the floor'], { move: 'bentrow' });
ex('sealrow', 'Bench-supported barbell row', 'hpull', 'barbell', 'barbell+bench', 'upperback lats', 'biceps reardelts', ['Lie face down on a raised bench', 'No swinging possible, which is the point'], { move: 'chestrow' });
ex('highrowm', 'High row machine', 'hpull', 'machine', 'highrow', 'lats upperback', 'biceps', ['Pull down and back', 'Let your shoulders stretch forward'], { move: 'highrow' });
ex('widerow', 'Wide-grip cable row', 'hpull', 'machine', 'cablerow', 'upperback reardelts', 'lats biceps', ['Elbows out at about 60°', 'Pull to your chest'], { move: 'seatedrow' });
ex('onearmcablerow', 'One-arm cable row', 'hpull', 'machine', 'cable|cablerow', 'lats upperback', 'biceps abs', ['Don’t let your body twist', 'Reach, then pull to your hip'], { move: 'seatedrow', sides: true });
ex('kbrow', 'Kettlebell row', 'hpull', 'dumbbell', 'kettlebells', 'lats upperback', 'biceps', ['Flat back, hand on your knee', 'Pull to your hip'], { move: 'onearmrow', sides: true });
ex('invrow', 'Inverted row', 'hpull', 'bodyweight', 'rack+barbell|smith|rings', 'upperback lats', 'biceps reardelts', ['Body in one straight line', 'Walk your feet forward to make it harder'], { move: 'invrow' });
ex('renegade', 'Renegade row', 'hpull', 'dumbbell', 'dumbbells', 'lats upperback', 'abs biceps', ['Hold a push-up position on the dumbbells', 'Row without letting your hips turn'], { move: 'onearmrow', sides: true });
ex('bandlatrow', 'One-arm band row', 'hpull', 'band', 'loop+anchor', 'lats', 'biceps upperback', ['Anchor at chest height', 'Pull your elbow to your hip', ANCHOR_CHECK], { move: 'seatedrow', anchor: true, sides: true });

// Traps
ex('bbshrug', 'Barbell shrug', 'shrug', 'barbell', 'barbell', 'traps', 'forearms upperback', ['Straight up, not in circles', 'Hold the top for a second'], { move: 'shrug' });
ex('dbshrug', 'Dumbbell shrug', 'shrug', 'dumbbell', 'dumbbells', 'traps', 'forearms', ['Shoulders to your ears', 'Lower slowly'], { move: 'shrug' });
ex('trapshrug', 'Trap-bar shrug', 'shrug', 'barbell', 'trapbar', 'traps', 'forearms', ['Stand tall in the middle', 'Pause at the top'], { move: 'shrug' });
ex('shrugm', 'Machine shrug', 'shrug', 'machine', 'shrugmachine', 'traps', '', ['Arms stay long', 'Squeeze at the top'], { move: 'shrug' });
ex('cableshrug', 'Cable shrug', 'shrug', 'machine', 'cable', 'traps', '', ['Low pulley, stand close', 'Shrug up and slightly back'], { move: 'shrug' });
ex('uprightrow', 'Upright row', 'shrug', 'dumbbell', 'dumbbells', 'traps shoulders', 'biceps', ['Stop when your elbows reach shoulder height', 'Skip it if it pinches'], { move: 'uprightrow' });
ex('bandshrug', 'Band shrug', 'shrug', 'band', 'loop', 'traps', 'forearms', ['Stand on the band, hands by your sides', 'Shoulders to your ears'], { move: 'shrug', lazy: true });
ex('yraise', 'Incline Y raise', 'shrug', 'dumbbell', 'dumbbells+incline', 'traps reardelts', 'shoulders', ['Chest on the bench, thumbs up', 'Light weights: 2 to 5 kg is plenty'], { move: 'yraise' });

// Shoulders
ex('arnold', 'Arnold press', 'vpush', 'dumbbell', 'dumbbells+incline|dumbbells+bench', 'shoulders', 'triceps', ['Start with palms facing you', 'Turn them out as you press'], { move: 'seatedohp' });
ex('pushpress', 'Push press', 'vpush', 'barbell', 'barbell+rack|barbell', 'shoulders', 'triceps quads', ['Dip a few inches and drive', 'Let your legs start it, arms finish it'], { move: 'ohp' });
ex('smithohp', 'Smith machine shoulder press', 'vpush', 'barbell', 'smith+incline|smith+bench', 'shoulders', 'triceps', ['Bar just in front of your face', 'Set the stops'], { move: 'ohp' });
ex('kbpress', 'Kettlebell press', 'vpush', 'dumbbell', 'kettlebells', 'shoulders', 'triceps abs', ['Bell rests on your forearm', 'Squeeze your other fist to stay tight'], { move: 'ohp', sides: true });
ex('zpress', 'Seated floor press overhead', 'vpush', 'dumbbell', 'dumbbells', 'shoulders', 'triceps abs', ['Sit with straight legs', 'No leaning back'], { move: 'seatedohp' });
ex('frontraise', 'Dumbbell front raise', 'lateral', 'dumbbell', 'dumbbells', 'shoulders', '', ['Lift to eye level', 'Don’t swing'], { move: 'frontraise' });
ex('platefront', 'Plate front raise', 'lateral', 'dumbbell', 'barbell', 'shoulders', 'traps', ['Hold a plate at 9 and 3 o’clock', 'Slow on the way down'], { move: 'frontraise' });
ex('leaninglat', 'Leaning lateral raise', 'lateral', 'dumbbell', 'dumbbells', 'shoulders', '', ['Hold a post and lean away', 'Lead with your elbow'], { move: 'lateral', sides: true });
ex('cablerear', 'Cable reverse fly', 'reardelt', 'machine', 'crossover|cable', 'reardelts', 'upperback', ['Cross the cables at shoulder height', 'Open your arms wide'], { move: 'cablerear' });
ex('kbhalo', 'Kettlebell halo', 'vpush', 'dumbbell', 'kettlebells', 'shoulders', 'abs traps', ['Circle the bell round your head', 'Ribs down, no arching'], { move: 'halo' });
ex('cuban', 'External rotation', 'reardelt', 'machine', 'cable', 'reardelts', 'shoulders', ['Elbow pinned to your side', 'Very light, for healthy shoulders'], { move: 'extrot', sides: true });

// Arms
ex('hammer', 'Hammer curl', 'curl', 'dumbbell', 'dumbbells', 'biceps forearms', '', ['Thumbs up the whole way', 'Elbows still'], { move: 'curl' });
ex('inccurl', 'Incline dumbbell curl', 'curl', 'dumbbell', 'dumbbells+incline', 'biceps', 'forearms', ['Bench at about 60°, arms hanging behind you', 'Go lighter than normal curls'], { move: 'curl' });
ex('concurl', 'Concentration curl', 'curl', 'dumbbell', 'dumbbells', 'biceps', '', ['Elbow against your inner thigh', 'Squeeze at the top'], { move: 'curl', sides: true });
ex('bbcurl', 'Barbell curl', 'curl', 'barbell', 'barbell', 'biceps', 'forearms', ['Hands shoulder width', 'No leaning back'], { move: 'curl' });
ex('preacherdb', 'Preacher bench curl', 'curl', 'dumbbell', 'dumbbells+preacherbench|dumbbells+incline', 'biceps', 'forearms', ['Armpit at the top of the pad', 'Slow at the bottom'], { move: 'preacher', sides: true });
ex('preacherez', 'EZ-bar preacher curl', 'curl', 'barbell', 'ezbar+preacherbench', 'biceps', 'forearms', ['Don’t drop into the bottom', 'Full squeeze at the top'], { move: 'preacher' });
ex('ropecurl', 'Cable hammer curl', 'curl', 'machine', 'cable', 'biceps forearms', '', ['Rope on the low pulley', 'Spread the rope at the top'], { move: 'curl' });
ex('baycurl', 'Behind-the-body cable curl', 'curl', 'machine', 'cable', 'biceps', '', ['Face away from the low pulley', 'Arm starts behind you for a big stretch'], { move: 'baycurl', sides: true });
ex('reversecurl', 'Reverse curl', 'curl', 'barbell', 'ezbar|barbell', 'forearms biceps', '', ['Palms down', 'Wrists straight'], { move: 'curl' });
ex('ropepush', 'Rope push-down', 'triceps', 'machine', 'cable', 'triceps', '', ['Pull the rope apart at the bottom', 'Elbows pinned'], { move: 'pushdown' });
ex('cableoverhead', 'Overhead cable extension', 'triceps', 'machine', 'cable', 'triceps', '', ['Face away, rope behind your head', 'Big stretch, then straighten'], { move: 'overheadext' });
ex('tricepsm', 'Machine triceps extension', 'triceps', 'machine', 'tricepsmachine', 'triceps', '', ['Elbows in line with the pivot', 'Squeeze at the bottom'], { move: 'pushdown' });
ex('dbskull', 'Dumbbell skull crusher', 'triceps', 'dumbbell', 'dumbbells+bench|dumbbells+incline', 'triceps', '', ['Lower beside your ears', 'Upper arms stay still'], { move: 'skull' });
ex('closebench', 'Close-grip bench press', 'triceps', 'barbell', 'barbell+bench+rack|barbell+incline+rack', 'triceps chest', 'shoulders', ['Hands shoulder width, no closer', 'Elbows brush your ribs'], { move: 'bench' });
ex('kickback', 'Triceps kickback', 'triceps', 'dumbbell', 'dumbbells', 'triceps', '', ['Upper arm level with the floor', 'Straighten and hold a beat'], { move: 'kickbacktri', sides: true });
ex('benchdip', 'Bench dip', 'triceps', 'bodyweight', 'bench|incline|box', 'triceps', 'chest shoulders', ['Hands beside your hips', 'Stop at 90°: deeper strains shoulders'], { move: 'benchdip' });
ex('platepinch', 'Plate pinch', 'carry', 'time', 'barbell', 'forearms', '', ['Pinch two smooth plates together', 'Hold until your fingers open'], { move: 'carry' });
ex('deadhang', 'Dead hang', 'carry', 'time', 'pullupbar', 'forearms', 'lats shoulders', ['Shoulders slightly pulled down', 'Breathe'], { move: 'hang' });
ex('revwrist', 'Reverse wrist curl', 'grip', 'dumbbell', 'dumbbells', 'forearms', '', ['Palms down, forearms supported', 'Small, slow movement'], { move: 'wrist' });

// Quads and lunges
ex('frontsquat', 'Front squat', 'squat', 'barbell', 'barbell+rack', 'quads glutes', 'abs upperback', ['Elbows high', 'Sit straight down'], { move: 'frontsquat' });
ex('ssbsquat', 'Safety-bar squat', 'squat', 'barbell', 'ssb+rack', 'quads glutes', 'upperback abs', ['Hold the handles lightly', 'Easier on shoulders than a straight bar'], { move: 'squat' });
ex('boxsquat', 'Box squat', 'squat', 'barbell', 'barbell+rack+box', 'glutes quads', 'hamstrings lowerback', ['Sit back to the box, don’t drop', 'Stay tight, then drive up'], { move: 'boxsquat' });
ex('pendulumsquat', 'Pendulum squat', 'squat', 'machine', 'pendulum', 'quads', 'glutes', ['Feet low on the platform', 'Go deep: the machine has your back'], { move: 'hack' });
ex('beltsquat', 'Belt squat', 'squat', 'machine', 'beltsquat', 'quads glutes', 'adductors', ['Belt on your hips, not your waist', 'Great when your back needs a rest'], { move: 'goblet' });
ex('legpress1', 'Single-leg press', 'lunge', 'machine', 'legpress', 'quads glutes', '', ['Foot in the middle', 'Keep your hips on the pad'], { move: 'legpress', sides: true });
ex('dbsquat', 'Dumbbell squat', 'squat', 'dumbbell', 'dumbbells', 'quads glutes', 'forearms', ['Weights by your sides', 'Chest up'], { move: 'goblet' });
ex('lmsquat', 'Landmine squat', 'squat', 'barbell', 'landmine+barbell', 'quads glutes', 'abs', ['Bar end at your chest', 'Lean into it slightly'], { move: 'goblet' });
ex('walklunge', 'Walking lunge', 'lunge', 'dumbbell', 'dumbbells', 'quads glutes', 'hamstrings adductors', ['Long steps for glutes, shorter for quads', 'Back knee nearly touches'], { move: 'lunge', sides: true });
ex('revlunge', 'Reverse lunge', 'lunge', 'dumbbell', 'dumbbells', 'glutes quads', 'hamstrings', ['Step back, not forward', 'Kinder on knees'], { move: 'lunge', sides: true });
ex('bblunge', 'Barbell lunge', 'lunge', 'barbell', 'barbell+rack', 'quads glutes', 'hamstrings', ['Start lighter than you think', 'Keep your body upright'], { move: 'barlunge', sides: true });
ex('stepup', 'Step-up', 'lunge', 'dumbbell', 'dumbbells+box|dumbbells+bench', 'quads glutes', '', ['Whole foot on the box', 'Don’t push off the back leg'], { move: 'stepup', sides: true });
ex('smithsplit', 'Smith machine split squat', 'lunge', 'barbell', 'smith', 'quads glutes', '', ['Front foot well forward', 'Straight up and down'], { move: 'barlunge', sides: true });
ex('sissy', 'Sissy squat', 'legext', 'bodyweight', '', 'quads', '', ['Hold a post and lean back', 'Knees go forward, hips stay straight'], { move: 'sissy' });
ex('legext1', 'Single-leg extension', 'legext', 'machine', 'legext', 'quads', '', ['Even out a weaker side', 'Pause at the top'], { move: 'legext', sides: true });
ex('pistol', 'Pistol squat to a box', 'lunge', 'bodyweight', 'box|bench|chair', 'quads glutes', 'abs', ['Sit back to the box on one leg', 'Lower the box as you improve'], { range: [3, 8], move: 'pistol', sides: true });
ex('sledpush', 'Sled push', 'power', 'time', 'sled', 'quads glutes', 'calves', ['Low hands, long back', 'Short, hard steps'], { move: 'sled' });
ex('boxjump', 'Box jump', 'power', 'bodyweight', 'box', 'quads glutes', 'calves', ['Land softly', 'Step down, don’t jump down'], { move: 'jump' });

// Hamstrings and glutes
ex('sumo', 'Sumo deadlift', 'hinge', 'barbell', 'barbell', 'glutes hamstrings adductors', 'quads lowerback traps', ['Wide feet, toes out', 'Hips closer to the bar than in a normal deadlift'], { move: 'deadlift' });
ex('rackpull', 'Rack pull', 'hinge', 'barbell', 'barbell+rack', 'glutes upperback', 'traps lowerback forearms', ['Bar starts just below your knees', 'Stand tall, don’t lean back'], { move: 'hinge' });
ex('sldl', 'Single-leg Romanian deadlift', 'hinge', 'dumbbell', 'dumbbells|kettlebells', 'hamstrings glutes', 'lowerback', ['Hips stay square', 'Touch a wall for balance if you like'], { move: 'sldl', sides: true });
ex('pullthrough', 'Cable pull-through', 'hinge', 'machine', 'cable', 'glutes hamstrings', 'lowerback', ['Face away from a low pulley, rope between your legs', 'Push your hips back, then forward'], { move: 'hinge' });
ex('goodmorning', 'Barbell good morning', 'backext', 'barbell', 'barbell+rack', 'hamstrings lowerback', 'glutes', ['Light: this is not a strength contest', 'Hips back, flat back'], { move: 'goodmorning' });
ex('lyingcurlm', 'Lying leg curl', 'legcurl', 'machine', 'lyingcurl', 'hamstrings', 'calves', ['Hips pressed into the pad', 'Heels to your bum'], { move: 'lyingcurl' });
ex('legcurl1', 'Single-leg lying curl', 'legcurl', 'machine', 'lyingcurl', 'hamstrings', '', ['One side at a time', 'Slow on the way back'], { move: 'lyingcurl', sides: true });
ex('ghr', 'Glute-ham raise', 'legcurl', 'bodyweight', 'ghd', 'hamstrings', 'glutes calves', ['Knees just behind the pad', 'Lower as slowly as you can'], { move: 'nordic' });
ex('nordic', 'Nordic curl', 'legcurl', 'bodyweight', '', 'hamstrings', 'glutes', ['Hook your heels under something solid', 'Catch yourself with your hands'], { move: 'nordic' });
ex('ballcurl', 'Gym ball leg curl', 'legcurl', 'bodyweight', 'gymball', 'hamstrings glutes', 'abs', ['Hips stay high', 'Pull the ball right in'], { move: 'heelcurl' });
ex('hipthrust1', 'Single-leg hip thrust', 'glute', 'bodyweight', 'bench|box|chair', 'glutes', 'hamstrings', ['Upper back on the bench', 'Hips level at the top'], { move: 'thrust', sides: true });
ex('dbthrust', 'Dumbbell hip thrust', 'glute', 'dumbbell', 'dumbbells+bench', 'glutes', 'hamstrings', ['Dumbbell across your hips', 'Chin tucked, ribs down'], { move: 'thrust' });
ex('kickm', 'Glute kickback machine', 'glute', 'machine', 'glutekick', 'glutes', 'hamstrings', ['Push through your heel', 'Don’t arch your back'], { move: 'kickback', sides: true });
ex('kbswing2', 'Dumbbell swing', 'power', 'dumbbell', 'dumbbells', 'glutes hamstrings', 'lowerback', ['Snap your hips', 'Arms are just ropes'], { move: 'swing' });
ex('revhyper', 'Reverse hyper', 'backext', 'machine', 'reversehyper', 'glutes lowerback', 'hamstrings', ['Swing from your hips, slowly', 'Stop level with your body'], { move: 'revhyper' });
ex('frog', 'Frog pump', 'glute', 'bodyweight', '', 'glutes', '', ['Soles of your feet together', 'High reps, squeeze every one'], { move: 'bridge', lazy: true });

// Inner and outer hips
ex('abductorm', 'Hip abductor machine', 'abduct', 'machine', 'abductor', 'glutes', '', ['Lean forward slightly for more glute', 'Pause when your legs are open'], { move: 'abduct' });
ex('cableabduct', 'Cable leg raise to the side', 'abduct', 'machine', 'cable', 'glutes', '', ['Cuff on the far ankle', 'Don’t lean over'], { move: 'sideleg', sides: true });
ex('bandwalk', 'Band side walk', 'abduct', 'band', 'loop', 'glutes', '', ['Stand on the loop, cross it and hold the top', 'Small steps, stay low'], { move: 'sideleg', lazy: true });
ex('clam', 'Side-lying leg raise', 'abduct', 'bodyweight', '', 'glutes', '', ['Top leg slightly behind you', 'Toes point forward, not up'], { move: 'sidelying', lazy: true, sides: true });
ex('adductorm', 'Hip adductor machine', 'adduct', 'machine', 'adductor', 'adductors', '', ['Start narrower than you can stretch', 'Squeeze for a second'], { move: 'adduct' });
ex('cableadduct', 'Cable leg pull-in', 'adduct', 'machine', 'cable', 'adductors', '', ['Cuff on the near ankle', 'Pull across the front of you'], { move: 'legin', sides: true });
ex('cossack', 'Side-to-side squat', 'adduct', 'bodyweight', '', 'adductors quads', 'glutes', ['One leg straight, toes up', 'Only as deep as feels good'], { move: 'cossack', lazy: true, sides: true });
ex('bandcossack', 'Band side-to-side squat', 'adduct', 'band', 'loop', 'adductors quads', 'glutes', ['Stand in the loop, other end at your chest', 'Slide from side to side, chest up'], { move: 'cossack', lazy: true, sides: true });
ex('copenhagen', 'Copenhagen plank', 'adduct', 'time', 'bench|box|chair', 'adductors', 'obliques', ['Top leg on the bench', 'Bend that knee to make it easier'], { move: 'sideplank', sides: true });

// Calves
ex('seatedcalfm', 'Seated calf raise', 'calf', 'machine', 'seatedcalf', 'calves', '', ['Pad just above your knees', 'Full stretch every rep'], { move: 'seatedcalf' });
ex('smithcalf', 'Smith machine calf raise', 'calf', 'barbell', 'smith+box|smith', 'calves', '', ['Balls of your feet on a step', 'Two seconds at the top'], { move: 'calf' });
ex('calf1db', 'Single-leg dumbbell calf raise', 'calf', 'dumbbell', 'dumbbells+box|dumbbells', 'calves', '', ['Hold a post with your free hand', 'All the way down'], { move: 'calf', sides: true });
ex('tibraise', 'Toe raise', 'calf', 'bodyweight', '', 'calves', '', ['Lean your back on a wall, feet out in front', 'Pull your toes up: good for shins'], { move: 'toeraise', lazy: true });

// Abs, sides and back
ex('declinesit', 'Decline sit-up', 'abs', 'bodyweight', 'decline', 'abs', '', ['Roll up one bone at a time', 'Hold a plate when it gets easy'], { move: 'crunch' });
ex('ballcrunch', 'Gym ball crunch', 'abs', 'bodyweight', 'gymball', 'abs', '', ['Lower back on the ball', 'Stretch back, then curl up'], { move: 'crunch' });
ex('crunch', 'Crunch', 'abs', 'bodyweight', '', 'abs', '', ['Ribs towards hips', 'Hands by your ears, don’t pull your neck'], { move: 'crunch', lazy: true });
ex('toestobar', 'Toes to bar', 'abs', 'bodyweight', 'pullupbar', 'abs', 'lats forearms', ['Curl your hips up', 'Lower under control'], { move: 'hangraise' });
ex('chairraise', 'Knee raise in the chair', 'abs', 'bodyweight', 'captain', 'abs', '', ['Back flat on the pad', 'Tilt your hips up at the top'], { move: 'hangraise' });
ex('wheel', 'Ab wheel rollout', 'abs', 'bodyweight', 'abwheel|barbell', 'abs', 'lats', ['Squeeze your glutes', 'Only as far as your back stays flat'], { move: 'rollout' });
ex('lyingraise', 'Lying leg raise', 'abs', 'bodyweight', '', 'abs', '', ['Lower back stays down', 'Bend your knees to make it easier'], { move: 'lyingraise', lazy: true });
ex('hollow', 'Hollow hold', 'abs', 'time', '', 'abs', '', ['Lower back glued to the floor', 'Arms and legs just off it'], { move: 'hollow', lazy: true });
ex('climber', 'Mountain climber', 'abs', 'time', '', 'abs', 'shoulders quads', ['Hips level with your shoulders', 'Steady, not frantic'], { move: 'climber', lazy: true });
ex('vup', 'V-up', 'abs', 'bodyweight', '', 'abs', '', ['Reach for your toes', 'Lower slowly'], { move: 'vup', lazy: true });
ex('sideplank', 'Side plank', 'side', 'time', '', 'obliques', 'abs glutes', ['Elbow under your shoulder', 'Hips high'], { move: 'sideplank', lazy: true, sides: true });
ex('sidebend', 'Dumbbell side bend', 'side', 'dumbbell', 'dumbbells|kettlebells', 'obliques', 'forearms', ['One weight only', 'Bend straight to the side'], { move: 'sidebend', sides: true });
ex('bandsidebend', 'Band side bend', 'side', 'band', 'loop', 'obliques', '', ['Stand on the band, hold it in one hand', 'Bend away from it, slowly'], { move: 'sidebend', lazy: true, sides: true });
ex('chop', 'Cable wood chop', 'side', 'machine', 'cable', 'obliques', 'abs shoulders', ['Turn through your upper back', 'Arms stay long'], { move: 'twist', sides: true });
ex('pallof', 'Cable anti-twist press', 'side', 'machine', 'cable', 'obliques abs', 'shoulders', ['Stand side-on to the cable', 'Press out and don’t let it turn you'], { move: 'standpress', sides: true });
ex('russian', 'Russian twist', 'side', 'dumbbell', 'medball|dumbbells|kettlebells', 'obliques', 'abs', ['Lean back, chest up', 'Turn your ribs, not just your arms'], { move: 'seattwist' });
ex('rotarym', 'Rotary torso machine', 'side', 'machine', 'rotary', 'obliques', '', ['Light and slow', 'Both sides, every time'], { move: 'seattwist', sides: true });
ex('bicycle', 'Bicycle crunch', 'side', 'bodyweight', '', 'obliques abs', '', ['Elbow towards the opposite knee', 'Slow beats fast'], { move: 'crunch', lazy: true });
ex('backextm', 'Back extension machine', 'backext', 'machine', 'backmachine', 'lowerback', 'glutes', ['Feet flat, pad on your shoulder blades', 'Don’t throw yourself back'], { move: 'seatedback' });
ex('birddog', 'Bird dog', 'backext', 'bodyweight', '', 'lowerback', 'glutes abs', ['Opposite arm and leg', 'Balance a cup on your back'], { move: 'birddog', lazy: true, sides: true });

// Power, carries and conditioning
ex('suitcase', 'Suitcase carry', 'carry', 'time', 'dumbbells|kettlebells', 'obliques forearms', 'traps', ['One heavy weight', 'Walk as if you weren’t holding it'], { move: 'carry', sides: true });
ex('overcarry', 'Overhead carry', 'carry', 'time', 'dumbbells|kettlebells', 'shoulders', 'abs traps', ['Arms locked by your ears', 'Slow, tall steps'], { move: 'overcarry' });
ex('sandcarry', 'Sandbag carry', 'carry', 'time', 'sandbag', 'upperback abs', 'glutes forearms', ['Hug it high on your chest', 'Breathe behind the bag'], { move: 'carry' });
ex('slam', 'Ball slam', 'power', 'bodyweight', 'medball', 'abs lats', 'shoulders', ['Reach tall, then throw it down', 'Pick it up with a flat back'], { move: 'slam' });
ex('battlerope', 'Battle ropes', 'power', 'time', 'ropes', 'shoulders', 'abs forearms', ['Soft knees', 'Waves should reach the wall'], { move: 'ropes' });
ex('thruster', 'Dumbbell thruster', 'power', 'dumbbell', 'dumbbells', 'quads shoulders', 'glutes triceps', ['Squat, then drive straight into the press', 'One smooth movement'], { move: 'thruster' });
ex('clean', 'Power clean', 'power', 'barbell', 'barbell', 'glutes hamstrings', 'traps quads upperback', ['Learn it with a coach if you can', 'Jump, shrug, catch'], { move: 'clean' });
ex('burpee', 'Burpee', 'power', 'bodyweight', '', 'quads chest', 'abs shoulders', ['Step back instead of jumping if you like', 'Steady pace'], { move: 'burpee', lazy: true });

// ═════════════ Version 1.3: no kit at all
// Pushing, easiest first
ex('wallpushup', 'Wall push-up', 'hpush', 'bodyweight', '', 'chest', 'triceps shoulders', ['Step back until it feels like work', 'A good place to start, or to come back after time off'], { move: 'wallpush', lazy: true, harder: 'incpushup' });
ex('incpushup', 'Incline push-up', 'hpush', 'bodyweight', '', 'chest', 'triceps shoulders', ['Kitchen counter, then table, then sofa arm', 'Push on it first to check it won’t slide'], { move: 'incpush', lazy: true, harder: 'kneepushup' });
ex('widepushup', 'Wide push-up', 'hpush', 'bodyweight', '', 'chest', 'shoulders triceps', ['Hands about one and a half times shoulder width', 'Don’t let your elbows go above your shoulders'], { move: 'pushup', lazy: true });
ex('archerpushup', 'Archer push-up', 'hpush', 'bodyweight', '', 'chest', 'triceps shoulders abs', ['Hands very wide, lower towards one hand', 'The other arm stays nearly straight'], { range: [4, 10], move: 'pushup', sides: true, note: 'The picture shows a normal push-up. Here your hands go much wider, and you lower towards one at a time.' });
ex('plyopushup', 'Explosive push-up', 'power', 'bodyweight', '', 'chest', 'triceps shoulders', ['Push hard enough for your hands to leave the floor', 'Land with soft elbows'], { range: [5, 10], move: 'plyopush' });
ex('elevpike', 'Feet-raised pike push-up', 'vpush', 'bodyweight', 'box|bench|chair', 'shoulders', 'triceps', ['Feet on a chair or box, hips stacked over your hands', 'Head goes down ahead of your hands'], { range: [5, 10], move: 'pike', harder: 'handstandhold' });
ex('handstandhold', 'Handstand hold against a wall', 'vpush', 'time', '', 'shoulders', 'traps triceps abs', ['Chest to the wall is safer and straighter than back to the wall', 'Practise walking down before you need to'], { range: [10, 40], move: 'handstand' });
ex('chairdip', 'Chair dip', 'triceps', 'bodyweight', '', 'triceps', 'chest shoulders', ['Put the chair against a wall', 'Stop at 90° and keep your back close to the seat'], { move: 'benchdip' });
// Pulling without a bar
ex('doorrow', 'Door frame row', 'hpull', 'bodyweight', '', 'upperback lats', 'biceps reardelts', ['Hold both sides of a solid frame and lean back', 'Walk your feet closer to make it harder'], { move: 'doorrow', lazy: true, harder: 'towelrow' });
ex('towelrow', 'Towel row round a post', 'hpull', 'bodyweight', '', 'lats upperback', 'biceps forearms', ['Loop a strong towel round a fixed post or railing', 'Pull hard on it once before you lean back'], { range: [8, 15], move: 'doorrow' });
ex('pronepull', 'Floor pull', 'vpull', 'bodyweight', '', 'lats', 'reardelts upperback lowerback', ['Face down, arms out, draw your elbows to your ribs', 'Go slowly: it’s all squeeze and no weight'], { range: [10, 15], move: 'prone', lazy: true, note: 'It keeps your back working, but it can’t replace a pull-up. A door-frame bar is the best few pounds you’ll spend.' });
ex('snowangel', 'Reverse snow angel', 'reardelt', 'bodyweight', '', 'reardelts upperback', 'traps lowerback', ['Sweep your arms from your hips to overhead', 'Never let your hands touch down'], { move: 'prone', lazy: true });
ex('supermanpull', 'Superman pull', 'backext', 'bodyweight', '', 'lowerback lats', 'glutes', ['Lift your chest, then pull your elbows in', 'Look at the floor'], { move: 'prone', lazy: true });
// Legs
ex('chairsquat', 'Sit to stand', 'squat', 'bodyweight', '', 'quads glutes', '', ['Use a lower seat as you get stronger', 'No hands'], { move: 'chairsquat', lazy: true, harder: 'bwsquat' });
ex('jumpsquat', 'Jump squat', 'power', 'bodyweight', '', 'quads glutes', 'calves', ['Half squat, then jump as high as you can', 'Land softly and reset'], { range: [5, 10], move: 'jumpsquat' });
ex('bwrevlunge', 'Bodyweight reverse lunge', 'lunge', 'bodyweight', '', 'glutes quads', 'hamstrings', ['Step back, not forwards: it’s kinder on your knees', 'Front heel stays down'], { move: 'lunge', lazy: true, sides: true, harder: 'shrimpsquat' });
ex('curtsy', 'Curtsy lunge', 'lunge', 'bodyweight', '', 'glutes', 'quads adductors', ['Step back and across behind you', 'Keep your hips facing forwards'], { move: 'lunge', lazy: true, sides: true, note: 'Drawn as a plain lunge. In this one your back foot crosses behind your front leg.' });
ex('shrimpsquat', 'Shrimp squat', 'lunge', 'bodyweight', '', 'quads glutes', 'abs', ['Hold your back foot behind you', 'Cushion under your knee, less of it each week'], { range: [3, 8], move: 'shrimp', sides: true, harder: 'pistol' });
ex('bwrdl', 'Single-leg reach', 'hinge', 'bodyweight', '', 'hamstrings glutes', 'lowerback', ['Reach for the floor in front of you', 'Back leg and body move as one'], { move: 'sldl', lazy: true, sides: true });
ex('donkey', 'Donkey kick', 'glute', 'bodyweight', '', 'glutes', 'hamstrings', ['Knee stays bent, heel to the ceiling', 'Move only at the hip'], { move: 'quadkick', lazy: true, sides: true });
ex('glutebridge', 'Glute bridge', 'glute', 'bodyweight', '', 'glutes', 'hamstrings', ['Push through your heels', 'Squeeze for two seconds at the top'], { move: 'bridge', lazy: true, range: [12, 25], harder: 'bridge' });
ex('bridgemarch', 'Glute bridge march', 'glute', 'bodyweight', '', 'glutes', 'hamstrings abs', ['Hold the top of a bridge and lift one foot at a time', 'Hips don’t drop'], { move: 'bridge', lazy: true, sides: true });
ex('skater', 'Skater jump', 'power', 'bodyweight', '', 'glutes quads', 'adductors calves', ['Leap sideways and stick the landing', 'Step instead of jumping if you like'], { range: [8, 12], move: 'skater', sides: true });
// Middle
ex('shouldertap', 'Plank shoulder tap', 'abs', 'bodyweight', '', 'abs obliques', 'shoulders', ['Feet wide, tap opposite shoulders', 'Imagine a glass of water on your back'], { move: 'hightap', lazy: true, sides: true });
ex('bearhold', 'Bear hold', 'abs', 'time', '', 'abs', 'quads shoulders', ['Knees two inches off the floor', 'Crawl forwards once it’s easy'], { move: 'bear', lazy: true });
ex('revplank', 'Reverse plank', 'backext', 'time', '', 'glutes lowerback', 'hamstrings reardelts', ['Chest open, hips high', 'Good for undoing a day at a desk'], { move: 'revplank', lazy: true });
ex('lsit', 'L-sit', 'abs', 'time', 'dipbars|box', 'abs quads', 'triceps', ['Tuck your knees first, then one leg, then both', 'Push down hard'], { range: [5, 20], move: 'lsit' });
ex('dragonflag', 'Dragon flag', 'abs', 'bodyweight', 'bench', 'abs', 'lats glutes', ['Lower in one straight line', 'Bend your knees to make it easier'], { range: [3, 8], move: 'dragonflag', note: 'One of the hardest there is. Get strong at lying leg raises first.' });
ex('inchworm', 'Inchworm', 'abs', 'bodyweight', '', 'abs', 'hamstrings shoulders', ['Walk your hands out to a plank and back', 'A good warm-up for everything'], { range: [5, 10], move: 'inchworm', lazy: true });
// Getting your heart going
ex('jacks', 'Jumping jacks', 'power', 'time', '', 'calves shoulders', 'quads', ['Light feet, soft knees', 'Step it out if jumping bothers you'], { range: [30, 60], move: 'jack', lazy: true });
ex('highknees', 'High knees', 'power', 'time', '', 'quads', 'calves abs', ['Knees to hip height', 'March if you need to'], { range: [20, 45], move: 'highknees', lazy: true });
ex('shadowbox', 'Shadow boxing', 'power', 'time', '', 'shoulders', 'obliques triceps', ['Turn your hip into each punch', 'Hands back to your chin'], { range: [60, 120], move: 'punch', lazy: true });

// ═════════════ Version 1.8: real loads from what's in the house, and bands added to weights
// A rucksack is a weight you can add to a kilo at a time, which is what bodyweight training usually lacks.
const PACK = 'Fill it with books or bottles, and tighten the straps so nothing shifts';
ex('packsquat', 'Rucksack squat', 'squat', 'dumbbell', 'pack', 'quads glutes', 'abs', [PACK, 'Hug it to your chest and sit between your knees'], { move: 'goblet' });
ex('packlunge', 'Rucksack split squat', 'lunge', 'dumbbell', 'pack', 'quads glutes', 'hamstrings', ['Hug it to your chest or wear it', 'Straight down, most of your weight on the front foot'], { move: 'lunge', sides: true });
ex('chairbss', 'Chair split squat', 'lunge', 'dumbbell', 'chair+pack', 'quads glutes', 'hamstrings', ['Back foot on a chair or sofa, rucksack against your chest', 'Start with it empty. This one’s hard'], { move: 'bss', sides: true });
ex('packrdl', 'Rucksack Romanian deadlift', 'hinge', 'dumbbell', 'pack', 'hamstrings glutes', 'lowerback forearms', ['Hold it by the straps or the sides', 'Hips back until your hamstrings pull, back flat'], { move: 'hinge' });
ex('packsldl', 'One-leg rucksack deadlift', 'hinge', 'dumbbell', 'pack', 'hamstrings glutes', 'lowerback', ['Touch a wall for balance', 'Reach your back leg long as you lower'], { move: 'sldl', sides: true });
ex('packthrust', 'Rucksack hip thrust', 'glute', 'dumbbell', 'chair+pack', 'glutes', 'hamstrings', ['Upper back on the sofa, rucksack on your hips', 'Pause for two seconds at the top'], { move: 'thrust' });
ex('packcalf', 'One-leg rucksack calf raise', 'calf', 'dumbbell', 'pack', 'calves', '', ['Wear it, and stand on a step with your heel hanging off', 'All the way down, pause, all the way up'], { sides: true });
ex('packpushup', 'Rucksack push-up', 'hpush', 'dumbbell', 'pack', 'chest', 'triceps shoulders abs', ['Wear it high on your back, straps tight', 'Chest to a fist off the floor'], { move: 'pushup' });
ex('packpress', 'Rucksack overhead press', 'vpush', 'dumbbell', 'pack', 'shoulders', 'triceps abs', ['Hold it by the sides at your collarbone', 'Press up without leaning back'], { move: 'ohp' });
ex('packrow', 'One-arm rucksack row', 'hpull', 'dumbbell', 'pack', 'lats upperback', 'biceps reardelts', ['Other hand on a chair, back flat', 'Hold the top handle and pull your elbow to your hip'], { move: 'onearmrow', sides: true });
ex('packbentrow', 'Bent-over rucksack row', 'hpull', 'dumbbell', 'pack', 'upperback lats', 'biceps lowerback reardelts', ['Hold both straps, chest nearly level with the floor', 'Pull it to your stomach and squeeze for a second'], { move: 'bentrow' });
ex('packpullover', 'Rucksack pullover', 'vpull', 'dumbbell', 'pack', 'lats', 'chest triceps', ['Lie on the floor or across a sofa, arms nearly straight', 'Lower it behind your head until you feel a stretch, then pull it over'], { move: 'pullover' });
ex('packcurl', 'Rucksack curl', 'curl', 'dumbbell', 'pack', 'biceps', 'forearms', ['Hold it by the straps or the top handle', 'Elbows still, three seconds down'], { move: 'curl' });
ex('packhammer', 'One-arm rucksack curl', 'curl', 'dumbbell', 'pack', 'biceps forearms', '', ['Hold the top handle, thumb up', 'Keep your upper arm against your side'], { move: 'curl', sides: true });
ex('packext', 'Overhead rucksack extension', 'triceps', 'dumbbell', 'pack', 'triceps', '', ['Hold it behind your head by the top handle', 'Elbows point up, straighten all the way'], { move: 'overheadext' });
ex('packshrug', 'Rucksack shrug', 'shrug', 'dumbbell', 'pack', 'traps', 'forearms', ['Hold it in front by the straps', 'Shoulders straight up, hold for two seconds'], { move: 'shrug' });
ex('packupright', 'Rucksack upright row', 'shrug', 'dumbbell', 'pack', 'traps shoulders', 'biceps', ['Hold it by the top, close to you', 'Lead with your elbows, no higher than your shoulders'], { move: 'uprightrow' });
ex('packcarry', 'One-sided rucksack carry', 'carry', 'time', 'pack', 'obliques forearms', 'traps', ['Carry it in one hand by the top handle', 'Walk tall. Don’t let it pull you over'], { move: 'carry', sides: true, range: [30, 60] });
ex('packtwist', 'Rucksack twist', 'side', 'dumbbell', 'pack', 'obliques', 'abs', ['Sit back until your stomach works', 'Turn your ribs, not only your arms'], { move: 'twist' });
ex('packgm', 'Rucksack good morning', 'backext', 'dumbbell', 'pack', 'lowerback hamstrings', 'glutes', ['Wear it or hug it to your chest', 'Bow with a flat back, soft knees'], { move: 'goodmorning' });
ex('tablerow', 'Table row', 'hpull', 'bodyweight', 'table', 'upperback lats', 'biceps reardelts forearms', ['Lie under a heavy table and hold the edge', 'Lean on it hard first to check it can’t tip or slide', 'Body straight, pull your chest to the edge'], { move: 'invrow', range: [6, 15] });
ex('towelcurl', 'Towel curl', 'curl', 'bodyweight', '', 'biceps', 'forearms', ['Foot in the loop of a towel, hold both ends', 'Push down with your leg so every rep takes three seconds each way'], { move: 'curl', sides: true, range: [8, 12] });
ex('bottlelat', 'Bottle side raise', 'lateral', 'bodyweight', 'bottles', 'shoulders', '', ['A full bottle in each hand, lead with your elbows', 'Two-litre ones if they’re easy'], { move: 'lateral', range: [15, 30] });
ex('bottlerear', 'Bottle reverse fly', 'reardelt', 'bodyweight', 'bottles', 'reardelts', 'upperback', ['Bend until your chest faces the floor', 'Little fingers lead, squeeze for a second'], { move: 'rearfly', range: [15, 25] });
ex('negpullup', 'Lowering pull-up', 'vpull', 'bodyweight', 'pullupbar', 'lats', 'biceps upperback forearms', ['Step up on a chair so your chin’s over the bar', 'Lower for five seconds, then step back up'], { move: 'pullup', range: [3, 8], harder: 'pullup' });
ex('bwstepup', 'Step-up', 'lunge', 'bodyweight', 'chair|box', 'quads glutes', 'hamstrings', ['Use a chair that can’t slide, or the stairs two at a time', 'Push through the top foot, not the bottom one'], { move: 'stepup', sides: true, range: [8, 15] });

// Weight and band together. The weight's heaviest at the bottom and the band's hardest at the top, so it's hard all the way.
const BOTH = 'Pick a light band and keep to it, so the weight tells you how you’re doing';
ex('benchb', 'Bench press with a band', 'hpush', 'barbell', 'barbell+bench+rack+loop|barbell+incline+rack+loop', 'chest', 'triceps shoulders', ['Loop a band round each end of the bar and something heavy on the floor below, the same both sides', 'Set the safety bars, and start 20% lighter than usual', BOTH], { move: 'bench', plusBand: true });
ex('dbbenchb', 'Dumbbell press with a band', 'hpush', 'dumbbell', 'dumbbells+loop', 'chest', 'triceps shoulders', ['Band across your upper back, an end in each hand with the dumbbell', 'On a bench or the floor', BOTH], { move: 'bench', plusBand: true });
ex('incdbb', 'Incline dumbbell press with a band', 'ipush', 'dumbbell', 'dumbbells+incline+loop', 'chest', 'shoulders triceps', ['Band across your upper back, an end in each hand with the dumbbell', 'Bench at about 30°', BOTH], { move: 'incline', plusBand: true });
ex('dbohpb', 'Dumbbell overhead press with a band', 'vpush', 'dumbbell', 'dumbbells+loop', 'shoulders', 'triceps abs', ['Stand on the band, an end in each hand with the dumbbell', 'Ribs down, press straight up', BOTH], { move: 'ohp', plusBand: true });
ex('dblateralb', 'Side raise with a band', 'lateral', 'dumbbell', 'dumbbells+loop', 'shoulders', '', ['Stand on your lightest band, hold it with the dumbbells', 'Stop at shoulder height', BOTH], { move: 'lateral', plusBand: true });
ex('rowb', 'Barbell row with a band', 'hpull', 'barbell', 'barbell+loop', 'upperback lats', 'biceps lowerback reardelts', ['Stand on the band with it looped over the bar', 'Pull to your belly button and hold for a beat', BOTH], { move: 'bentrow', plusBand: true });
ex('dbrowb', 'Dumbbell row with a band', 'hpull', 'dumbbell', 'dumbbells+loop', 'lats upperback', 'biceps reardelts', ['Stand on the band and hold the end with the dumbbell', 'Pull your elbow to your hip', BOTH], { move: 'onearmrow', sides: true, plusBand: true });
ex('squatb', 'Back squat with a band', 'squat', 'barbell', 'barbell+rack+loop', 'quads glutes', 'hamstrings lowerback abs', ['Loop a band round each end of the bar and the bottom of the rack, the same both sides', 'Set the safety bars, and start 20% lighter than usual', BOTH], { move: 'squat', plusBand: true });
ex('gobletb', 'Goblet squat with a band', 'squat', 'dumbbell', 'dumbbells+loop|kettlebells+loop', 'quads glutes', 'abs', ['Stand in the loop with the other end over your shoulders', 'Hold the weight at your chest', BOTH], { move: 'goblet', plusBand: true });
ex('dblungeb', 'Split squat with a band', 'lunge', 'dumbbell', 'dumbbells+loop', 'quads glutes', 'hamstrings', ['Front foot on the band, the other end over your shoulders', 'A dumbbell in each hand', BOTH], { move: 'lunge', sides: true, plusBand: true });
ex('rdlb', 'Romanian deadlift with a band', 'hinge', 'barbell', 'barbell+loop', 'hamstrings glutes', 'lowerback forearms', ['Stand on the band with it looped over the bar', 'Hips back, flat back, stand up hard', BOTH], { move: 'hinge', plusBand: true });
ex('dbrdlb', 'Dumbbell deadlift with a band', 'hinge', 'dumbbell', 'dumbbells+loop', 'hamstrings glutes', 'lowerback forearms', ['Stand on the band, hold it with the dumbbells', 'Hips back until your hamstrings pull', BOTH], { move: 'hinge', plusBand: true });
ex('hipthrustb', 'Hip thrust with a band', 'glute', 'barbell', 'barbell+bench+loop', 'glutes', 'hamstrings', ['Band over the bar, an end under each foot', 'Pause for two seconds at the top, where it’s hardest', BOTH], { move: 'thrust', plusBand: true });
ex('dbbridgeb', 'Glute bridge with weight and band', 'glute', 'dumbbell', 'dumbbells+loop', 'glutes', 'hamstrings', ['Dumbbell on your hips, band across it and under your feet', 'Pause at the top', BOTH], { move: 'bridge', plusBand: true });
ex('dbcurlb', 'Dumbbell curl with a band', 'curl', 'dumbbell', 'dumbbells+loop', 'biceps', 'forearms', ['Stand on the band, hold it with the dumbbells', 'Elbows still, squeeze at the top', BOTH], { move: 'curl', plusBand: true });
ex('dbtricepsb', 'Overhead extension with a band', 'triceps', 'dumbbell', 'dumbbells+loop', 'triceps', '', ['Stand on one end, hold the other behind your head with the dumbbell', 'Elbows point up', BOTH], { move: 'overheadext', plusBand: true });

// ───────────── Commercial machines. Independent arms have their own kit requirement.
ex('converging', 'Converging chest press', 'hpush', 'machine', 'converging', 'chest', 'triceps shoulders', ['Set the handles at mid-chest', 'Follow the two arms inwards without lifting your back'], { move: 'converge', range: [8, 12] });
ex('convergingone', 'Single-arm converging chest press', 'hpush', 'machine', 'converging', 'chest', 'triceps shoulders obliques', ['Use one independent arm', 'Keep both shoulders against the pad'], { move: 'convergeone', sides: true, range: [8, 12] });
ex('lowrowm', 'Plate-loaded low row', 'hpull', 'machine', 'lowrow', 'lats upperback', 'biceps', ['Set the chest pad so you can reach both handles', 'Draw your elbows towards your waist'], { move: 'lowrow', range: [8, 12] });
ex('lowrowone', 'Single-arm low row machine', 'hpull', 'machine', 'lowrow', 'lats upperback', 'biceps', ['Hold the centre grip with your free hand', 'Keep your chest square on the pad'], { move: 'lowrow', sides: true, range: [8, 12] });
ex('horizontalpress', 'Horizontal leg press', 'squat', 'machine', 'horizontalpress', 'quads glutes', 'hamstrings', ['Set the back pad before loading', 'Keep both heels on the platform'], { move: 'horizontalpress', range: [10, 15] });
ex('horizontalone', 'Single-leg horizontal press', 'lunge', 'machine', 'horizontalpress', 'quads glutes', 'hamstrings', ['Align the working foot with its hip', 'Keep the resting foot clear of the moving sled'], { move: 'horizontalpress', sides: true, range: [10, 15] });
ex('kneelingcurl', 'Kneeling leg curl machine', 'legcurl', 'machine', 'kneelingcurl', 'hamstrings', 'calves', ['Kneel on the support with the resting leg', 'Keep the working thigh vertical'], { move: 'kneelingcurl', sides: true, range: [10, 15] });
ex('standingcurl', 'Standing leg curl machine', 'legcurl', 'machine', 'standingcurl', 'hamstrings', 'calves', ['Hold the support handles', 'Keep the two knees beside each other'], { move: 'standingcurl', sides: true, range: [10, 15] });
ex('seatedcurlone', 'Single-leg seated curl', 'legcurl', 'machine', 'legcurl', 'hamstrings', 'calves', ['Secure the thigh pad', 'Rest the other foot clear of the roller'], { move: 'seatedcurl', sides: true, range: [10, 15] });
ex('singlecalfm', 'Single-leg standing machine calf raise', 'calf', 'machine', 'calfmachine', 'calves', '', ['Centre the working foot under your hip', 'Keep the other foot clear of the platform'], { move: 'calf', sides: true, range: [12, 20] });
ex('seatcalfone', 'Single-leg seated calf raise', 'calf', 'machine', 'seatedcalf', 'calves', '', ['Set the thigh pad over the working knee', 'Pause at the top of each raise'], { move: 'seatedcalf', sides: true, range: [12, 20] });
ex('preacherone', 'Single-arm machine preacher curl', 'curl', 'machine', 'preacher', 'biceps', 'forearms', ['Use one handle on a machine designed for one arm', 'Keep your upper arm in contact with the pad'], { move: 'preacher', sides: true, range: [10, 15] });
ex('underpull', 'Underhand lat pulldown', 'vpull', 'machine', 'latpulldown', 'lats', 'biceps upperback', ['Use a shoulder-width palms-up grip', 'Bring elbows down alongside your ribs'], { move: 'pulldown', range: [8, 12] });
ex('neutralpull', 'Neutral-grip lat pulldown', 'vpull', 'machine', 'latpulldown', 'lats', 'biceps upperback', ['Use shoulder-width parallel handles', 'Keep palms facing each other through the pull'], { move: 'pulldown', range: [8, 12] });
ex('supportedrear', 'Chest-supported dumbbell reverse fly', 'reardelt', 'dumbbell', 'incline+dumbbells', 'reardelts', 'upperback', ['Lie face down on a low incline', 'Lift the weights wide with your chest on the pad'], { move: 'rearfly', range: [12, 20] });

// ───────────── Cables
ex('cableflyone', 'Single-arm cable chest fly', 'fly', 'machine', 'cable|crossover', 'chest', 'shoulders obliques', ['Stand with one pulley just behind your shoulder', 'Keep your torso facing forwards'], { move: 'flyone', sides: true, range: [12, 15] });
ex('rearone', 'Single-arm cable rear delt fly', 'reardelt', 'machine', 'cable|crossover', 'reardelts', 'upperback', ['Reach across for the opposite handle', 'Lead the arm outwards without twisting'], { move: 'rearone', sides: true, range: [12, 20] });
ex('cablepressone', 'Single-arm cable chest press', 'hpush', 'machine', 'cable|crossover', 'chest', 'triceps shoulders obliques', ['Set one pulley at chest height', 'Resist the twist as you press with one arm'], { move: 'standpress', sides: true, range: [8, 12] });
ex('cablefront', 'Cable front raise', 'lateral', 'machine', 'cable|crossover', 'shoulders', 'chest', ['Face away from a low pulley', 'Take one handle and lift straight ahead'], { move: 'frontraise', sides: true, range: [12, 15] });
ex('cableupright', 'Cable upright row', 'lateral', 'machine', 'cable', 'shoulders traps', 'biceps', ['Clip a straight bar to the low pulley', 'Stop at a comfortable height'], { move: 'uprightrow', range: [10, 15] });
ex('cablepreacher', 'Cable preacher curl', 'curl', 'machine', 'preacherbench+cable', 'biceps', 'forearms', ['Position the bench facing a low pulley', 'Rest your upper arms on the pad'], { move: 'preacher', range: [10, 15] });
ex('cablecurlone', 'Single-arm cable curl', 'curl', 'machine', 'cable|crossover', 'biceps', 'forearms', ['Use one low handle with your palm facing up', 'Keep the elbow at your side'], { move: 'curl', sides: true, range: [10, 15] });
ex('cablereversecurl', 'Reverse-grip cable curl', 'curl', 'machine', 'cable', 'forearms biceps', '', ['Use a straight bar with palms down', 'Keep the wrists in line with your forearms'], { move: 'curl', range: [12, 15] });
ex('pushdownone', 'Single-arm cable push-down', 'triceps', 'machine', 'cable|crossover', 'triceps', '', ['Start with one high handle', 'Keep your upper arm still beside your ribs'], { move: 'pushdown', sides: true, range: [10, 15] });
ex('underpush', 'Underhand cable push-down', 'triceps', 'machine', 'cable', 'triceps', 'forearms', ['Use a straight bar with palms up', 'Keep your wrists straight as you extend'], { move: 'pushdown', range: [12, 15] });
ex('overheadone', 'Single-arm overhead cable extension', 'triceps', 'machine', 'cable|crossover', 'triceps', '', ['Face away from the low pulley', 'Keep your working elbow pointing upwards'], { move: 'overheadext', sides: true, range: [10, 15] });
ex('cablekicktri', 'Cable triceps kickback', 'triceps', 'machine', 'cable|crossover', 'triceps', '', ['Face the low pulley and hinge forwards', 'Extend one elbow while the upper arm stays still'], { move: 'kickbacktri', sides: true, range: [12, 15] });
ex('cablewrist', 'Cable wrist curl', 'grip', 'machine', 'cable+bench', 'forearms', '', ['Sit facing a low pulley', 'Support your forearms with palms up'], { move: 'wrist', range: [12, 20] });

// ───────────── Smith machine
ex('smithrdl', 'Smith machine Romanian deadlift', 'hinge', 'barbell', 'smith', 'hamstrings glutes', 'lowerback forearms', ['Set the stops below your working range', 'Move the hips back while the bar stays close'], { move: 'hinge', range: [8, 12] });
ex('smiththrust', 'Smith machine hip thrust', 'glute', 'barbell', 'smith+bench|smith+incline', 'glutes', 'hamstrings', ['Secure the bench and set the safety stops', 'Centre the padded bar over your hips'], { move: 'thrust', range: [8, 12] });
ex('smithrow', 'Smith machine bent-over row', 'hpull', 'barbell', 'smith', 'upperback lats', 'biceps lowerback', ['Set the stops below the reach of your hands', 'Position yourself so the bar meets your lower ribs'], { move: 'bentrow', range: [8, 12] });
ex('smithshrug', 'Smith machine shrug', 'shrug', 'barbell', 'smith', 'traps', 'forearms', ['Unrack at thigh height', 'Lift straight up without rolling your shoulders'], { move: 'shrug', range: [10, 15] });
ex('smithfront', 'Smith machine front squat', 'squat', 'barbell', 'smith', 'quads', 'glutes abs', ['Set the safety stops first', 'Rest the bar across the front of the shoulders'], { move: 'frontsquat', range: [8, 12] });
ex('smithclose', 'Smith machine close-grip press', 'triceps', 'barbell', 'smith+bench|smith+incline', 'triceps chest', 'shoulders', ['Set the safety stops and centre the bench', 'Use a shoulder-width grip with elbows close'], { move: 'bench', range: [8, 12] });
ex('smithlunge', 'Smith machine reverse lunge', 'lunge', 'barbell', 'smith', 'quads glutes', 'hamstrings', ['Set the stops and allow space behind you', 'Step back with one leg and return to standing'], { move: 'barlunge', sides: true, range: [8, 12] });

export const EXERCISES: readonly Exercise[] = list;
const byId = new Map(list.map((e) => [e.id, e]));
// Carries and pushes are timed, but the weight matters too.
for (const e of list) if (['farmer', 'suitcase', 'overcarry', 'sandcarry', 'packcarry', 'sledpush', 'platepinch'].includes(e.id)) e.loaded = true;

let own: Exercise[] = [];
let ownById = new Map<string, Exercise>();
/** People's own exercises. Deleted ones are still findable, so old workouts keep their names. */
export function setOwnExercises(live: Exercise[], deleted: Exercise[] = []): void { own = live; ownById = new Map([...deleted, ...live].map((e) => [e.id, e])); }
/** One you made and then deleted. Past workouts still know its name, but nothing new should use it. */
export const isDeleted = (id: string): boolean => !byId.has(id) && ownById.has(id) && !own.some((e) => e.id === id);
export const allExercises = (): readonly Exercise[] => (own.length ? [...list, ...own] : list);
export const findExercise = (id: string): Exercise | undefined => byId.get(id) ?? ownById.get(id);
/** Never throws: a newer version on another device may have synced an exercise this one doesn't know. */
export const exercise = (id: string): Exercise =>
  findExercise(id) ?? { id, name: /^[a-z0-9]{2,16}$/i.test(id) ? id : 'An exercise from another device', pattern: 'abs', primary: [], secondary: [], kind: 'bodyweight', needs: [['unknown']], cues: [] };
/** An exercise's name mid-sentence: "swap barbell row", but "swap Romanian deadlift". */
export const midName = (name: string): string => (/^(Romanian|Bulgarian|Turkish|Russian|Nordic|Copenhagen|Arnold|Pendlay|Smith|EZ|T-bar|V-|Y )/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));
