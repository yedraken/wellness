import { EQUIPMENT, kitName } from './equipment';
import { muscleName, type Exercise, type Gym } from './types';

const stationNames: Record<string, string> = {
  pecdeck: 'pec deck pec fly pectoral fly chest fly rear delt reverse fly butterfly reverse butterfly machine',
  latpulldown: 'lat pull down cable pulldown', cablerow: 'low pulley seated row',
  legcurl: 'seated hamstring curl', lyingcurl: 'prone hamstring curl', legext: 'quad extension',
  legpress: 'sled press', hipthrust: 'glute drive booty builder', assistpull: 'assisted chin up gravitron',
  backext: 'roman chair hyperextension', abductor: 'outer thigh', adductor: 'inner thigh',
  crossover: 'dual adjustable pulley functional trainer', cable: 'pulley functional trainer',
  preacher: 'preacher curl', rowmachine: 'chest supported row', captain: 'captains chair',
  hacksquat: 'hack press', smith: 'guided bar multipower', rings: 'suspension trainer',
};
const names: Record<string, string> = {
  pecdeck: 'pec fly pec deck chest fly pectoral fly butterfly machine',
  revpec: 'rear delt fly rear deltoid machine reverse fly reverse butterfly reverse pec deck',
  dbreverse: 'bent over rear delt fly', cablerear: 'cable rear delt fly',
  rdl: 'rdl', dbrdl: 'dumbbell rdl', ohp: 'ohp military press',
  bss: 'rear foot elevated split squat', skull: 'lying triceps extension skull crusher',
  cablerow: 'low pulley row', bridge: 'hip bridge', pushdown: 'tricep pushdown',
  pulldown: 'lat pull down', bandpullapart: 'band pull apart',
};
export const normalise = (s: string) => s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\b(flies|flyes)\b/g, 'fly')
  .replace(/\bdeltoids?\b/g, 'delt').replace(/\bpec ?deck\b/g, 'pec deck');
export function matches(query: string, label: string) {
  const text = normalise(label), joined = text.replaceAll(' ', '');
  return normalise(query).split(' ').every((w) => text.includes(w) || (w.length > 3 && joined.includes(w)));
}
export const matchesKit = (query: string, item: { id: string; name: string }) =>
  matches(query, item.name + ' ' + (stationNames[item.id] ?? ''));

export const kitFilters = [
  ['machine', 'Machines'], ['cable', 'Cables'], ['smith', 'Smith machine'], ['barbell', 'Barbells'],
  ['dumbbells', 'Dumbbells'], ['kettlebells', 'Kettlebells'], ['loop', 'Bands'], ['bare', 'No kit'],
];
const machines = new Set(EQUIPMENT.filter((g) => g.group.includes('machines')).flatMap((g) => g.items.map((i) => i.id)).concat('abmachine', 'rotary'));
export function usesKit(e: Exercise, filter: string): boolean {
  const needs = e.needs.flat();
  if (!filter) return true;
  if (filter === 'bare') return e.needs.some((n) => !n.length);
  if (filter === 'cable') return needs.some((x) => ['crossover', 'cable', 'cablerow', 'latpulldown'].includes(x));
  if (filter === 'machine') return needs.some((x) => machines.has(x));
  return needs.includes(filter);
}
/** A station label can match both exercises. Rank the specifically requested action first. */
export function searchRank(e: Exercise, q: string, gym: Gym): number {
  if (!q.trim()) return 0;
  if (normalise(q) === normalise(e.name)) return 5;
  const direct = e.name + ' ' + (names[e.id] ?? '') + ' ' + (e.also ?? '');
  if (normalise(direct).includes(normalise(q))) return 4;
  if (matches(q, direct)) return 3;
  const label = [direct, ...e.primary.map(muscleName), ...kitFilters.filter(([key]) => usesKit(e, key)).map(([, label]) => label), e.kind === 'time' ? 'timed' : e.kind === 'bodyweight' ? 'bodyweight' : ''].join(' ');
  if (matches(q, label)) return 2;
  return e.needs.flat().some((id) => matches(q, [label, kitName(id, gym), stationNames[id] ?? ''].join(' '))) ? 1 : -1;
}
