import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { useState } from 'react';
import { addDays, dayKey, fromKey, weekStart } from '../core/dates';
import { review } from '../core/review';
import { weeklyTarget } from '../core/stats';
import { useStore } from '../app/store';
import { WeekBar } from './art';
import { Page } from './bits';
import { ProgressTabs } from './Analysis';

const ROUTE: Record<string, string> = { train: '/progress/lifting', cardio: '/train/cardio', flex: '/train/stretch', study: '/progress/studying', mind: '/mind/report', sleep: '/sleep', mood: '/mind/report' };
const short = (d: string) => fromKey(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
/** The whole week on one page: training, recovery, studying, stretching, sleep and mood, each next to the week before. */
export function ReviewPage({ go }: { go: (r: string) => void }) {
  const st = useStore(), today = dayKey(), [back, setBack] = useState(0), week = addDays(weekStart(today), -7 * back);
  const r = review({ sessions: st.training, cardio: st.list('cardio'), stretch: st.list('stretch'), study: st.list('study'), mind: st.list('mind'), sleep: st.list('sleep'), moods: st.list('mood'), sore: st.list('sore'), target: weeklyTarget(st.profile) }, week, today);
  const live = back === 0, on = r.rows.filter((x) => !x.empty), train = r.rows[0];
  return (
    <Page title="Progress"><ProgressTabs cur="week" go={go} />
      <div className="flex items-center justify-between gap-3 mb-4 max-w-2xl"><button className="btn btn-sm" disabled={back > 50} onClick={() => setBack(back + 1)}>Earlier</button><h2 className="h-sec text-center">{live ? 'This week so far' : `${short(week)} to ${short(addDays(week, 6))}`}</h2><button className="btn btn-sm" disabled={live} onClick={() => setBack(back - 1)}>Later</button></div>
      <div className="grid pc:grid-cols-2 gap-x-12 gap-y-8 items-start">
        <div className="min-w-0"><div className="floor rounded-md px-3 py-2 mb-4"><WeekBar done={train.now} target={weeklyTarget(st.profile)} look={st.profile} /></div>
          {on.length ? <ul className="rows border-y border-line">{on.map((x) => { const d = x.now - x.was, near = Math.abs(d) < Math.max(0.15, x.was * 0.05), I = near ? Minus : d > 0 ? ArrowUp : ArrowDown; return <li key={x.id}><button className="w-full text-left py-3 flex items-center justify-between gap-3" onClick={() => go(ROUTE[x.id])}><span className="min-w-0"><span className="block font-semibold">{x.name}</span><span className="block text-soft">{x.text}</span></span><span className="flex items-center gap-1 text-soft text-[0.9375rem] shrink-0"><I size={16} strokeWidth={2.6} aria-hidden="true" />{near ? 'About the same' : d > 0 ? 'Up' : 'Down'}</span></button></li>; })}</ul> : <p className="text-soft">Nothing logged that week.</p>}
          {on.length > 0 && <p className="text-soft text-[0.9375rem] mt-2">Next to {live ? 'the same days of ' : ''}the week before.{r.sets ? ` ${r.sets} hard sets in all.` : ''}</p>}</div>
        <div className="grid gap-7 min-w-0">
          {r.good.length > 0 && <section className="panel"><h2 className="h-sec">What went well</h2><ul className="grid gap-1.5 mt-2 list-disc pl-5">{r.good.map((x) => <li key={x}>{x}</li>)}</ul></section>}
          {r.next.length > 0 && <section><h2 className="h-sec">{live ? 'For the rest of the week' : 'Worth thinking about'}</h2><ul className="grid gap-1.5 mt-2 list-disc pl-5">{r.next.map((x) => <li key={x}>{x}</li>)}</ul></section>}
          {!r.good.length && !r.next.length && <p className="text-soft">{on.length ? 'A steady week. Nothing stands out, and that’s fine.' : 'Do anything at all and it’ll show up here.'}</p>}
          <p className="text-soft">It only knows what you’ve logged. A blank means it wasn’t noted, not that it didn’t happen.</p></div>
      </div>
    </Page>
  );
}
