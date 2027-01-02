import { flyArm, project, type FlyView, type Point } from '../core/fly';

const skin = '#e8c9ae', ink = '#1a1e21', kit = '#63727e', steel = '#a9b3b9', hot = '#f2b807', cloth = '#8fa0ad';
const sides = [-1, 1];

/** The player owns the clock. Changing camera never resets a rep or adds a second timer. */
export function Fly({ t, rear, view, label }: { t: number; rear: boolean; view: FlyView; label: string }) {
  const top = view === 'Above', side = view === 'Side', pad = rear ? 12 : -12;
  const xy = (p: Point) => project(view, p);
  const rod = (a: Point, b: Point, w: number, color: string) => {
    const [x1, y1] = xy(a), [x2, y2] = xy(b);
    return <line {...{ x1, y1, x2, y2 }} stroke={color} strokeWidth={w} strokeLinecap="round" />;
  };
  const dot = (p: Point, r: number, color: string) => {
    const [cx, cy] = xy(p);
    return <circle {...{ cx, cy, r }} fill={color} />;
  };
  const padShape = top ? <rect x="82" y={95 - pad - 3} width="36" height="6" rx="3" fill={kit} />
    : side ? <rect x={91 + pad - 3} y="58" width="6" height="56" rx="3" fill={kit} />
      : <rect x="86" y="59" width="28" height="55" rx="4" fill={kit}/>;
  const elbows = Array.from({ length: 19 }, (_, i) => xy(flyArm(i / 18, rear, 1).el));
  const [cx, cy] = xy(flyArm(t, rear, 1).el);
  const column = rear ? 54 : -32;
  return <svg viewBox={top ? '22 19 156 126.36' : '0 0 200 162'} className="block w-full rounded-md bg-[#1a1e21]" role="img" aria-label={label + ' ' + view + ' view.'}>
    {!top && <g>
      <path d="M16 151H184" stroke="#465057" strokeWidth="3" strokeLinecap="round"/>
      {side && <rect x={91 + column - 6} y="17" width="12" height="132" rx="4" fill="#3b474f"/>}
      {rod([0, 150, column], [0, 15, column], 5, kit)}
      {rod([0, 15, column], [0, 15, 0], 5, kit)}
      {rod([-17, 15, 0], [17, 15, 0], 6, kit)}
      {rod([0, 119, 0], [0, 149, 0], 6, kit)}
      {rod([-16, 118, -6], [16, 118, 12], 8, kit)}
    </g>}
    {!rear && padShape}
    {sides.map((s) => {
      const { hand } = flyArm(t, rear, s), pivot: Point = [15 * s, 15, 0], end: Point = [hand[0], 15, hand[2]];
      return <g key={s} opacity={top ? 0.32 : 1}>
        {rod(pivot, end, 4, kit)}{dot(pivot, 3.6, steel)}{dot(pivot, 1.6, ink)}
        {rod(end, hand, 3.4, kit)}
        {rod([hand[0], hand[1] - 9, hand[2]], [hand[0], hand[1] + 9, hand[2]], 3.6, steel)}
      </g>;
    })}
    {sides.map((s) => <g key={s}>
      {rod([s * 7, 108, 0], [s * 13, 111, 30], 13, cloth)}
      {!top && rod([s * 13, 111, 30], [s * 13, 144, 32], 8, skin)}
      {!top && rod([s * 13, 145, 31], [s * 17, 145, 41], 6, '#eef2f4')}
    </g>)}
    {top ? <ellipse cx="100" cy="95" rx="19" ry="11" fill={skin}/> : <>
      {rod([0, 108, 0], [0, 74, 0], side ? 17 : 24, skin)}
      {side ? <rect x="82" y="99" width="18" height="17" rx="5" fill={cloth}/> :
        <rect x="87" y="99" width="26" height="15" rx="3" fill={cloth}/>}
      {rod([0, 69, 0], [0, 56, 0], 9, skin)}
    </>}
    {rod([-14, 68, 0], [14, 68, 0], 12, skin)}
    {!rear && sides.map((s) => <g key={s}>{rod([s * 5, 72, 7], [s * 11, 71, 6], 8, hot)}</g>)}
    {rear && padShape}
    {sides.filter((s) => !side || s === 1).map((s) => {
      const { sh, el, hand } = flyArm(t, rear, s);
      return <g key={s}>
        {rod(sh, el, 11, ink)}{rod(el, hand, 9, ink)}
        {rod(sh, el, 9, skin)}{rod(el, hand, 7, skin)}
        {dot(sh, 5, rear ? hot : skin)}{dot(hand, 4.2, skin)}
      </g>;
    })}
    {dot([0, 49, 1], 10.5, skin)}
    {top ? dot([0, 49, 0], 10, '#493932') : rod([-5, 42, 0], [5, 42, -3], 10, '#493932')}
    {side && dot([0, 49, 8], 1.2, ink)}
    <polyline points={elbows.map((p) => p.join(',')).join(' ')} fill="none" stroke="#8db2ff" strokeWidth="1.4" strokeDasharray="1 3"/>
    <circle cx={cx} cy={cy} r="8" fill="none" stroke="#8db2ff" strokeWidth="1.8"/>
  </svg>;
}
