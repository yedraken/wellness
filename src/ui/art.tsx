import { item } from '../core/plates';
import type { Band, BandLoad } from '../core/types';
import { BarArt, PlateEdge } from './Plate';

export const PLATE: Record<number, { c: string; h: number; w: number; ink?: string }> = {
  25: { c: '#C8322B', h: 96, w: 17 }, 20: { c: '#1F55C4', h: 96, w: 15 }, 15: { c: '#F2B807', h: 86, w: 13 }, 10: { c: '#1E8A4C', h: 74, w: 12 },
  5: { c: '#F4F6F6', h: 56, w: 10 }, 2.5: { c: '#8E1F1A', h: 44, w: 8 }, 1.25: { c: '#AEB7BC', h: 34, w: 7 }, 0.5: { c: '#F4F6F6', h: 28, w: 5 },
};
const plateLook = (kg: number) => PLATE[kg] ?? { c: '#7B868D', h: Math.min(96, 30 + kg * 3), w: 11 };
const WEEK = [PLATE[25], PLATE[20], PLATE[15], PLATE[10], PLATE[5], PLATE[2.5], PLATE[1.25]];

/** The week as a barbell: each session slides a plate on to both ends. Dashed outlines are what's left. Plates and a bar you've found can stand in for the usual ones. */
export function WeekBar({ done, target, look }: { done: number; target: number; look?: { plates?: string[]; bar?: string } }) {
  const mine = (look?.plates ?? []).filter((x) => item(x)), bar = look?.bar ? item(look.bar) : undefined;
  const n = Math.min(7, Math.max(done, target));
  const W = 360, cy = 56;
  const sleeve = 118; // inner end of the sleeve, from the centre: W/2 - sleeve
  let x = 0;
  const plates = WEEK.slice(0, n).map((p, i) => { const w = p.w + 3; const o = { ...p, w, x, on: i < done }; x += w + (n > 6 ? 1.2 : 3.5); return o; });
  const side = (dir: 1 | -1) => {
    const start = W / 2 + dir * (W / 2 - sleeve);
    return plates.map((p, i) => {
      const px = dir === 1 ? start + p.x : start - p.x - p.w;
      return p.on
        ? <g key={i} className="plate-on" style={{ ['--from' as string]: `${dir * 46}px` }}>
            {mine.length ? <PlateEdge id={mine[i % mine.length]} x={px} y={cy - p.h / 2} w={p.w} h={p.h} /> : <rect x={px} y={cy - p.h / 2} width={p.w} height={p.h} rx="3.5" fill={p.c} />}
            <rect x={dir === 1 ? px + p.w - 3 : px + 1} y={cy - p.h / 2 + 5} width="2" height={p.h - 10} rx="1" fill="#fff" opacity=".28" />
          </g>
        : <rect key={i} x={px + 0.75} y={cy - p.h / 2 + 0.75} width={p.w - 1.5} height={p.h - 1.5} rx="3.5" fill="#23282C" stroke="#8A959C" strokeWidth="1.5" strokeDasharray="4 4" />;
    });
  };
  return (
    <svg viewBox={`0 0 ${W} 112`} className="w-full max-w-[34rem] block" role="img" aria-label={`${done} of ${target} sessions done this week`}>
      <defs><pattern id="knurl" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="#A9B3B9" /><path d="M0 0H4M0 0V4" stroke="#6B767D" strokeWidth="1" /></pattern></defs>
      {bar ? <BarArt it={bar} id="weekbar" x={6} y={cy - 5.5} w={W - 12} h={11} /> : <><rect x="6" y={cy - 5.5} width={W - 12} height="11" rx="2" fill="#C3CBD0" />
      <rect x={sleeve + 6} y={cy - 3.5} width={W - 2 * sleeve - 12} height="7" fill="#A9B3B9" />
      <rect x={sleeve + 14} y={cy - 3.5} width="38" height="7" fill="url(#knurl)" /><rect x={W - sleeve - 52} y={cy - 3.5} width="38" height="7" fill="url(#knurl)" /></>}
      <rect x={sleeve} y={cy - 10} width="6" height="20" rx="1.5" fill="#D9DFE2" /><rect x={W - sleeve - 6} y={cy - 10} width="6" height="20" rx="1.5" fill="#D9DFE2" />
      {side(-1)}{side(1)}
    </svg>
  );
}

/** One end of the bar, loaded with the real plates you need. */
export function PlateStack({ plates }: { plates: number[] }) {
  let x = 30;
  return (
    <svg viewBox="0 0 150 100" className="h-16 w-24 shrink-0" role="img" aria-label={plates.length ? `Each side: ${plates.join(', ')} kg` : 'Empty bar'}>
      <rect x="0" y="46.5" width="26" height="7" fill="#A9B3B9" /><rect x="24" y="39" width="5" height="22" rx="1.5" fill="#D9DFE2" /><rect x="29" y="44" width="118" height="12" rx="2" fill="#C3CBD0" />
      {plates.map((kg, i) => { const p = plateLook(kg); const r = <rect key={i} x={x} y={50 - p.h / 2} width={p.w} height={p.h} rx="3" fill={p.c} stroke="#23282C" strokeWidth="1" />; x += p.w + 1.5; return r; })}
    </svg>
  );
}

/** Loop bands, thicker for heavier. */
export function Loops({ load, bands, size = 44 }: { load?: BandLoad; bands: Band[]; size?: number }) {
  const used = (load?.bands ?? []).map((id) => bands.find((b) => b.id === id)).filter((b): b is Band => !!b);
  const order = [...bands].sort((a, b) => a.tier - b.tier);
  return (
    <svg viewBox={`0 0 ${20 + Math.max(1, used.length) * 26} 48`} height={size} className="shrink-0" aria-hidden="true">
      {used.map((b, i) => { const w = 3 + order.indexOf(b) * 1.6; return <g key={b.id}><rect x={8 + i * 26} y="5" width="18" height="38" rx="9" fill="none" stroke="var(--line)" strokeWidth={w + 2} /><rect x={8 + i * 26} y="5" width="18" height="38" rx="9" fill="none" stroke={b.colour} strokeWidth={w} /></g>; })}
      {!used.length && <rect x="8" y="5" width="18" height="38" rx="9" fill="none" stroke="var(--control)" strokeWidth="2" strokeDasharray="4 4" />}
    </svg>
  );
}

/** Breathing guide: a loop band that opens as you breathe in and relaxes as you breathe out. */
export function BreathLoop({ open, label, count }: { open: number; label: string; count?: number }) {
  const rx = 62 + open * 62, ry = 96 + open * 28, w = 19 - open * 7.5;
  return (
    <svg viewBox="0 0 300 280" className="w-full max-w-[21rem] mx-auto block" aria-hidden="true">
      <ellipse cx="150" cy="140" rx="124" ry="124" fill="none" stroke="#465057" strokeWidth="1.5" strokeDasharray="3 7" />
      <ellipse cx="150" cy="140" rx={rx} ry={ry} fill="none" stroke="#1F55C4" strokeWidth={w} />
      <ellipse cx="150" cy="140" rx={rx + w * 0.22} ry={ry + w * 0.22} fill="none" stroke="#8DB2FF" strokeWidth={Math.max(1.4, w * 0.14)} opacity=".75" />
      <text x="150" y={count !== undefined ? 138 : 149} textAnchor="middle" fill="#E9EDEF" style={{ fontSize: 24, fontWeight: 750, fontStretch: '112%' }}>{label}</text>
      {count !== undefined && <text x="150" y="172" textAnchor="middle" fill="#B4BEC4" style={{ fontSize: 24, fontWeight: 600 }}>{count}</text>}
    </svg>
  );
}

/** Time left, as a bumper plate being used up. Seeing time as a shape is easier than reading a clock. */
export function PlateTimer({ left, colour, big, small, label }: { left: number; colour: string; big: string; small?: string; label: string }) {
  const a = Math.min(0.99999, Math.max(0, left)) * Math.PI * 2, x = 150 - 128 * Math.sin(a), y = 150 - 128 * Math.cos(a);
  return (
    <svg viewBox="0 0 300 300" className="w-full max-w-[20rem] mx-auto block" role="img" aria-label={label}>
      <circle cx="150" cy="150" r="139" fill="#1A1E21" stroke="#465057" strokeWidth="2" />
      {left > 0.0005 && <path d={`M150 150 L150 22 A128 128 0 ${a > Math.PI ? 1 : 0} 0 ${x} ${y} Z`} fill={colour} />}
      <circle cx="150" cy="150" r="112" fill="none" stroke="#23282C" strokeOpacity=".28" strokeWidth="5" />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1="150" y1="13" x2="150" y2={i % 3 ? 18 : 22} stroke="#8A959C" strokeWidth="2.5" transform={`rotate(${i * 30} 150 150)`} />)}
      <circle cx="150" cy="150" r="71" fill="#23282C" stroke="#8A959C" strokeWidth="3" />
      <text x="150" y={small ? 155 : 162} textAnchor="middle" fill="#E9EDEF" style={{ fontSize: 34, fontWeight: 800, fontStretch: '112%' }}>{big}</text>
      {small && <text x="150" y="180" textAnchor="middle" fill="#B4BEC4" style={{ fontSize: 15 }}>{small}</text>}
    </svg>
  );
}
