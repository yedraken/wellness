import type { Area } from '../core/stretch';
import { muscleName, type Muscle } from '../core/types';

// One half of each figure; the other half is the same shapes flipped.
export const FRONT: [Muscle, string][] = [
  ['traps', 'M63 33 L78 41 Q70 43.5 62 43 Z'], ['shoulders', 'M80 42 Q92 42 94.5 54 Q94 62 90 65 Q83 58 80.5 50 Z'], ['chest', 'M61 45.5 L77 44.5 Q81 52 84 60 Q79 69 68 69 Q62 68 61 65 Z'],
  ['biceps', 'M85 64 Q90 67 94.5 64.5 Q98 75 96 86 Q91 90 87.5 85 Q84 75 85 64 Z'], ['forearms', 'M88.5 88.5 Q93 91 97 88 Q103 101 102 118 L95 119 Q88 104 88.5 88.5 Z'],
  ['abs', 'M61 71 L70 71.5 Q72 86 69.5 101 Q66 110 61 113 Z'], ['obliques', 'M72 71.5 L82 66 Q80 84 80.5 100 Q75 106 70.5 106 Q74.5 88 72 71.5 Z'],
  ['quads', 'M67 116 Q76 108 83 109 Q89 130 83.5 156 Q80 166 72 165 Q66 146 67 116 Z'], ['adductors', 'M61.5 116 L65.5 118 Q66 138 68.5 154 Q63 142 61.5 116 Z'], ['calves', 'M71 172 Q77 170 83 172 Q86 188 80.5 208 L74 208 Q69.5 190 71 172 Z'],
];
export const BACK: [Muscle, string][] = [
  ['traps', 'M61 32 L78 41.5 Q70 47 67 54 L61 74 Z'], ['reardelts', 'M80 42 Q92 42 94.5 54 Q94 62 90 65 Q84 57 80 51 Z'], ['upperback', 'M69 53 Q74 47 79 52.5 L83.5 61 L78 68 L64 74 Z'],
  ['lats', 'M64 76 L79 70 L84.5 63 Q85 82 74.5 95 L63 90 Z'], ['triceps', 'M85 64 Q90 68 94.5 64.5 Q98 75 96 86 Q91 90 87.5 85 Q84 75 85 64 Z'], ['forearms', 'M88.5 88.5 Q93 91 97 88 Q103 101 102 118 L95 119 Q88 104 88.5 88.5 Z'],
  ['lowerback', 'M61 91 L74 97 Q73.5 104 76 108 L61 111 Z'], ['glutes', 'M61 113 Q78 107 84 113 Q88 127 79 134 Q67 137 61 131 Z'], ['hamstrings', 'M64 136 Q76 138 85 131 Q87 148 82 165 Q75 169 69 165 Q63 150 64 136 Z'], ['calves', 'M70 171 Q77 168 83.5 171 Q87 184 80.5 206 L74 206 Q68 186 70 171 Z'],
];
const SHELL = 'M60 7 Q70.5 7 70.5 19 Q70 27 66.5 29 L67 32.5 L80 39.5 Q95 40 97 55 Q101 72 99 86 Q106 100 104.5 120 Q106 130 100.5 131 Q95 131 94 121 Q86 104 86.5 88 L85 78 Q82.5 92 83.5 106 Q93 130 86 160 L86 172 Q89.5 188 83 209 L87 217 L72 217 L72 209 Q66 190 68.5 171 Q66 160 61 134 L60 134 Z';


const from = (l: [Muscle, string][], m: Partial<Record<Muscle, Area>>) => l.flatMap(([k, d]): [Area, string][] => (m[k] ? [[m[k], d]] : []));
const NECK: [Area, string] = ['neck', 'M60 25 L66.5 27 L67 31.5 L71 35 Q66 34 60 34.5 Z'], OUTER: [Area, string] = ['outer', 'M83.5 107 Q92.5 126 87.5 150 L84.8 152 Q89 130 83.5 107 Z'], FEET: [Area, string] = ['feet', 'M72.5 209.5 L82.5 209.5 L86.5 216.5 L72.5 216.5 Z'];
/** The same body, split into the places people feel tight. */
export const AREA_FRONT: [Area, string][] = [...from(FRONT, { traps: 'traps', shoulders: 'shoulders', chest: 'chest', biceps: 'biceps', abs: 'stomach', obliques: 'sides', quads: 'quads', adductors: 'inner', calves: 'shins', forearms: 'wrists' }), NECK, OUTER, FEET, ['hipflexors', 'M65.5 109 Q74 107.5 80.5 101 L84 109 Q75.5 106.5 67 114.5 L62 114 Z']];
export const AREA_BACK: [Area, string][] = [...from(BACK, { traps: 'traps', reardelts: 'shoulders', triceps: 'triceps', upperback: 'upperback', lats: 'sides', lowerback: 'lowerback', glutes: 'glutes', hamstrings: 'hamstrings', calves: 'calves', forearms: 'wrists' }), NECK, OUTER, FEET];

/** The front and back of a body, each part coloured however you like. With `onPick` the parts are buttons. */
export function BodySide<T extends string>({ side, parts, fill, name, label, hatch, pick, onPick, className = 'max-h-[26rem]', caption = true }: { side: 'front' | 'back'; parts: [T, string][]; fill: (p: T) => string | null; name: (p: T) => string; label: string; hatch?: (p: T) => boolean; pick?: (p: T) => boolean; onPick?: (p: T) => void; className?: string; caption?: boolean }) {
  const half = (flip: boolean) => (
    <g transform={flip ? 'matrix(-1 0 0 1 120 0)' : undefined}>
      <path d={SHELL} fill="#4a555c" />
      {parts.map(([m, d]) => { const c = fill(m), on = !!pick?.(m); return (
        <g key={m} {...(onPick ? { role: flip ? undefined : 'button', tabIndex: flip ? undefined : 0, 'aria-label': flip ? undefined : name(m), 'aria-pressed': flip ? undefined : on, 'aria-hidden': flip || undefined, className: 'cursor-pointer outline-none [&:focus-visible>path:first-child]:stroke-white [&:focus-visible>path:first-child]:[stroke-width:2.4]', onClick: () => onPick(m), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(m); } } } : {})}>
          <path d={d} fill={c ?? '#5b676e'} stroke={on ? '#fff' : '#1a1e21'} strokeWidth={on ? 2 : 1.2} />{hatch?.(m) && <path d={d} fill="url(#rest-lines)" pointerEvents="none" />}
        </g>); })}
    </g>);
  return <figure className="flex-1 min-w-0"><svg viewBox="14 2 92 218" className={`w-full block ${className}`} {...(onPick ? { role: 'group', 'aria-label': label } : { 'aria-hidden': true })}>{hatch && <defs><pattern id="rest-lines" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V5" stroke="#1a1e21" strokeWidth="1.6" strokeOpacity=".5" /></pattern></defs>}{half(true)}{half(false)}</svg>{caption && <figcaption className="text-center text-soft">{side === 'front' ? 'Front' : 'Back'}</figcaption>}</figure>;
}

/** What an exercise works, front and back: bright for the main muscles, dim for the helpers. */
export function Worked({ main, help }: { main: Muscle[]; help: Muscle[] }) {
  const fill = (m: Muscle) => (main.includes(m) ? '#f2b807' : help.includes(m) ? '#8f7a2f' : null);
  const say = `Main: ${main.map(muscleName).join(', ')}.${help.length ? ` Helping: ${help.map(muscleName).join(', ')}.` : ''}`;
  return (
    <div className="floor rounded-md p-3 flex gap-1 w-44 shrink-0" role="img" aria-label={say}>
      <BodySide side="front" parts={FRONT} fill={fill} name={muscleName} label="Front" caption={false} className="" /><BodySide side="back" parts={BACK} fill={fill} name={muscleName} label="Back" caption={false} className="" />
    </div>
  );
}
