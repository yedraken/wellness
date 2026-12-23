import type { Band, Gym } from './types';

export const EQUIPMENT: { group: string; items: { id: string; name: string }[] }[] = [
  { group: 'Free weights', items: [
    { id: 'barbell', name: 'Barbell and plates' }, { id: 'dumbbells', name: 'Dumbbells' }, { id: 'kettlebells', name: 'Kettlebells' },
    { id: 'ezbar', name: 'EZ curl bar' }, { id: 'trapbar', name: 'Trap bar' }, { id: 'landmine', name: 'Landmine' },
  ] },
  { group: 'Racks and benches', items: [
    { id: 'rack', name: 'Squat or power rack' }, { id: 'smith', name: 'Smith machine' }, { id: 'bench', name: 'Flat bench' },
    { id: 'incline', name: 'Adjustable bench' }, { id: 'pullupbar', name: 'Pull-up bar' }, { id: 'dipbars', name: 'Dip bars' },
    { id: 'backext', name: 'Back extension bench' },
  ] },
  { group: 'Cables', items: [
    { id: 'cable', name: 'Cable station' }, { id: 'latpulldown', name: 'Lat pulldown' }, { id: 'cablerow', name: 'Seated cable row' },
  ] },
  { group: 'Upper-body machines', items: [
    { id: 'chestpress', name: 'Chest press' }, { id: 'shoulderpress', name: 'Shoulder press' }, { id: 'rowmachine', name: 'Row machine' },
    { id: 'pecdeck', name: 'Pec deck / reverse fly' }, { id: 'lateralmachine', name: 'Lateral raise machine' }, { id: 'assistpull', name: 'Assisted pull-up / dip' },
    { id: 'preacher', name: 'Preacher curl' },
  ] },
  { group: 'Lower-body machines', items: [
    { id: 'legpress', name: 'Leg press' }, { id: 'hacksquat', name: 'Hack squat' }, { id: 'legext', name: 'Leg extension' },
    { id: 'legcurl', name: 'Leg curl' }, { id: 'hipthrust', name: 'Hip thrust machine' }, { id: 'calfmachine', name: 'Calf raise machine' },
    { id: 'abmachine', name: 'Ab crunch machine' },
  ] },
];
export const ALL_EQUIPMENT = EQUIPMENT.flatMap((g) => g.items);

export const GYM_PRESETS: { id: string; name: string; hint: string; equipment: string[] }[] = [
  { id: 'full', name: 'Big commercial gym', hint: 'Nearly everything', equipment: ALL_EQUIPMENT.map((e) => e.id).filter((e) => !['landmine', 'trapbar', 'hipthrust', 'lateralmachine'].includes(e)) },
  { id: 'small', name: 'Small or hotel gym', hint: 'Dumbbells and a few machines', equipment: ['dumbbells', 'incline', 'bench', 'cable', 'latpulldown', 'legpress', 'legext', 'legcurl', 'chestpress'] },
  { id: 'freeweights', name: 'Free weights only', hint: 'Rack, bar, bench, dumbbells', equipment: ['barbell', 'rack', 'bench', 'incline', 'dumbbells', 'pullupbar'] },
];

export const DEFAULT_GYM: Gym = {
  equipment: GYM_PRESETS[0].equipment, dbMin: 2, dbMax: 40, dbStep: 2, barKg: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25], machineStep: 5,
};

/** Band colours aren't standard across brands, so these are only a starting point. */
export const DEFAULT_BANDS: Band[] = [
  { id: 'b1', name: 'Red', colour: '#C8322B', tier: 1 },
  { id: 'b2', name: 'Black', colour: '#33383D', tier: 2 },
  { id: 'b3', name: 'Purple', colour: '#6B4BA3', tier: 3 },
  { id: 'b4', name: 'Green', colour: '#1E8A4C', tier: 4 },
];
