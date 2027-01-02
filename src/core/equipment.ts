import type { Band, Gym } from './types';

/** Everything a well-stocked gym might have. A gym starts with all of it; people take off what theirs lacks. */
export const EQUIPMENT: { group: string; items: { id: string; name: string }[] }[] = [
  { group: 'Free weights', items: [
    { id: 'barbell', name: 'Barbell and plates' }, { id: 'dumbbells', name: 'Dumbbells' }, { id: 'kettlebells', name: 'Kettlebells' }, { id: 'ezbar', name: 'EZ curl bar' }, { id: 'trapbar', name: 'Trap bar' },
    { id: 'landmine', name: 'Landmine' }, { id: 'ssb', name: 'Safety squat bar' }, { id: 'swissbar', name: 'Neutral-grip bar' }, { id: 'medball', name: 'Medicine or slam ball' }, { id: 'sandbag', name: 'Sandbag' }, { id: 'dipbelt', name: 'Dip belt or weight vest' },
  ] },
  { group: 'Racks, benches and bars', items: [
    { id: 'rack', name: 'Squat or power rack' }, { id: 'smith', name: 'Smith machine' }, { id: 'bench', name: 'Flat bench' }, { id: 'incline', name: 'Adjustable bench' }, { id: 'decline', name: 'Decline bench' }, { id: 'preacherbench', name: 'Preacher bench' },
    { id: 'pullupbar', name: 'Pull-up bar' }, { id: 'dipbars', name: 'Dip bars' }, { id: 'captain', name: 'Knee raise chair' }, { id: 'backext', name: 'Back extension bench' }, { id: 'ghd', name: 'Glute-ham bench' }, { id: 'box', name: 'Box or step' }, { id: 'rings', name: 'Rings or TRX' },
  ] },
  { group: 'Cables', items: [
    { id: 'cable', name: 'Cable station (single pulley)' }, { id: 'crossover', name: 'Two-sided cable crossover' }, { id: 'latpulldown', name: 'Lat pulldown' }, { id: 'cablerow', name: 'Seated cable row' },
  ] },
  { group: 'Chest, shoulder and arm machines', items: [
    { id: 'converging', name: 'Independent-arm converging chest press' }, { id: 'chestpress', name: 'Chest press' }, { id: 'inclinepress', name: 'Incline chest press' }, { id: 'declinepress', name: 'Decline chest press' }, { id: 'pecdeck', name: 'Pec fly / rear delt (pec deck)' }, { id: 'shoulderpress', name: 'Shoulder press' }, { id: 'lateralmachine', name: 'Lateral raise machine' },
    { id: 'preacher', name: 'Biceps curl machine' }, { id: 'tricepsmachine', name: 'Triceps extension machine' }, { id: 'dipmachine', name: 'Seated dip machine' },
  ] },
  { group: 'Back machines', items: [
    { id: 'rowmachine', name: 'Seated row machine' }, { id: 'tbar', name: 'T-bar row' }, { id: 'lowrow', name: 'Independent-arm low row' }, { id: 'highrow', name: 'High row' }, { id: 'pulldownmachine', name: 'Plate-loaded pulldown' }, { id: 'pullover', name: 'Pullover machine' }, { id: 'assistpull', name: 'Assisted pull-up / dip' }, { id: 'shrugmachine', name: 'Shrug machine' }, { id: 'backmachine', name: 'Back extension machine' },
  ] },
  { group: 'Leg and glute machines', items: [
    { id: 'horizontalpress', name: 'Horizontal leg press' }, { id: 'kneelingcurl', name: 'Kneeling leg curl' }, { id: 'standingcurl', name: 'Standing leg curl' }, { id: 'legpress', name: 'Leg press' }, { id: 'hacksquat', name: 'Hack squat' }, { id: 'pendulum', name: 'Pendulum squat' }, { id: 'beltsquat', name: 'Belt squat' }, { id: 'legext', name: 'Leg extension' }, { id: 'legcurl', name: 'Seated leg curl' }, { id: 'lyingcurl', name: 'Lying leg curl' },
    { id: 'hipthrust', name: 'Hip thrust machine' }, { id: 'glutekick', name: 'Glute kickback machine' }, { id: 'abductor', name: 'Hip abductor (legs out)' }, { id: 'adductor', name: 'Hip adductor (legs in)' }, { id: 'calfmachine', name: 'Standing calf raise' }, { id: 'seatedcalf', name: 'Seated calf raise' }, { id: 'reversehyper', name: 'Reverse hyper' },
  ] },
  { group: 'Abs', items: [{ id: 'abmachine', name: 'Ab crunch machine' }, { id: 'rotary', name: 'Rotary torso' }, { id: 'abwheel', name: 'Ab wheel' }, { id: 'gymball', name: 'Gym ball' }] },
  { group: 'Cardio and conditioning', items: [
    { id: 'treadmill', name: 'Treadmill' }, { id: 'bike', name: 'Exercise or spin bike' }, { id: 'airbike', name: 'Air bike' }, { id: 'rower', name: 'Rowing machine' }, { id: 'skierg', name: 'Ski machine' }, { id: 'elliptical', name: 'Cross-trainer' }, { id: 'stairs', name: 'Stair climber' },
    { id: 'sled', name: 'Sled' }, { id: 'ropes', name: 'Battle ropes' }, { id: 'jumprope', name: 'Skipping rope' }, { id: 'pool', name: 'Pool' },
  ] },
];
export const ALL_EQUIPMENT = EQUIPMENT.flatMap((g) => g.items);
/** Things most homes have. They make rows, curls and loaded legs possible with no gym kit at all. */
export const HOUSE: { id: string; name: string; about: string }[] = [
  { id: 'pack', name: 'Rucksack to load', about: 'Books, or bottles of water: a litre is a kilo' },
  { id: 'table', name: 'Sturdy table', about: 'To pull yourself up from underneath' },
  { id: 'chair', name: 'Solid chair or sofa', about: 'For split squats and hip thrusts' },
  { id: 'bottles', name: 'Two full bottles', about: 'For raises' },
  { id: 'pullupbar', name: 'Pull-up bar', about: 'A doorway one is fine' },
];
export const HOUSE_USUAL = ['pack', 'table', 'chair', 'bottles'];
export const kitName = (id: string, gym?: Gym): string => ALL_EQUIPMENT.find((e) => e.id === id)?.name ?? gym?.extra.find((e) => e.id === id)?.name ?? HOUSE.find((e) => e.id === id)?.name ?? (id === 'loop' ? 'Loop band' : id === 'anchor' ? 'Door anchor' : 'Something else');

const allBut = (keep: string[]) => ALL_EQUIPMENT.map((e) => e.id).filter((e) => !keep.includes(e));
export const GYM_PRESETS: { id: string; name: string; missing: string[] }[] = [
  { id: 'full', name: 'Everything', missing: [] },
  { id: 'small', name: 'Small or hotel gym', missing: allBut(['dumbbells', 'incline', 'bench', 'cable', 'latpulldown', 'legpress', 'legext', 'legcurl', 'chestpress', 'treadmill', 'bike', 'elliptical', 'gymball']) },
  { id: 'freeweights', name: 'Free weights only', missing: allBut(['barbell', 'rack', 'bench', 'incline', 'dumbbells', 'pullupbar', 'box']) },
  { id: 'homedb', name: 'Dumbbells at home', missing: allBut(['dumbbells', 'bench']) },
  { id: 'garage', name: 'Garage gym', missing: allBut(['barbell', 'rack', 'bench', 'incline', 'dumbbells', 'pullupbar', 'jumprope']) },
  { id: 'none', name: 'Start from nothing', missing: allBut([]) },
];
const newMachines = ['converging', 'lowrow', 'horizontalpress', 'kneelingcurl', 'standingcurl'];
export const DEFAULT_GYM: Gym = { kitVersion: 2, missing: [], extra: [], dbMin: 2, dbMax: 50, dbStep: 2, barKg: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25], machineStep: 5 };

/** Version 1.1 stored what a gym had. Its starting list left four things out by default, so an untouched one means "everything". */
const OLD = 'barbell dumbbells kettlebells ezbar trapbar landmine rack smith bench incline pullupbar dipbars backext cable latpulldown cablerow chestpress shoulderpress rowmachine pecdeck lateralmachine assistpull preacher legpress hacksquat legext legcurl hipthrust calfmachine abmachine'.split(' ');
const OLD_OFF = ['landmine', 'trapbar', 'hipthrust', 'lateralmachine'];
export function readGym(raw: (Partial<Gym> & { equipment?: string[] }) | undefined): Gym {
  if (!raw) return DEFAULT_GYM;
  const { equipment, ...g } = raw;
  let missing = g.missing;
  if (!missing) { const gone = equipment ? OLD.filter((e) => !equipment.includes(e)) : []; missing = gone.length === OLD_OFF.length && gone.every((e) => OLD_OFF.includes(e)) ? [] : gone; }
  if ((g.kitVersion ?? 1) < 2 && missing.length) missing = [...new Set([...missing, ...newMachines])];
  return { ...DEFAULT_GYM, ...g, kitVersion: Math.max(2, g.kitVersion ?? 1), missing, extra: g.extra ?? [] };
}

/** Band colours aren't standard across brands, so these are only a starting point. */
export const DEFAULT_BANDS: Band[] = [
  { id: 'b1', name: 'Red', colour: '#C8322B', tier: 1 },
  { id: 'b2', name: 'Black', colour: '#33383D', tier: 2 },
  { id: 'b3', name: 'Purple', colour: '#6B4BA3', tier: 3 },
  { id: 'b4', name: 'Green', colour: '#1E8A4C', tier: 4 },
];
