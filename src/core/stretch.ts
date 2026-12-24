import type { Move } from './moves';
import { POSES } from './poses';
import type { Exercise, Muscle, Session } from './types';

/** The places people feel tight, which don't quite line up with the muscles people train. */
export type Area = 'neck' | 'shoulders' | 'chest' | 'sides' | 'upperback' | 'lowerback' | 'hipflexors' | 'glutes' | 'inner' | 'quads' | 'hamstrings' | 'calves' | 'wrists';
export const AREAS: { id: Area; name: string; lit: (Muscle | 'hipflexors')[]; from: Muscle[] }[] = [
  { id: 'neck', name: 'Neck', lit: ['traps'], from: ['traps'] },
  { id: 'shoulders', name: 'Shoulders', lit: ['reardelts', 'shoulders'], from: ['shoulders', 'reardelts', 'triceps'] },
  { id: 'chest', name: 'Chest', lit: ['chest'], from: ['chest', 'biceps'] },
  { id: 'sides', name: 'Lats and sides', lit: ['lats', 'obliques'], from: ['lats', 'obliques'] },
  { id: 'upperback', name: 'Upper back', lit: ['upperback'], from: ['upperback'] },
  { id: 'lowerback', name: 'Lower back', lit: ['lowerback'], from: ['lowerback', 'abs'] },
  { id: 'hipflexors', name: 'Front of hips', lit: ['hipflexors'], from: [] },
  { id: 'glutes', name: 'Bum and outer hips', lit: ['glutes'], from: ['glutes'] },
  { id: 'inner', name: 'Inner thighs', lit: ['adductors'], from: ['adductors'] },
  { id: 'quads', name: 'Front of thighs', lit: ['quads'], from: ['quads'] },
  { id: 'hamstrings', name: 'Hamstrings', lit: ['hamstrings'], from: ['hamstrings'] },
  { id: 'calves', name: 'Calves and ankles', lit: ['calves'], from: ['calves'] },
  { id: 'wrists', name: 'Wrists and forearms', lit: ['forearms'], from: ['forearms'] },
];
export const areaName = (a: Area) => AREAS.find((x) => x.id === a)?.name ?? a;
const YOUR: Partial<Record<Area, string>> = { hipflexors: 'the front of your hips', quads: 'the front of your thighs' };
/** "your hamstrings", "the front of your hips and your calves": for the middle of a sentence. */
export const yours = (l: Area[]) => l.map((a) => YOUR[a] ?? `your ${areaName(a).toLowerCase()}`).join(', ').replace(/, ([^,]+)$/, ' and $1');

export type Sort = 'stretch' | 'yoga' | 'move' | 'roll';
export const SORTS: { id: Sort; name: string }[] = [{ id: 'stretch', name: 'Stretches' }, { id: 'yoga', name: 'Yoga' }, { id: 'move', name: 'Moving' }, { id: 'roll', name: 'Foam roller' }];
export interface Slip { t: string; fix: string; not?: Partial<Move> }
export interface Stretch {
  id: string; name: string; sort: Sort; areas: Area[]; pose: string;
  /** A good hold, in seconds, for each side if it has sides. */
  secs: number; sides: boolean;
  how: string[]; feel: string; slips: Slip[]; easier: string; deeper: string; kit?: string;
  /** 0 standing, 1 kneeling or hands and knees, 2 sitting or lying. Keeps routines from bouncing you up and down. */
  level: 0 | 1 | 2;
}
const LEVEL: Record<string, 0 | 1 | 2> = Object.fromEntries([
  ...'hipflexor lowlunge couch lizard greatest child puppy catcow thread downdog highplank anklerock'.split(' ').map((x) => [x, 1]),
  ...'cobra sphinx pronequad seatfold butterfly straddle seattwist pigeon figurefour kneehug hamstrap happybaby legswall rest twist openbook bridge rollback rollquad rollcalf rollglute'.split(' ').map((x) => [x, 2]),
]);
const both = (id: string, x: Partial<Move['k'][0]>): Partial<Move> => ({ k: POSES[id].k.map((p) => ({ ...p, ...x })) });
/** Mistakes worth seeing, not just reading. */
const SHOW: Record<string, Partial<Move>> = {
  'seatfold0': both('seatfold', { h: [58, 138], l: 40, b: 12, n: 120 }), 'hipflexor0': both('hipflexor', { h: [110, 113], l: -20, b: -8, a: [122, 104] }), 'calfwall0': both('calfwall', { f: [66, 137], t: 40 }),
  'hamstand0': both('hamstand', { l: 52, b: 12, n: 110 }), 'downdog0': both('downdog', { h: [84, 92], l: 118, b: 11 }), 'cobra0': both('cobra', { h: [84, 134], l: 34, a: [126, 145], b: -12, n: -10 }),
  'child0': both('child', { h: [82, 114], l: 100 }), 'quadstand0': both('quadstand', { h: [106, 82], l: 16, f: [78, 88], a: [80, 84] }), 'pigeon0': both('pigeon', { h: [92, 124], l: 26, a: [126, 144] }), 'couch0': both('couch', { l: 34, a: [126, 112] }),
  'fold0': both('fold', { h: [92, 83], l: 118, b: 13, a: [116, 138] }), 'sidebend0': both('sidebend', { h: [92, 82], l: 30, a: [120, 88], a2: [140, 26] }), 'legswing0': { secs: 0.9 }, 'catcow0': { secs: 2 }, 'lizard0': both('lizard', { h: [96, 106], l: 62, a: [134, 134] }), 'puppy0': both('puppy', { h: [66, 118], l: 108, a: [146, 143] }),
};

// id | name | sort | areas | pose | seconds | s = each side | how ; how ; how | feel | mistake > fix ; mistake > fix | easier | deeper | kit
const T = `
quadstand|Standing quad stretch|stretch|quads hipflexors|quadstand|45|s|Hold a wall and pull one heel up behind you;Keep your knees side by side, pointing down;Tuck your hips under and stand tall|Down the front of your thigh|Leaning forwards with the knee drifting out>Stand tall and squeeze your bum. The stretch comes from your hips;Yanking your foot>Ease it in and hold|Loop a towel round your foot if you can’t reach it.|Push your foot back into your hand for five seconds, relax, then pull it closer.
calfwall|Straight-leg calf stretch|stretch|calves|calfwall|45|s|Hands on a wall, one foot well behind you;Back leg straight, heel down, toes pointing at the wall;Lean your hips towards the wall|High up in your back calf|Letting your back heel lift>Step in until it stays flat;Turning your back foot out>Point your toes straight ahead|Stand closer to the wall.|Put the ball of your back foot on a rolled towel.
soleus|Bent-knee calf stretch|stretch|calves|soleus|45|s|Same as the straight-leg stretch, but step in closer;Bend your back knee and keep that heel down;Sink straight down|Low down, near your ankle|Leaning forwards instead of sinking>Think of sitting on to your back heel;Heel coming up>Move your foot closer|Bend both knees less.|Drive your back knee towards the wall without the heel lifting.
hamstand|Heel-up hamstring stretch|stretch|hamstrings|hamstand|45|s|One heel on a step or low bench, leg nearly straight;Stand tall, hips facing forwards;Tip forwards from your hips with a flat back|Along the back of your thigh, not behind your knee|Rounding down to reach your toes>Lead with your chest. It’s about tipping, not reaching;Locking your knee>Keep it a touch soft|Use a lower step.|Pull your toes back towards you.
fold|Standing forward fold|yoga|hamstrings lowerback calves|fold|40||Feet hip width, knees soft;Fold from your hips and let your head hang;Hold your elbows or rest your hands down|Backs of your legs, with your neck and back letting go|Forcing your legs straight>Bend your knees until your stomach meets your thighs, then work on straightening;Holding your head up>Let it hang and nod it gently|Rest your hands on a chair.|Straighten your legs a little more on each out-breath.
mountain|Mountain, arms up|yoga|sides shoulders|mountain|20||Stand tall, feet under your hips;Sweep your arms up as you breathe in;Reach up without shrugging|Long down both sides|Arching your lower back>Pull your ribs down and squeeze your bum;Holding your breath>In as you reach, out as you settle|Keep your arms wide.|Look up at your hands.
sidebend|Standing side stretch|stretch|sides|sidebend|30|s|Feet hip width, one hand on your hip;Reach the other arm up and over;Lean straight sideways, as if you’re between two panes of glass|From your hip to your armpit|Pushing your hip right out>Keep your weight even on both feet;Turning towards the floor>Keep your chest facing forwards|Do it sitting down.|Hold your top wrist and pull gently.
chestdoor|Doorway chest stretch|stretch|chest shoulders|chestdoor|45|s|Forearm on a door frame, elbow at shoulder height;Step through with the same-side foot back;Turn your chest gently away|Across the front of your chest and shoulder|Letting your shoulder roll forwards>Pull it back and down first;Elbow above your shoulder>Keep it level or just below|Put your elbow lower.|Step a little further through.
chestclasp|Hands-behind chest opener|stretch|chest shoulders|chestclasp|30||Clasp your hands behind you, or hold a towel;Straighten your arms and squeeze your shoulder blades;Lift your hands away from you|Across the front of your shoulders and chest|Arching your back to lift higher>Squeeze your bum and keep your ribs down;Poking your chin forwards>Tuck it in slightly|Hold a towel with your hands wide apart.|Lift your hands an inch more on each out-breath.
triceps|Overhead triceps stretch|stretch|shoulders sides|triceps|30|s|Drop one hand down between your shoulder blades;Hold that elbow with your other hand;Pull it gently behind your head|Back of your upper arm, down towards your armpit|Pushing your head forwards>Keep your head tall and move your arm to it;Ribs flaring>Squeeze your stomach|Hold your elbow in front instead.|Lean to the other side as you hold.
crossbody|Cross-body shoulder stretch|stretch|shoulders upperback|crossbody|30|s|Bring one arm straight across your chest;Hook it above the elbow with the other;Pull it in and keep that shoulder down|Back of your shoulder|Shrugging>Pull your shoulder down before you pull across;Twisting your body>Keep your chest facing forwards|Bend the arm you’re stretching.|Hold your breath out for a moment, then ease in.
necktilt|Side neck stretch|stretch|neck|necktilt|30|s|Sit or stand tall and drop your ear towards your shoulder;Rest your hand on your head. Don’t pull;Reach your other hand towards the floor|Side of your neck, down to your shoulder|Pulling on your head>The weight of your hand is plenty;Lifting the other shoulder>Keep reaching it down|Leave your hand off.|Turn your nose slightly towards your armpit.
chintuck|Chin tuck|move|neck|chintuck|30||Sit or stand tall;Slide your head straight back, as if making a double chin;Hold for two seconds, then let go|A gentle stretch at the base of your skull|Looking down>Keep your eyes level and slide back;Pushing hard>Small and easy, about ten times|Do it lying down with your head on the floor.|Hold each one for five seconds.
wrist|Wrist stretch|stretch|wrists|wrist|30|s|One arm straight out, palm away from you;Pull your fingers back towards you;Then flip your hand down and repeat|Inside of your forearm, then the top|Bending your elbow>Keep it straight to reach the forearm;Pulling on your fingertips>Hold across your palm|Bend your elbow slightly.|Press your palm into a wall.
legswing|Leg swing|move|hamstrings hipflexors|legswing|30|s|Hold something and stand on one leg;Swing the other forwards and back;Let it get higher as you loosen up|Loosening through your hip|Swinging so hard your back bends>Keep your body still and swing from your hip;Stiff standing leg>Soften that knee|Smaller swings.|Add swings from side to side.
armcircle|Arm circle|move|shoulders chest|armcircle|30||Arms by your sides, stand tall;Sweep them forwards, up and round;Ten each way|Warmth round your shoulders|Shrugging>Keep your shoulders low;Racing>Slow and as big as you can|Bend your elbows and circle those.|Hold a light band between your hands.
counter|Worktop stretch|stretch|sides hamstrings shoulders|counter|45||Hands on a worktop or desk;Walk back until your back is flat and level;Push your hips away and let your chest sink|Under your arms, and the backs of your legs|Letting your back sag>Pull your stomach in slightly;Craning your neck>Ears level with your arms|Hands higher up a wall.|Bend your knees and sink your chest further.
deepsquat|Deep squat hold|move|inner glutes calves|deepsquat|40||Feet a bit wider than your hips, toes out;Sink as low as your heels allow;Push your knees out with your elbows|Inner thighs, hips and ankles|Heels lifting>Hold a door frame, or put a book under your heels;Rounding right over>Keep your chest up|Sit on a low stool or a stack of books.|Shift slowly from side to side.
sidelunge|Side lunge stretch|stretch|inner|sidelunge|40|s|Feet very wide, toes forwards;Sit over one heel and keep the other leg straight;Hands on your thigh or the floor|Inside of your straight leg|Knee falling inwards>Push it out over your toes;Bending the straight leg>Go less deep|Hold a chair and go halfway.|Sink lower on each out-breath.
hipflexor|Half-kneeling hip stretch|stretch|hipflexors quads|hipflexor|60|s|One knee down on something soft, other foot in front;Tuck your hips under and squeeze that side’s bum;Move forwards an inch or two, no more|Front of the hip on the kneeling side|Arching your back and lunging far forwards>Tuck and squeeze first. You’ll need to move much less;Leaning forwards>Stay tall|Cushion under your knee, and hold a chair.|Raise the same-side arm and lean slightly away.
couch|Couch stretch|stretch|quads hipflexors|couch|60|s|Knee down against a wall or sofa, shin up it;Other foot out in front;Squeeze your bum and slowly bring your body upright|Whole front of your thigh, and into your hip|Staying folded forwards with your back arched>Squeeze your bum and only come up as far as you can keep it;Pain in your kneecap>Move your knee away from the wall and pad it|Keep your hands on the floor.|Get your bum back to the wall.
lowlunge|Low lunge|yoga|hipflexors sides|lowlunge|30|s|Step one foot forwards and drop your back knee;Let your hips sink forwards and down;Sweep your arms up|Front of your back hip, up to your ribs|Front knee caving in>Keep it over your middle toes;Dumping into your lower back>Pull your ribs in|Hands on your front thigh.|Lift your back knee off the floor.
lizard|Lizard|yoga|hipflexors inner|lizard|40|s|From a low lunge, put both hands inside your front foot;Walk that foot out wide;Let your hips sink|Both hips: front of the back one, inside of the front one|Hips staying up high>Let them drop as you breathe out;Front knee caving in>Push it gently out into your arm|Back knee down, hands on a book.|Go down to your forearms.
greatest|Lunge and reach|move|hipflexors upperback hamstrings|greatest|40|s|Big step into a lunge, hands on the floor;Lift the inside arm and turn your chest to the ceiling;Hand back down, and repeat slowly|Hips, upper back and chest, all at once|Turning only your arm>Follow your hand with your eyes;Back leg sagging>Push your back heel away|Back knee down.|Straighten your front leg between reaches.
anklerock|Knee-to-wall ankle rock|move|calves|anklerock|40|s|Front foot a hand’s width from a wall;Drive your knee over your toes to touch it;Rock back, and repeat with your heel down|Front or back of your ankle|Heel lifting>Move your foot closer to the wall;Knee falling inwards>Aim it over your little toe|Start closer.|Move your foot back a finger’s width.
child|Child’s pose|yoga|lowerback sides|child|45||Knees wide, big toes together;Sit back towards your heels;Reach your arms forwards and rest your head|Lower back, and down your sides|Hips up in the air>Sit back more, or put a cushion on your heels;Shoulders by your ears>Let them slide down your back|Rest your head and chest on a pillow.|Walk both hands to one side, then the other.
puppy|Puppy pose|yoga|shoulders sides chest|puppy|40||On hands and knees, hips over your knees;Walk your hands forwards and drop your chest;Rest your forehead down|Under your arms and across your chest|Sitting back on your heels>Hips stay above your knees;Collapsing into your lower back>Pull your stomach in gently|Forearms on a chair or sofa.|Rest your chin down instead of your forehead.
catcow|Cat and cow|move|lowerback upperback|catcow|40||On hands and knees;Breathe in: belly drops, chest and eyes lift;Breathe out: round your back up and tuck your chin|Your whole back, one bone at a time|Rushing>One breath for each half;Bending only your neck>Start each move from your hips|Do it sitting, hands on your knees.|Pause for a breath in each shape.
thread|Thread the needle|yoga|upperback shoulders|thread|40|s|On hands and knees;Slide one arm under you, palm up;Rest your shoulder and ear on the floor|Between your shoulder blades|Hips tipping over>Keep them above your knees;Weight on your neck>Push gently with your other hand|Rest your head on a cushion.|Reach your top arm over your head.
downdog|Downward dog|yoga|hamstrings calves shoulders|downdog|40||From hands and knees, lift your hips up and back;Push the floor away and lengthen your back;Bend your knees as much as you like|Backs of your legs, and under your shoulders|Rounding your back to get your heels down>Bend your knees and lift your hips. Heels don’t matter;Weight tipping on to your hands>Push your thighs back|Hands on a chair seat.|Pedal your heels, then hold one down.
highplank|High plank|yoga|lowerback|highplank|20||Hands under your shoulders;Straight from head to heels;Push the floor away|Your stomach working, not stretching|Hips sagging>Squeeze your bum;Holding your breath>Keep it slow|Knees down.|Lift one foot an inch.
cobra|Cobra|yoga|lowerback chest|cobra|25||Lie face down, hands beside your ribs;Lift your chest, mostly with your back;Keep your hips on the floor|Front of your stomach and hips|Pushing up high and crunching your lower back>Come up less and pull your chest forwards;Shoulders by your ears>Draw them down|Stay lower, elbows bent.|Take your hands off the floor for a second.
sphinx|Sphinx|yoga|lowerback|sphinx|45||Lie face down, elbows under your shoulders;Press your forearms down and lift your chest;Relax your bum and legs|A gentle bend in your lower back|Sinking between your shoulders>Push the floor away;Pinching in your back>Slide your elbows forwards|Lie with your chin on your hands.|Straighten your arms part way.
pronequad|Lying quad stretch|stretch|quads|pronequad|45|s|Lie face down with a strap or towel round one foot;Press your hips into the floor;Pull your heel towards your bum|Front of your thigh|Hip lifting off the floor>Press it down first, then pull;Knee drifting out>Keep your knees together|Use a longer strap.|Push into the strap for five seconds, relax, pull closer.|A strap or towel
seatfold|Seated forward fold|stretch|hamstrings lowerback|seatfold|60||Sit on a folded towel with your legs out;Tip your hips forwards and lengthen your back;Slide your hands down your legs|Backs of your thighs|Hunching to reach your toes>Bend your knees and tip from your hips. Your toes don’t matter;Pulling hard>Ease in with each out-breath|Bend your knees over a rolled towel.|Flex your feet and fold a little further.
butterfly|Butterfly|stretch|inner|butterfly|60||Sit tall with the soles of your feet together;Hold your ankles;Let your knees sink towards the floor|Inside of your thighs, near the top|Bouncing your knees>Let them hang and breathe;Slumping>Sit on a cushion|Move your feet further away.|Lean forwards from your hips.
straddle|Wide-leg side reach|stretch|inner sides|straddle|45|s|Sit with your legs wide, knees pointing up;Slide one hand down your leg;Reach the other arm over|Inner thigh, and all down one side|Rolling forwards on to your thigh>Keep both sit bones down;Knees rolling in>Point your toes up|Sit on a cushion with your knees bent.|Turn your chest to the ceiling.
seattwist|Seated twist|yoga|upperback glutes lowerback|seattwist|30|s|One leg out, other foot flat outside it;Sit tall and hug that knee;Turn towards it, one hand behind you|Across your back, and the outside of your hip|Slumping as you twist>Breathe in and grow, breathe out and turn;Cranking your neck>Turn your ribs first|Keep the bottom leg straight and sit on a cushion.|Put your elbow outside your knee.
chairfour|Chair figure four|stretch|glutes|chairfour|45|s|Sit tall, one ankle on the other knee;Flex that foot;Lean forwards from your hips with a flat back|Deep in the side of your bum|Rounding over>Lead with your chest;Pushing down on your knee>Let it hang|Don’t lean, just sit tall.|Hold for longer and breathe out slowly.
chairtwist|Chair twist|move|upperback lowerback|chairtwist|30|s|Sit tall, feet flat;Hold the side of the chair;Turn your ribs, then your head|Through the middle of your back|Sliding your knees>Keep them side by side;Holding your breath>Turn a bit more each time you breathe out|Cross your arms and turn less.|Look over your shoulder.
pigeon|Pigeon|yoga|glutes hipflexors|pigeon|60|s|One shin across in front, other leg long behind you;Keep your hips level, with a cushion under if they tip;Walk your hands forwards|Deep in the bum of your front leg|Tipping on to one hip>Put a cushion under it;Pain in your knee>Bring your heel in, or do the lying figure four instead|Do the lying figure four.|Bring your front shin closer to level with your hands.
figurefour|Lying figure four|stretch|glutes|figurefour|60|s|On your back, one ankle on the other knee;Hold behind the lower thigh;Pull it towards you and keep your head down|Side of your bum|Lifting your head>Rest it. Use a towel if you can’t reach;Hips curling up>Press your lower back down|Leave your foot on the floor.|Push your knee away with your elbow.
kneehug|Knee hug|stretch|glutes lowerback|kneehug|40|s|On your back, legs long;Pull one knee to your chest;Keep the other leg flat|Bum and lower back|Other leg popping up>Press the back of its knee down;Pulling on your kneecap>Hold behind your thigh|Keep the other knee bent.|Pull it towards the opposite shoulder.
hamstrap|Lying hamstring stretch|stretch|hamstrings|hamstrap|60|s|On your back with a strap or towel round one foot;Straighten that leg up;Pull it towards you, hips flat|Back of your thigh|Hips rolling off the floor>Lower your leg a bit;Knee bending a lot>Lower the leg until it’s nearly straight|Bend the other knee.|Push into the strap for five seconds, relax, pull closer.|A strap or towel
happybaby|Happy baby|yoga|inner lowerback glutes|happybaby|45||On your back, hold the outsides of your feet;Knees towards your armpits;Press your lower back down|Inner thighs, hips and lower back|Head and shoulders lifting>Hold your shins instead;Holding your breath>Rock gently from side to side|Hold behind your knees.|Straighten your legs a little.
bridge|Bridge|yoga|hipflexors chest|=bridge|25||On your back, feet near your bum;Press through your heels and lift your hips;Roll down one bone at a time|Front of your hips|Knees falling apart>Keep them over your feet;Pushing into your neck>Weight goes on your shoulders|Lift halfway.|Clasp your hands underneath you.
legswall|Legs up the wall|yoga|hamstrings lowerback|legswall|120||Sit side-on to a wall, then swing your legs up it;Bum close to the wall, arms wide;Do nothing at all|A light pull behind your legs, and everything slowing down|Forcing your legs straight>Move back from the wall;Pins and needles>Bend your knees for a while|Rest your calves on a chair.|Open your legs wide.
twist|Lying twist|yoga|lowerback glutes|twist|45|s|On your back, arms out wide;Drop both knees to one side;Look the other way|Lower back and the side of your hip|Shoulder lifting>Let your knees stay higher, on a cushion;Forcing your knees down>Let them get heavy|Cushion under your knees.|Straighten the top leg.
openbook|Open book|move|upperback chest|openbook|40|s|Lie on your side, knees bent and stacked, arms in front;Open your top arm right over behind you;Follow your hand with your eyes, then close|Upper back and chest|Knees coming apart>Hold them down with your bottom hand;Rushing>One slow breath each way|Put a cushion under your head and knees.|Stay open for three breaths.
warrior|Warrior two|yoga|inner quads|warrior|30|s|Feet wide, front toes out, back foot nearly side-on;Bend your front knee over your ankle;Arms long, look over your front hand|Inner thighs, and your front thigh working|Front knee falling inwards>Push it towards your little toe;Leaning over your front leg>Stack your shoulders over your hips|Bend your knee less.|Sink until your thigh’s level.
triangle|Triangle|yoga|hamstrings sides inner|triangle|30|s|Feet wide, front toes out, legs straight;Reach forwards over your front leg, then tip down;Hand on your shin, other arm up|Back of your front thigh, and your top side|Dropping your chest to reach the floor>Put your hand higher up your shin;Locking your front knee>Keep it soft|Hand on a chair.|Look up at your top hand.
tree|Tree|yoga|inner|tree|30|s|Stand on one leg;Other foot on your calf or inner thigh, never on your knee;Hands together, then up|Your standing foot and hip working|Pressing your foot into your knee>Above it or below it;Hip popping out>Grow tall through your head|Toes on the floor.|Close your eyes.
rest|Rest|yoga||rest|60||Lie on your back, arms by your sides;Let your feet fall open;Slow your breathing down|Nothing. That’s the point|Skipping it>Even a minute helps you settle|Pillow under your knees.|Stay longer.
rollback|Roll your upper back|roll|upperback|rollback|60||Roller across your upper back, hands behind your head;Lift your hips and roll slowly, shoulder blades only;Stop on tight spots and breathe|Between your shoulder blades|Rolling your lower back>Stop at the bottom of your ribs;Going fast>About an inch a second|Keep your bum on the floor.|Lean back over the roller for a breath.|A foam roller
rollquad|Roll your thighs|roll|quads|rollquad|60||Lie face down with the roller under your thighs;On your forearms, roll from hip to just above the knee;Bend and straighten your knee on tight spots|Front of your thighs|Rolling over your kneecaps>Stop above them;Sagging>Hold yourself like a plank|One leg at a time, other knee on the floor.|Cross one leg over the other.|A foam roller
rollcalf|Roll your calves|roll|calves|rollcalf|60||Sit with the roller under your calves, hands behind you;Lift your bum and roll from ankle to below the knee;Turn your feet in and out|Along your calves|Rolling behind your knees>Stay on the muscle;Holding your breath>Breathe out on the sore bits|Keep your bum down.|Stack one leg on the other.|A foam roller
rollglute|Roll your bum|roll|glutes|rollglute|45|s|Sit on the roller, one ankle on the other knee;Lean towards the crossed side;Small, slow rolls|One side of your bum|Rolling on bone>Shift until you’re on muscle;Too hard, too soon>Take weight on your hands|Both feet on the floor.|Use a tennis ball.|A foam roller
`;
export const STRETCHES: readonly Stretch[] = T.trim().split('\n').map((l) => {
  const [id, name, sort, areas, pose, secs, flags, how, feel, slips, easier, deeper, kit] = l.split('|');
  return { id, name, sort: sort as Sort, areas: areas.split(' ').filter(Boolean) as Area[], pose: pose.startsWith('=') ? pose.slice(1) : `y:${pose}`, secs: Number(secs), sides: flags === 's', how: how.split(';'), feel, easier, deeper, kit, level: LEVEL[id] ?? 0,
    slips: slips.split(';').map((x, i) => { const [t, fix] = x.split('>'); return { t, fix, not: SHOW[`${id}${i}`] }; }) };
});
const BY = new Map(STRETCHES.map((s) => [s.id, s]));
export const stretch = (id: string): Stretch => BY.get(id) ?? BY.get('child')!;
export const findStretch = (id: string): Stretch | undefined => BY.get(id);
/** Lets the exercise pictures draw a stretch, with the bit you're stretching lit up. */
export const asPicture = (s: Stretch): Exercise => ({ id: `y:${s.id}`, name: s.name, pattern: 'abs', kind: 'bodyweight', needs: [[]], cues: [], secondary: [], move: s.pose, primary: [...new Set(s.areas.slice(0, 2).flatMap((a) => AREAS.find((x) => x.id === a)!.lit))] as Muscle[] });

// ───────────── Routines
export interface Item { id: string; secs: number }
export interface Routine { id: string; name: string; about: string; items: Item[]; own?: boolean }
const R = (id: string, name: string, about: string, list: string): Routine => ({ id, name, about, items: list.split(' ').map((x) => { const [s, n] = x.split(':'); return { id: s, secs: n ? Number(n) : stretch(s).secs }; }) });
export const ROUTINES: Routine[] = [
  R('morning', 'Wake up', 'Gets the stiffness out before the kettle’s boiled.', 'catcow:40 child:30 downdog:30 lowlunge:25 fold:30 mountain:20 sidebend:20'),
  R('desk', 'Desk break', 'No floor, no kit. For the middle of a long day.', 'chintuck:30 necktilt:25 chestclasp:25 wrist:20 chairtwist:20 chairfour:30 counter:30'),
  R('warmup', 'Before you lift', 'Moving, not holding. Long holds straight before heavy sets can take the edge off your strength.', 'legswing:25 armcircle:30 catcow:30 greatest:35 deepsquat:40 anklerock:25'),
  R('hips', 'Hips and hamstrings', 'For legs that feel welded to a chair.', 'hipflexor:60 lizard:40 pigeon:60 seatfold:60 butterfly:60 hamstrap:60 figurefour:45'),
  R('upper', 'Neck, chest and shoulders', 'Undoes screens, driving and too much pressing.', 'necktilt:30 crossbody:30 chestdoor:45 triceps:30 puppy:45 thread:40 openbook:40'),
  R('full', 'Whole-body flexibility', 'Every big area, held long enough to count. Do it two or three times a week.', 'calfwall:45 hamstand:45 quadstand:45 chestdoor:45 hipflexor:60 downdog:40 child:45 seatfold:60 butterfly:60 pigeon:60 twist:45 rest:45'),
  R('splits', 'Towards the splits', 'Long holds for hips, hamstrings and inner thighs. Slow going, and worth it.', 'greatest:40 hipflexor:60 couch:60 lizard:45 hamstrap:75 straddle:45 butterfly:75 sidelunge:40 rest:30'),
  R('sun', 'Sun salutation', 'The classic flow, three times round, one slow breath or two in each shape.', [0, 1, 2].map(() => 'mountain:10 fold:12 lowlunge:12 highplank:10 cobra:12 downdog:20 fold:10').join(' ')),
  R('gentle', 'Gentle yoga', 'Slow and mostly on the floor. Good on a rest day.', 'child:45 catcow:45 thread:35 downdog:35 lizard:35 sphinx:40 pigeon:50 seattwist:30 bridge:25 happybaby:45 rest:75'),
  R('strongyoga', 'Standing yoga', 'Balance and legs as well as stretching.', 'mountain:20 fold:25 downdog:30 highplank:20 lowlunge:30 warrior:35 triangle:30 tree:30 deepsquat:40 fold:30 rest:45'),
  R('back', 'Stiff lower back', 'Easy movement for a back that’s stiff, not injured. If pain shoots down your leg, or you feel numb or weak, stop and see a GP or physio.', 'catcow:60 child:45 kneehug:40 figurefour:45 sphinx:40 twist:45 legswall:90'),
  R('bed', 'Before bed', 'Everything lying down, lights low.', 'child:60 butterfly:60 figurefour:45 twist:45 happybaby:45 legswall:150 rest:90'),
  R('roller', 'Foam roller', 'Slow rolling for your legs and upper back. It can take the edge off soreness for a while.', 'rollcalf:60 rollquad:75 rollglute:45 rollback:75 openbook:35 child:40'),
];
/**
 * Which side the picture shows as drawn. Facing right, the near side is the figure's right. Facing you, it works like
 * a mirror: what's on the right of the screen is your right, and these few stretch the side on the left of it.
 */
const DRAWN_LEFT = new Set(['sidebend', 'necktilt', 'sidelunge', 'openbook']);
export const mirrored = (id: string, side: 'left' | 'right' | null) => !!side && (side === 'left') !== DRAWN_LEFT.has(id);
export const PREP = 8, SWAP = 5;
export interface Step { id: string; side: 'left' | 'right' | null; secs: number; prep: number; /** Which item of the routine this is part of. */ n: number }
/** Everything the player does, in order: time to get into position, then each side. */
export const stepsOf = (items: Item[]): Step[] => items.flatMap((x, n): Step[] => (stretch(x.id).sides ? [{ id: x.id, side: 'left' as const, secs: x.secs, prep: PREP, n }, { id: x.id, side: 'right' as const, secs: x.secs, prep: SWAP, n }] : [{ id: x.id, side: null, secs: x.secs, prep: PREP, n }]));
export const routineSecs = (items: Item[]) => stepsOf(items).reduce((t, s) => t + s.secs + s.prep, 0);
export const minutesOf = (items: Item[]) => Math.max(1, Math.round(routineSecs(items) / 60));

/** Stretching time per area, from what was actually held. */
export function areaTime(items: Item[]): Partial<Record<Area, number>> {
  const out: Partial<Record<Area, number>> = {};
  for (const x of items) { const s = stretch(x.id); if (s.sort === 'roll') continue; s.areas.forEach((a, i) => { if (i < 2) out[a] = (out[a] ?? 0) + x.secs; }); }
  return out;
}
/** Best first for each area: the ones you can relax into and hold. */
const BEST: Record<Area, string[]> = {
  neck: ['necktilt', 'chintuck'], shoulders: ['crossbody', 'puppy', 'triceps', 'thread'], chest: ['chestdoor', 'openbook', 'chestclasp'], sides: ['child', 'sidebend', 'counter', 'straddle'], upperback: ['thread', 'openbook', 'seattwist', 'catcow'],
  lowerback: ['child', 'twist', 'catcow', 'kneehug', 'sphinx'], hipflexors: ['hipflexor', 'couch', 'lizard', 'lowlunge'], glutes: ['figurefour', 'pigeon', 'seattwist', 'kneehug'], inner: ['butterfly', 'sidelunge', 'straddle', 'happybaby'],
  quads: ['quadstand', 'couch', 'pronequad'], hamstrings: ['hamstrap', 'seatfold', 'hamstand', 'downdog'], calves: ['calfwall', 'soleus', 'downdog', 'anklerock'], wrists: ['wrist'],
};
/**
 * Builds a routine for the areas you give it, most important first, that fits the time. `turn` gives a different
 * one. Standing comes first and lying down last, and each area gets at least one good hold before any gets two.
 */
export function buildRoutine(areas: Area[], minutes: number, turn = 0): Item[] {
  const out: Item[] = [], used = new Set<string>(), limit = minutes * 60 + 20;
  const hold = minutes >= 12 ? 60 : minutes >= 7 ? 45 : 30;
  for (let round = 0; round < 4; round++) for (const a of areas) {
    const l = BEST[a], id = l.map((_, i) => l[(i + turn) % l.length]).find((x) => !used.has(x));
    if (!id) continue;
    const next = [...out, { id, secs: Math.min(hold, Math.max(30, stretch(id).secs)) }];
    if (routineSecs(next) > limit) continue;
    used.add(id); out.push(next[next.length - 1]);
  }
  if (!out.length && areas.length) out.push({ id: BEST[areas[0]][turn % BEST[areas[0]].length], secs: 30 });
  return [...out].sort((x, y) => stretch(x.id).level - stretch(y.id).level);
}
/** What a workout used, as places to stretch: hardest worked first. */
export function areasWorked(s: Pick<Session, 'slots'>, primary: (ex: string) => { primary: Muscle[]; pattern: string }): Area[] {
  const n = new Map<Area, number>();
  for (const l of s.slots) {
    const sets = l.sets.filter((x) => x.done && !x.warmup).length, e = primary(l.exercise);
    if (!sets) continue;
    e.primary.forEach((m, i) => AREAS.forEach((a) => { if (a.from.includes(m)) n.set(a.id, (n.get(a.id) ?? 0) + sets * (i ? 0.7 : 1)); }));
    // Squats and lunges work the front of your hips too.
    if (['squat', 'lunge', 'legext'].includes(e.pattern)) n.set('hipflexors', (n.get('hipflexors') ?? 0) + sets * 0.6);
  }
  return [...n].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
}
/**
 * How much is worth doing. Pooled trials found gains level off at about 10 minutes a week for each muscle (Ingram
 * and others, Sports Medicine 2025), and little happens below about 5 (Thomas and others, 2018).
 */
export const WEEKLY = 600;
export interface StretchLog { day: string; start: number; secs: number; name: string; items: Item[]; feel?: 1 | 2 | 3 }
export function weekly(logs: StretchLog[], since: string): Partial<Record<Area, number>> {
  const out: Partial<Record<Area, number>> = {};
  for (const l of logs) if (l.day >= since) for (const [a, s] of Object.entries(areaTime(l.items)) as [Area, number][]) out[a] = (out[a] ?? 0) + s;
  return out;
}
/** Tight spots in the order they need attention: least time this week first, keeping your own order for ties. */
export const neediest = (tight: Area[], wk: Partial<Record<Area, number>>): Area[] => [...tight].sort((a, b) => Math.floor((wk[a] ?? 0) / 60) - Math.floor((wk[b] ?? 0) / 60) || tight.indexOf(a) - tight.indexOf(b));

// ───────────── Checks you can repeat to see whether it's working
export interface FlexTest { id: string; name: string; areas: Area[]; pose: string; how: string[]; ask: string; /** Is a smaller number better? */ less: boolean; good: string }
export const TESTS: FlexTest[] = [
  { id: 'toes', name: 'Toe touch', areas: ['hamstrings', 'lowerback'], pose: 'y:fold', how: ['Warm up for a couple of minutes first', 'Stand with your legs straight and fold slowly', 'Hold it for two seconds and measure from your fingertips to the floor'], ask: 'Gap to the floor (cm). 0 if you touch it', less: true, good: 'Touching the floor' },
  { id: 'wall', name: 'Knee to wall', areas: ['calves'], pose: 'y:anklerock', how: ['Stand or kneel with one foot facing a wall', 'Touch the wall with your knee, heel flat', 'Move back until you only just can, then measure from big toe to wall. Use your stiffer side'], ask: 'Toe to wall (cm)', less: false, good: 'About 10 cm or more' },
  { id: 'back', name: 'Hands behind your back', areas: ['shoulders', 'chest'], pose: 'y:triceps', how: ['One hand over your shoulder, the other up from below', 'Reach them towards each other', 'Measure the gap between your fingertips. Use your stiffer side'], ask: 'Gap between fingertips (cm). 0 if they meet', less: true, good: 'Fingertips touching' },
  { id: 'knees', name: 'Butterfly', areas: ['inner'], pose: 'y:butterfly', how: ['Sit against a wall, soles of your feet together', 'Pull your heels in as close as is comfortable', 'Let your knees drop and measure from the floor to the outside of your knee'], ask: 'Knee to floor (cm)', less: true, good: 'Under about 15 cm' },
];
export interface FlexLog { day: string; test: string; cm: number }
