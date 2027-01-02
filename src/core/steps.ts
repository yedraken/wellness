import { moveFor } from './moves';
import type { Exercise } from './types';

/**
 * Coaching in time with the picture. For each movement: how to set up, what to do on the way out (from the first
 * pose to the last), what to do on the way back, how many seconds each takes, and which half you breathe in on.
 */
export interface Phase { name: string; cue: string; secs: number; breathe: 'in' | 'out' | null }
export interface Steps { set: string[]; out: Phase; back: Phase | null; pause: number }

// id | set-up; set-up; set-up | First half: cue | Second half: cue | seconds out-pause-back | which half you breathe in on
const T = `
lowfly|Pulleys low on both sides; Step forwards in a split stance; Keep a slight bend in your elbows|Sweep: up and in towards chin height|Open: follow the same arc down and out|1-1-3|2
highfly|Pulleys above shoulder height; Step forwards and brace; Keep your elbows soft|Sweep: down and in towards your hips|Open: guide the handles back up slowly|1-1-3|2
flyone|One pulley at chest height; Step out and face forwards; Keep the elbow soft|Sweep: bring the handle across your chest|Open: keep the same bend on the way back|1-1-3|2
cablerear|Face two shoulder-height pulleys; Take the opposite handles; Start with hands close|Open: spread your arms at shoulder height|Close: bring the handles together slowly|1-1-3|2
rearone|Pulley at shoulder height; Take the handle in the far hand; Stand tall with a soft elbow|Open: draw the handle across and out to your side|Close: return across your body under control|1-1-3|2
pressup|Set handles near the upper chest; Back against the inclined pad; Feet planted|Press: drive forwards and upwards|Return: follow the arms down to the upper chest|1-0-3|2
pressdown|Handles beside the lower chest; Shoulders on the pad; Feet flat|Press: drive forwards and slightly down|Return: bring the handles up to your lower chest|1-0-3|2
converge|Handles at chest level; Sit against the pad; Keep wrists straight|Press: let the handles come in as you push forwards|Return: follow the levers out and back slowly|1-0-3|2
convergeone|Set the seat at chest level; Use one independent arm; Brace against the pad|Press: guide one handle forward and inward|Return: keep your chest facing forwards|1-0-3|2
lowrow|Chest against the pad; Feet planted; Reach forwards and down|Row: pull your elbows towards your waist|Reach: extend slowly with your chest on the pad|1-1-3|2
highrow|Chest against the pad; Feet planted; Reach up and forwards|Row: pull down towards your ribs|Reach: extend forwards and up slowly|1-1-3|2
horizontalpress|Back and pelvis against the seat; Foot flat on the platform; Take up the weight|Press: push horizontally until the knees are almost straight|Return: bend the knees without lifting your hips|1-0-3|2
standingcurl|Stand at the support; Align knee and pivot; Roller above your heel|Curl: bring the heel up behind you|Lower: straighten the knee slowly|1-1-3|2
kneelingcurl|Rest the other knee on the support; Align working knee and pivot; Roller above the heel|Curl: lift the heel while keeping the thigh still|Lower: guide the roller down slowly|1-1-3|2
squat|Bar across the meat of your upper back, not your neck; Feet a little wider than your hips, toes out 15 to 30°; Take a big breath into your stomach and brace|Lower: bend knees and hips together and sit between your heels|Drive: push the floor away and keep your chest up|3-0-1|1
boxsquat|Box at knee height or just below, right behind you; Feet slightly wider than your shoulders; Big breath, brace|Sit back: reach for the box with your hips and touch it softly|Drive: push through your whole foot without rocking|3-1-1|1
frontsquat|Bar on the front of your shoulders, touching your throat; Fingertips under the bar, elbows pointing forwards; Feet shoulder width, toes slightly out|Lower: elbows up, sit straight down between your feet|Drive: lead with your elbows as you stand|3-0-1|1
goblet|Hold the weight against your chest, or your hands together; Feet shoulder width, toes slightly out; Stand tall and brace|Lower: knees go forwards and out as you sit down|Stand: push through your whole foot until you’re tall|3-1-1|1
pistol|Stand on one leg in front of a bench or box; Other leg out in front; Arms forwards for balance|Lower: sit back on one leg until you touch|Stand: push through your whole foot|3-0-1|1
plyopush|Hands just wider than your shoulders; Body in one line; Start at the bottom, chest near the floor|Explode: push so hard your hands lift off|Land: soft elbows, straight down into the next|1-0-1|2
chairsquat|Stand just in front of a firm chair; Feet hip width, arms out in front; Lean forwards slightly from your hips|Sit: slowly, until you just touch the seat|Stand: push through your heels without using your hands|3-0-1|1
hack|Back and hips flat on the pad, shoulders under theirs; Feet mid-platform, shoulder width; Release the safeties and keep hold|Lower: let your knees come forwards until your thighs pass level|Press: push the platform away through your whole foot|3-1-1|1
legpress|Bum and lower back flat on the seat; Feet shoulder width, mid-platform; Take the weight, then let the safeties off|Press: push until your knees are nearly straight|Lower: bring your knees towards your armpits, slowly|1-0-3|2
legpresscalf|Legs nearly straight; Balls of your feet on the bottom edge; Leave the safeties in|Press: push your toes away|Stretch: let your toes come right back|1-1-3|2
lunge|Stand in a long split stance, feet hip width apart like train tracks; Back heel up; Weight on your front foot|Lower: drop your back knee straight down|Rise: push the floor away with your front foot|3-1-1|1
bss|Laces of your back foot on a bench; Hop your front foot out about two feet; Lean forwards slightly|Lower: hips down and slightly back until your front thigh is level|Rise: push through the middle of your front foot|3-1-1|1
barlunge|Bar on your upper back; Long split stance, feet hip width apart; Back heel up, brace|Lower: straight down until your back knee nearly touches|Rise: front foot pushes, body stays tall|3-0-1|1
stepup|Box about knee height; Whole front foot on it; Lean over that foot|Step up: stand on the top leg without pushing off the floor|Lower: take your time until your back toes touch|1-1-3|2
wallsit|Back flat on a wall; Slide down until your knees are at 90°; Feet under your knees|Hold: press your heels down and keep breathing||30-0-0|0
sissy|Hold a post; Feet hip width, heels up; Squeeze your bum so your hips stay open|Lean back: knees go forwards, body stays in one line|Return: squeeze your thighs to pull yourself up|3-0-1|1
shrimp|Stand on one leg and hold the other foot behind you; Free arm out in front; Hold a wall at first|Lower: sit back until your back knee touches softly|Stand: push through your whole foot|3-0-1|1
legext|Knee joint in line with the machine’s pivot; Pad on your shins, just above your feet; Lean back a touch and hold the handles|Extend: straighten your legs and squeeze|Lower: slowly, until you feel your thighs stretch|1-1-3|2
seatedcurl|Knees in line with the pivot; Thigh pad down tight; Lean forwards slightly|Curl: pull your heels right under the seat|Return: slowly, until your legs are nearly straight|1-1-3|2
lyingcurl|Knees just off the end of the bench; Pad above your heels; Hips pressed down|Curl: heels towards your bum|Lower: slowly, all the way out|1-1-3|2
heelcurl|Lie on your back, heels on something that slides or rolls; Lift your hips; Arms flat for balance|Curl: pull your heels in, hips stay high|Return: slide out slowly without dropping|1-1-3|2
calf|Balls of your feet on a step, heels hanging off; Legs nearly straight; Hold something for balance|Rise: up on to your big toes|Lower: sink your heels well below the step|1-1-3|2
toeraise|Back against a wall; Feet a step out in front; Legs straight|Lift: pull your toes up towards your shins|Lower: slowly, without slapping down|1-1-2|2
calfpress|Sit with one leg straight; Loop round the ball of your foot; Pull the band tight|Push: point your toes away|Return: let the band pull them right back|1-1-3|2
seatedcalf|Pad just above your knees; Balls of your feet on the plate; Take the safety off|Rise: push up on to your toes|Lower: heels all the way down|1-1-3|2
sideleg|Stand tall and hold something; Weight on the inside leg; Toes pointing forwards|Lift: lead with your heel, out to about 40°|Lower: fight it on the way in|1-1-3|2
legin|Cuff on the leg nearest the machine; Stand tall and hold on; Let the cable take your leg out|Pull in: across in front of your standing leg|Return: slowly, until your inner thigh stretches|1-1-3|2
sidelying|Lie on your side in a straight line; Head on your arm; Roll your top hip slightly forwards|Lift: heel leads, leg slightly behind you|Lower: slowly, without letting it rest|1-1-3|2
abduct|Pads against the outside of your knees; Lean forwards slightly; Hold the handles lightly|Open: push out through your knees|Close: slowly, don’t let the stack touch|1-1-3|2
adduct|Set it as wide as is comfortable; Pads inside your knees; Sit tall|Squeeze: bring your knees together|Open: slowly, until you feel a stretch|1-1-3|2
cossack|Feet about twice shoulder width; Toes slightly out; Hands together in front|Shift: sit over one heel, other leg straight|Return: push back to the middle|3-1-1|1
quadkick|On all fours, hands under shoulders; Knees under hips; Brace as if someone’s about to poke your stomach|Lift: push one heel to the ceiling, knee bent|Lower: slowly, without touching down|1-1-2|2
deadlift|Bar over your laces, feet hip width; Grip just outside your legs; Chest up, pull the slack out until the bar clicks|Lift: push the floor away and keep the bar on your legs|Lower: hips back first, then bend your knees|1-1-2|2
clean|Bar over your laces, hands just outside your legs; Chest up, back flat; Arms long like ropes|Pull: slow off the floor, then jump and shrug|Reset: lower it to your hips, then the floor|1-0-2|2
hinge|Stand tall with the weight on your thighs; Feet hip width; Soften your knees and keep them there|Lower: push your bum to the wall behind you|Rise: squeeze your bum and stand tall|3-1-1|1
sldl|Stand on one leg with a soft knee; Hold a wall with your free hand if you like; Hips square to the front|Lower: tip forwards as your back leg rises|Rise: pull yourself up with the back of your thigh|3-1-1|1
goodmorning|Weight across your upper back; Feet hip width, knees soft; Chest up|Bow: push your hips back with a flat back|Rise: drive your hips forwards|3-0-1|1
bridge|Lie on your back, feet flat, heels near your bum; Tuck your chin; Tilt your hips under|Lift: push through your heels until you’re straight|Lower: roll down slowly|1-2-2|2
thrust|Bottom of your shoulder blades on the bench; Weight in the crease of your hips, with padding; Feet flat, shins upright at the top|Drive: push through your heels to level|Lower: hips down, ribs stay down|1-1-3|2
kickback|Hold on and lean forwards slightly; Weight on your standing leg; Brace|Kick: push your heel back and squeeze|Return: slowly, to just past the other foot|1-1-3|2
swing|Weight on the floor a foot in front of you; Hinge, tip it towards you; Back flat|Snap: drive your hips and let it float to chest height|Guide: let it fall, then fold at the last moment|1-0-1|2
pushup|Hands just wider than your shoulders; Body in one line, squeeze your bum; Look at the floor just ahead|Lower: elbows about 45°, chest to the floor|Push: spread the floor apart with your hands|3-0-1|1
incpush|Hands on a bench, table or sofa arm; Step back until you’re in one line; Squeeze your bum|Lower: chest to the edge, elbows about 45°|Push: all the way to straight arms|3-0-1|1
wallpush|Hands on a wall at chest height; Step back about two feet; Body straight|Lower: bring your nose to the wall|Push: until your arms are straight|3-0-1|1
kneepushup|Knees down, hips forwards; Straight from knees to head; Hands just wider than your shoulders|Lower: chest and hips go down together|Push: up in one piece|3-0-1|1
pike|From a push-up, walk your feet in; Hips high, body in an upside-down V; Look at your feet|Lower: head goes down and slightly ahead of your hands|Push: up and back to the V|3-0-1|1
handstand|Chest facing a wall, hands a foot away from it; Walk your feet up; Push the floor away|Hold: ribs in, squeeze your bum, breathe||20-0-0|0
plank|Elbows under your shoulders; Legs straight, feet hip width; Tuck your hips under|Hold: squeeze your bum and stomach, breathe slowly||30-0-0|0
hightap|Top of a push-up, feet wider than your hips; Hands under your shoulders; Brace|Tap: touch the opposite shoulder without your hips turning|Swap: put it down quietly, then the other side|1-1-1|0
revplank|Sit with your legs out; Hands just behind you, fingers forwards; Shoulders back|Hold: lift your hips until you’re straight, look up||20-0-0|0
bench|Eyes under the bar, feet flat; Shoulder blades pinched together and down; Hands so your forearms are upright at the bottom|Lower: to mid-chest, elbows about 45°|Press: up and slightly back over your shoulders|3-1-1|1
floorpress|Lie with your knees bent; Shoulder blades pinched; Hands above your chest|Lower: until your upper arms rest on the floor|Press: straight up|2-1-1|1
incline|Bench at about 30°; Shoulder blades pinched, feet flat; Weights over your upper chest|Lower: to your upper chest, feel the stretch|Press: up and slightly together|3-1-1|1
machinepress|Seat so the handles are level with mid-chest; Back flat on the pad; Shoulders down|Press: push away without shrugging|Return: slowly, until your chest stretches|1-0-3|2
standpress|Stagger your feet; Hands at your chest; Brace and lean in slightly|Press: straight out until your arms are long|Return: slowly, all the way back to your chest|1-1-3|2
fly|Stand in the middle, one foot forwards; Soft bend in your elbows; Chest up|Hug: sweep your hands together|Open: slowly, until your chest stretches|1-1-3|2
pecdeck|Seat so your hands are at chest height; Back on the pad; Soft elbows|Close: bring your upper arms together|Open: slowly, as wide as is comfortable|1-1-3|2
revpec|Chest on the pad, facing in; Handles at shoulder height; Arms nearly straight|Open: push your hands out to the walls|Close: slowly, without letting go of the tension|1-1-3|2
lyingfly|Lie with the weights above your chest; Palms facing, soft elbows; Shoulder blades pinched|Hug: bring them up and together|Open: slowly, to bench height and no lower|1-0-3|2
dip|Arms straight, shoulders pushed down; Legs still; Lean forwards for chest, upright for triceps|Lower: until your upper arms are level|Push: back to straight arms|3-0-1|1
benchdip|Hands on the edge beside your hips; Slide off the front; Feet out|Lower: bend your elbows to 90° and stop|Push: straighten your arms|3-0-1|1
seateddip|Belt or thighs under the pad; Shoulders down; Elbows close|Push: down until your arms are straight|Return: slowly, until your elbows pass 90°|1-1-3|2
pullup|Hands just wider than your shoulders; Full hang; Pull your shoulders down first|Pull: elbows to your ribs, chest to the bar|Lower: slowly, to straight arms|1-1-3|2
hang|Hands shoulder width, thumbs round the bar; Step off gently; Pull your shoulders down an inch|Hold: breathe slowly and grip hard||30-0-0|0
pulldown|Thighs tight under the pad; Hands just wider than your shoulders; Lean back slightly, chest up|Pull: elbows down to your sides|Return: slowly, until your lats stretch|1-1-3|2
latpull|Hands wide on the band above your head; Arms nearly straight; Ribs down|Pull: apart and down to your collarbone|Return: slowly, back overhead|1-1-3|2
doorrow|Hold both sides of a door frame, or a towel round a sturdy post; Feet close to it; Lean back with straight arms|Pull: chest to the frame, elbows back|Return: slowly, until your arms are long|1-1-3|2
straightarm|Stand back from the cable; Lean forwards slightly; Arms nearly straight|Sweep: hands down to your thighs|Return: slowly, until your lats stretch|1-1-3|2
pullover|Lie along the bench; Weight over your chest; Fixed bend in your elbows|Reach: back over your head until you feel a stretch|Pull: back over your chest|3-1-1|1
bentrow|Hinge until your back is nearly level; Knees soft; Arms hanging long|Row: elbows back, weight to your stomach|Lower: slowly, let your shoulder blades spread|1-1-3|2
onearmrow|Hand and lean on a bench; Back flat, hips square; Let the weight pull your shoulder down|Row: elbow to your hip|Lower: slowly, all the way down|1-1-3|2
chestrow|Chest on the pad, chin over the top; Feet planted; Arms hanging|Row: squeeze your shoulder blades together|Lower: slowly, until your arms are long|1-1-3|2
seatedrow|Feet on the plate, knees soft; Sit tall; Reach forwards|Row: shoulders back, then elbows past your sides|Return: slowly, shoulders glide forwards|1-1-3|2
invrow|Bar at hip height; Lie underneath, hands just wider than your shoulders; Body in one line|Pull: chest to the bar|Lower: slowly, stay stiff|1-1-3|2
prone|Lie face down, forehead on a towel; Arms out in front, thumbs up; Squeeze your bum|Sweep: lift your arms and draw your elbows to your ribs|Reach: back out in front without touching down|2-1-2|2
shrug|Stand tall, weights by your sides; Arms long; Chin tucked|Shrug: shoulders straight up to your ears|Lower: slowly, all the way down|1-2-2|2
rearfly|Chest supported or hinged over; Weights hanging; Soft elbows|Open: hands out to the walls|Lower: slowly|1-1-3|2
yraise|Chest on an incline bench; Thumbs up; Light weights|Raise: up and out in a Y|Lower: slowly|1-1-3|2
pullapart|Arms out at shoulder height; Hands shoulder width on the band; Shoulders down|Pull: hands apart until it touches your chest|Return: slowly|1-1-2|2
facepull|Rope at face height; Step back, arms long; Thumbs pointing back|Pull: towards your eyes, elbows high and wide|Return: slowly, let your shoulders glide forwards|1-1-3|2
extrot|Elbow at your side, bent 90°; Towel under your arm; Stand tall|Turn: hand out to the side|Return: slowly, across your stomach|1-1-3|2
ohp|Weight at your collarbone, hands just outside your shoulders; Squeeze your bum, ribs down; Forearms upright|Press: up, and move your head through at the top|Lower: slowly, back to your collarbone|1-0-3|2
seatedohp|Back on the pad, feet flat; Weights at ear height; Elbows slightly in front of you|Press: up and slightly together|Lower: slowly, to ear height or below|1-0-3|2
lateral|Weights by your sides; Lean forwards a touch; Soft elbows|Raise: elbows lead, out to shoulder height|Lower: slowly, stop just short of your sides|1-0-3|2
frontraise|Weights on your thighs; Stand tall, ribs down; Soft elbows|Raise: to eye level|Lower: slowly|1-0-3|2
uprightrow|Hands at least shoulder width; Weights on your thighs; Shoulders down|Pull: elbows lead, up to shoulder height|Lower: slowly|1-0-2|2
halo|Hold the weight upside down at your chest; Squeeze your bum; Ribs down|Circle: round one side of your head|Circle back: round the other side|2-0-2|0
curl|Stand tall, palms forwards; Elbows by your sides; Shoulders down|Curl: only your forearms move|Lower: slowly, all the way to straight|1-1-3|2
baycurl|Face away from a low cable; Step forwards until your arm’s behind you; Stand tall|Curl: elbow stays back|Lower: slowly, into the stretch|1-1-3|2
preacher|Armpit snug on top of the pad; Upper arm flat on it; Sit tall|Curl: until your forearm’s nearly upright|Lower: slowly, stop just short of straight|1-1-3|2
pushdown|Elbows at your sides; Lean forwards slightly; Hands at chest height|Push: straighten your arms fully|Return: slowly, until your forearms pass level|1-1-3|2
overheadext|Weight behind your head; Elbows pointing up; Ribs down, bum tight|Extend: straighten your arms|Lower: slowly, deep behind your head|1-0-3|2
skull|Lie with the weight over your eyes; Upper arms tipped slightly back; Elbows shoulder width|Lower: behind the top of your head|Extend: straighten your elbows|3-0-1|1
kickbacktri|Hinge until your back is nearly level; Upper arm along your ribs; Elbow at 90°|Extend: straighten until your arm is level|Return: slowly|1-1-2|2
wrist|Forearms on your thighs, wrists off the end; Palms up; Light weight|Curl: roll your hands up|Lower: let it roll towards your fingertips|1-1-3|2
crunch|Lie with your knees bent; Fingertips by your ears; Lower back pressed down|Curl: ribs to hips, shoulder blades off the floor|Lower: slowly, one bone at a time|1-1-2|2
seatcrunch|Pivot level with your lower ribs; Feet flat; Hands resting|Crunch: round forwards, breathe out|Return: slowly, sit tall|1-1-3|2
cablecrunch|Kneel a step back from the cable; Rope by your ears; Hips still|Crunch: curl your elbows to your thighs|Return: slowly, let it stretch you|1-1-3|2
hangraise|Hang with your shoulders pulled down; Legs still; Squeeze your bar hard|Raise: knees up, then tuck your hips under|Lower: slowly, don’t swing|1-1-3|2
lyingraise|Lie flat, hands by your hips; Lower back pressed down; Legs just off the floor|Raise: legs to the ceiling|Lower: slowly, stop before your back lifts|1-0-3|2
hollow|Lie flat, arms overhead; Press your lower back down; Lift arms, shoulders and legs|Hold: small breaths, back stays flat||20-0-0|0
lsit|Sit tall, hands by your hips; Shoulders pushed down; Tuck your knees at first|Hold: lift your bum and legs off the floor||10-0-0|0
dragonflag|Lie on a bench and hold on behind your head; Lift your legs and hips up; Weight on your upper back|Lower: whole body in one line, slowly|Raise: as high as you can keep it straight|4-0-1|1
deadbug|Lie with arms up, knees over hips; Press your lower back down; Breathe out|Reach: opposite arm and leg, long and slow|Return: back to the middle|2-1-2|2
bear|On all fours, toes tucked; Lift your knees two inches; Back flat|Hold: push the floor away, breathe||30-0-0|0
climber|Top of a push-up; Shoulders over your hands; Hips level|Drive: one knee to your chest|Swap: change legs, stay low|1-0-1|0
rollout|Kneel with your hands on the wheel; Tuck your hips under; Arms straight|Roll out: as far as your back stays flat|Pull: back with your stomach|3-0-2|1
sideplank|Elbow under your shoulder; Feet stacked or staggered; Body straight|Lift: hips up until you’re in one line|Lower: slowly, and lift again, or hold|2-10-2|0
sidebend|One weight, other hand on your head; Feet hip width; Stand tall|Lower: slide straight down your leg|Rise: pull yourself up with the other side|3-0-1|1
twist|Stand side-on, feet shoulder width; Arms long; Hips facing forwards|Turn: ribs and arms go together|Return: slowly|1-1-3|2
seattwist|Sit tall or lean back slightly; Feet planted; Weight at your chest|Turn: your chest follows your hands|Turn back: slowly, through the middle|2-0-2|0
birddog|On all fours, back flat; Hands under shoulders, knees under hips; Brace|Reach: opposite arm and leg, long not high|Return: slowly, without tipping|1-3-2|2
backext|Pad just below your hip bones; Heels locked in; Back flat|Rise: until your body’s straight|Lower: slowly, fold at the hips|1-1-3|2
seatedback|Feet flat, pad on your shoulder blades; Arms crossed; Sit tall|Push: back until you’re just past upright|Return: slowly forwards|2-1-3|2
revhyper|Hips on the edge, chest on the pad; Hold the handles; Legs hanging|Raise: legs up to level|Lower: slowly, control the swing|1-1-3|2
superman|Lie face down, arms out in front; Look at the floor; Squeeze your bum|Lift: arms, chest and legs, just off the floor|Lower: slowly|1-2-2|2
carry|Pick the weights up like a deadlift; Stand tall, shoulders back; Look ahead|Walk: short, quick, quiet steps||30-0-0|0
overcarry|Press the weight up and lock your elbow; Arm by your ear; Ribs down|Walk: slow, tall steps||30-0-0|0
sled|Hands low on the posts, arms straight; Lean in; Weight on the balls of your feet|Push: short, hard steps||20-0-0|0
jump|Stand a foot from the box; Dip and swing your arms back; Look at the top|Jump: up, and land softly with bent knees|Step down: one foot at a time|1-1-2|0
jumpsquat|Feet shoulder width; Dip to a half squat; Arms back|Jump: straight up, toes last|Land: softly, straight into the next one|1-0-1|0
slam|Feet shoulder width, ball overhead; Up on your toes; Arms long|Slam: throw it down with your whole body|Pick up: bend your knees, back flat|1-0-2|2
ropes|Quarter squat, chest up; One end in each hand; Take out most of the slack|Wave: one up, one down|Swap: keep the rhythm going|1-0-1|0
thruster|Weights at your shoulders; Feet shoulder width; Brace|Drive: stand up fast and press as you rise|Lower: weights to shoulders, then squat|1-0-2|2
burpee|Stand tall; Feet hip width; Pick a pace|Down: hands to the floor, step or hop to a plank|Up: feet back in, stand and reach|2-0-2|0
inchworm|Stand tall; Feet hip width; Soft knees|Walk out: hands forwards until you’re in a plank|Walk in: feet or hands back, then stand|3-1-3|0
skater|Stand on one leg; Dip slightly; Other leg behind|Leap: sideways on to the other foot|Leap back: land softly, stick it|1-0-1|0
jack|Feet together, arms by your sides; Light on your toes; Soft knees|Out: feet wide, arms overhead|In: back together|1-0-1|0
highknees|Stand tall; On the balls of your feet; Arms at 90°|Drive: knee to hip height|Swap: quick, quiet feet|1-0-1|0
punch|One foot forwards, knees soft; Fists at your chin; Elbows in|Punch: turn your hip and shoulder into it|Snap back: fist straight to your chin|1-0-1|0
vup|Lie flat, arms overhead; Lower back pressed down; Legs together|Fold: arms and legs meet in the middle|Lower: slowly, back stays flat|1-0-3|2
`;
const ALL: Record<string, Steps> = Object.fromEntries(T.trim().split('\n').map((l) => {
  const [id, set, a, b, secs, br] = l.split('|'), [o, p, k] = secs.split('-').map(Number), ph = (t: string, s: number, half: number): Phase => { const i = t.indexOf(':'); return { name: t.slice(0, i), cue: cap(t.slice(i + 1).trim()), secs: s, breathe: br === '0' ? null : Number(br) === half ? 'in' : 'out' }; };
  return [id, { set: set.split(';').map((x) => cap(x.trim())), out: ph(a, o, 1), back: b ? ph(b, k, 2) : null, pause: p } satisfies Steps];
}));
function cap(s: string) { return s.charAt(0).toUpperCase() + s.slice(1); }
export const STEP_IDS = Object.keys(ALL);
export function steps(e: Exercise): Steps {
  const s = ALL[moveFor(e)] ?? ALL.goblet;
  if (['underpull', 'neutralpull', 'closepulldown', 'widepulldown', 'onearmpulldown', 'cablereversecurl', 'smithlunge', 'smithclose'].includes(e.id))
    return { ...s, set: [...e.cues.slice(0, 2), s.set[2]] };
  return s;
}
/** "3 seconds down, pause 1, 1 second up", in a few characters. */
export const tempoText = (s: Steps): string => (!s.back ? 'Hold it' : `${s.out.secs} s ${s.out.name.toLowerCase()}${s.pause ? `, hold ${s.pause}` : ''}, ${s.back.secs} s ${s.back.name.toLowerCase()}`);
