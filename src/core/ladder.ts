import type { Exercise, Pattern } from './types';

/**
 * What to do instead when there's no gym, best first, chosen by hand. A gym plan's exercise names a movement, and
 * these are the ways to train that movement properly with bands, or with your body and what's in the house.
 * "a/b/c" is one rung with three strengths: starting out, getting there, strong.
 *
 * Light loads build muscle about as well as heavy ones as long as sets finish close to your limit (Schoenfeld 2017,
 * Lopez 2021), so the trick with little kit is making sets hard enough: loads you can add to, and the ways in HOW.
 */
type Ladder = Partial<Record<Pattern, string>>;
export const BODY: Ladder = {
  hpush: 'kneepushup/packpushup/packpushup incpushup/pushup/archerpushup widepushup feetuppushup closepushup',
  ipush: 'incpushup/feetuppushup/feetuppushup packpress pikepushup pushup',
  vpush: 'packpress pikepushup/pikepushup/elevpike handstandhold',
  fly: 'widepushup/widepushup/archerpushup packpullover',
  hpull: 'doorrow/tablerow/tablerow packrow packbentrow towelrow doorrow',
  vpull: 'negpullup/pullup/pullup packpullover packrow tablerow packbentrow towelrow supermanpull',
  lateral: 'bottlelat packupright pikepushup', reardelt: 'bottlerear snowangel', shrug: 'packshrug packupright handstandhold snowangel',
  curl: 'packcurl packhammer towelcurl', triceps: 'packext closepushup chairdip', grip: 'packhammer packcarry towelrow',
  squat: 'packsquat bwsplit/shrimpsquat/pistol bwsquat', lunge: 'packlunge/chairbss/chairbss bwstepup bwrevlunge/bwrevlunge/shrimpsquat bwsplit', legext: 'wallsit/sissy/sissy bwsplit wallsit',
  hinge: 'packrdl packsldl bwrdl', legcurl: 'slidercurl/slidercurl/nordic slidercurl packsldl', glute: 'glutebridge/packthrust/packthrust hipthrust1 bridge donkey',
  calf: 'bwcalf/packcalf/packcalf bwcalf', abs: 'deadbug/lyingraise/vup hollow plank deadbug', side: 'sideplank packtwist bicycle', carry: 'packcarry sideplank',
  adduct: 'cossack/cossack/copenhagen cossack', abduct: 'curtsy clam', backext: 'packgm supermanpull birddog', power: 'jumpsquat skater',
};
export const BAND: Ladder = {
  hpush: 'bandpushup bandpress bandfloorpress', ipush: 'bandincpress', vpush: 'bandohp', fly: 'bandfly squeezefly',
  hpull: 'bandrow bandbentrow bandlatrow', vpull: 'bandpulldown bandlatrow packpullover bandbentrow bandpullover bandrow', lateral: 'bandlateral', reardelt: 'bandfacepull bandpullapart', shrug: 'bandshrug',
  curl: 'bandcurl', triceps: 'bandpushdown bandtriceps', grip: 'bandwrist', squat: 'bandsquat', lunge: 'bandlunge', legext: 'bandlegext tke', hinge: 'bandrdl', legcurl: 'bandlegcurl', glute: 'bandbridge',
  calf: 'bwcalf/packcalf/packcalf bandcalf bwcalf', abs: 'bandpallof banddeadbug', side: 'bandsidebend sideplank', adduct: 'bandcossack', abduct: 'bandwalk', backext: 'bandgm', carry: 'packcarry bandsidebend',
};
/** With kit and bands both to hand: the weight and band versions first, then bands where they're as good as anything. */
export const MIX: Ladder = {
  hpush: 'benchb dbbenchb bandpushup', ipush: 'incdbb bandincpress', vpush: 'dbohpb bandohp', fly: 'bandfly squeezefly', hpull: 'rowb dbrowb bandrow', vpull: 'bandpulldown bandpullover', lateral: 'dblateralb bandlateral',
  reardelt: 'bandfacepull bandpullapart', curl: 'dbcurlb bandcurl', triceps: 'dbtricepsb bandpushdown bandtriceps', squat: 'squatb gobletb', lunge: 'dblungeb bandlunge', legext: 'bandlegext tke', hinge: 'rdlb dbrdlb bandrdl', legcurl: 'bandlegcurl',
  glute: 'hipthrustb dbbridgeb bandbridge', abs: 'bandpallof banddeadbug', side: 'bandsidebend', shrug: 'bandshrug', adduct: 'bandcossack', abduct: 'bandwalk', backext: 'bandgm',
};
export function rungs(l: Ladder, p: Pattern, level: 1 | 2 | 3 = 2): string[] {
  return (l[p] ?? '').split(' ').filter(Boolean).map((x) => { const o = x.split('/'); return o[Math.min(o.length, level) - 1]; });
}

/** Ways to make light kit hard. Said in the workout, and kept with the set so you can see how it was done. */
export const HOW: Record<string, string> = {
  drop: 'Last set: when you can’t do another, switch straight to an easier version and carry on.',
  band: 'Last set: when you can’t do another, switch straight to a lighter band and carry on.',
  half: 'One and a half reps: down, halfway up, back down, then all the way up. That’s one.',
  pause: 'Hold the hardest point for two seconds, every rep.',
  slow: 'Take three seconds to lower, every rep.',
  again: 'Last set: rest 15 seconds, go again, then once more.',
};
const EASIER: Record<string, string> = { pushup: 'kneepushup', packpushup: 'pushup', feetuppushup: 'pushup', archerpushup: 'pushup', widepushup: 'kneepushup', closepushup: 'kneepushup', pikepushup: 'pushup', elevpike: 'pikepushup', kneepushup: 'incpushup', incpushup: 'wallpushup', pullup: 'negpullup', tablerow: 'doorrow' };
export const easier = (id: string): string | undefined => EASIER[id];
export function howFor(e: Exercise): string | undefined {
  if (e.kind === 'time') return undefined;
  if (EASIER[e.id]) return 'drop';
  switch (e.pattern) {
    case 'hpush': case 'ipush': case 'vpush': case 'fly': return e.kind === 'band' ? 'band' : 'slow';
    case 'squat': case 'lunge': return 'half';
    case 'hpull': case 'vpull': case 'glute': case 'calf': case 'hinge': case 'shrug': case 'reardelt': return 'pause';
    case 'curl': case 'triceps': case 'lateral': return 'again';
    case 'legcurl': case 'legext': case 'backext': return 'slow';
    default: return undefined;
  }
}
/** The words for a set's "how", naming the easier version where there is one. */
export const howText = (how: string | undefined, name?: string): string | undefined => (!how ? undefined : how === 'drop' && name ? `Last set: when you can’t do another, switch straight to ${name} and carry on.` : HOW[how]);
