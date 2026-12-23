import { useState } from 'react';
import { dayKey } from '../core/dates';
import { GOALS, intake, MIN_DAYS, MIN_FOOD, MIN_WEIGH, needs, targetFor } from '../core/needs';
import { setProfile, useStore } from '../app/store';
import { Choice, toast } from './bits';

const n = (v: number) => v.toLocaleString('en-GB');
/** What you burn, worked out from what you ate and what your weight did. */
export function NeedsPanel({ go }: { go: (r: string) => void }) {
  const st = useStore(), { profile } = st;
  const [how, setHow] = useState(false);
  if (profile.needsOff) return <section><button className="btn btn-quiet btn-sm -ml-3" onClick={() => setProfile({ needsOff: false })}>Show what you burn in a day</button></section>;
  const r = needs(st.list('body'), intake(st.list('fuel'), st.list('meal'), profile.fuelMode), dayKey());
  const goal = profile.goal ?? 'hold', target = r.state === 'ok' ? targetFor(r.kcal, goal) : null;
  const Step = ({ name, v, of, unit }: { name: string; v: number; of: number; unit: string }) => <div><div className="flex justify-between"><span>{name}</span><span className={v >= of ? 'text-good font-semibold' : 'text-soft'}>{Math.min(v, of)} of {of} {unit}</span></div><div className="h-2 rounded-full bg-sunk mt-1 overflow-hidden"><div className="h-full rounded-full bg-link" style={{ width: `${Math.min(100, (v / of) * 100)}%` }} /></div></div>;
  return (
    <section>
      <h2 className="h-sec">What you burn in a day</h2>
      {r.state === 'waiting' && <><p className="mt-1 mb-3">Log your food and weigh in now and then, and this works out how many calories you actually use. No guessing from height and age.</p><div className="grid gap-2.5">{Step({ name: 'Days with food logged', v: r.food, of: MIN_FOOD, unit: '' })}{Step({ name: 'Weigh-ins', v: r.weigh, of: MIN_WEIGH, unit: '' })}{Step({ name: 'Between first and last weigh-in', v: r.days, of: MIN_DAYS, unit: 'days' })}</div><button className="btn btn-sm mt-3" onClick={() => go('/progress')}>Weigh in</button></>}
      {r.state === 'odd' && <p className="mt-1">The sums came out at {n(r.kcal)}, which can’t be right. Usually that means some days are only half logged. Leave a day empty rather than logging part of it, and this will sort itself out.</p>}
      {r.state === 'ok' && <>
        <p className="mt-1"><span className="wide text-[1.875rem]">{n(r.kcal)}</span> <span className="text-soft">kcal, give or take {n(r.give)}</span></p>
        <p className="text-soft mt-1">You’ve averaged {n(r.intake)} a day and {Math.abs(r.perWeek) < 0.05 ? 'your weight’s held steady' : `${r.perWeek < 0 ? 'lost' : 'gained'} about ${Math.abs(r.perWeek)} kg a week`}.{r.rough ? ' It’s still rough. More weigh-ins and a few more weeks tighten it up.' : ''}</p>
        <p className="font-medium mt-4 mb-2">What are you after?</p><Choice label="Goal" value={goal} onChange={(g) => setProfile({ goal: g })} options={GOALS.map((g) => ({ id: g.id, name: g.name }))} />
        <p className="text-soft mt-2">{GOALS.find((g) => g.id === goal)!.about}.</p>
        {target ? <div className="flex items-center justify-between gap-3 mt-2"><span>Aim for about <b>{n(target)} kcal</b></span>{profile.kcalTarget === target ? <span className="text-good font-semibold">That’s your target</span> : <button className="btn btn-sm" onClick={() => { const was = profile.kcalTarget; setProfile({ kcalTarget: target }); toast(`Target set to ${n(target)}`, () => setProfile({ kcalTarget: was })); }}>Use this</button>}</div>
          : <p className="mt-2">That would come out lower than this app should suggest. A GP or dietitian can help you with a safe number.</p>}
      </>}
      <button className="btn btn-quiet btn-sm -ml-3 mt-1" aria-expanded={how} onClick={() => setHow(!how)}>How it works</button>
      {how && <div className="grid gap-2 text-soft"><p>It takes your average intake over the last six weeks, then adds back what you lost or takes off what you gained, at 7,700 kcal a kilo. That figure is an average, food logs miss things, and water moves the scales, which is why there’s a range.</p><p>It’s a guide for healthy adults. It isn’t right if you’re pregnant, under 18 or recovering from an illness or an eating disorder.</p><button className="btn btn-sm justify-self-start" onClick={() => { setProfile({ needsOff: true }); toast('Hidden', () => setProfile({ needsOff: false })); }}>Hide this</button></div>}
    </section>
  );
}
