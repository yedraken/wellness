import { Bell, BookOpen, Droplet, Headphones, Wind } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { DAY_NAMES, dayKey, fromKey, weekStart, addDays } from '../core/dates';
import { exercise } from '../core/exercises';
import { bandLabel } from '../core/loads';
import { whenText } from '../core/notify';
import { estMinutes } from '../core/plans';
import { lighterWeekDue, sessionsIn, streak, weeklyTarget } from '../core/stats';
import { PLACES, type Place } from '../core/types';
import { isOn, onPlan, upcoming } from '../app/notifier';
import { adviceFor, readyDay, startSession } from '../app/session';
import { put, setProfile, uid, useStore, remove } from '../app/store';
import { canNotify } from '../app/platform';
import { WeekBar } from './art';
import { Choice, toast } from './bits';

export function addWater(ml: number) {
  const id = uid();
  put(id, 'water', { day: dayKey(), ml });
  toast(`Added ${ml} ml`, () => remove(id));
}
export function Today({ go, query }: { go: (r: string) => void; query: URLSearchParams }) {
  const st = useStore();
  const today = dayKey();
  const check = st.get('checkin', `checkin:${today}`);
  const lastPlace = st.sessions.find((s) => s.status === 'done' && s.place !== 'lazy')?.place;
  const asked = query.get('place') as Place | null;
  const [place, setPlace] = useState<Place>(asked && PLACES.some((p) => p.id === asked) ? asked : check?.place ?? lastPlace ?? 'gym');
  const [energy, setEnergy] = useState<1 | 2 | 3>(check?.energy ?? 2);
  const [dayId, setDay] = useState<string | undefined>(query.get('day') ?? undefined);
  const wk = sessionsIn(weekStart(today), st.sessions), target = weeklyTarget(st.profile), k = streak(st.sessions, target, today);
  const trained = wk.some((s) => s.day === today);
  const { day, slots } = readyDay(place, energy, dayId);
  const due = lighterWeekDue(st.profile, st.sessions, today);
  const water = st.list('water').filter((w) => w.day === today).reduce((a, w) => a + w.ml, 0);
  const plan = useSyncExternalStore(onPlan, upcoming);
  const left = target - wk.length;
  const isDay = st.profile.trainDays.includes(fromKey(today).getDay());
  const nextDay = [1, 2, 3, 4, 5, 6, 7].map((n) => addDays(today, n)).find((d) => st.profile.trainDays.includes(fromKey(d).getDay()));
  return (
    <div>
      <header className="floor flecked px-4 pc:px-8 pt-5 pb-5">
        <div className="max-w-6xl pc:flex items-center gap-12">
          <div className="pc:w-72 shrink-0"><h1 className="h-page">{left > 0 ? `${left} to go this week` : wk.length > target ? 'Week done, and then some' : 'Week done'}</h1>
            <p className="text-soft mt-1.5">{k.weeks > 0 ? `${k.weeks} good week${k.weeks === 1 ? '' : 's'} in a row. ` : 'Every session puts a plate on the bar. '}{k.usedSpare ? 'Last week was quiet, so your spare week covered it.' : k.weeks > 0 && k.spare > 0 ? `You’ve ${k.spare} spare week${k.spare === 1 ? '' : 's'} if life gets in the way.` : ''}</p></div>
          <div className="mt-4 pc:mt-0 pc:w-[32rem]"><WeekBar done={wk.length} target={target} /></div>
        </div>
      </header>
      <div className="px-4 pc:px-8 py-5 max-w-6xl grid pc:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-x-10 gap-y-7 items-start">
        <section>
          {st.active ? (
            <div className="panel"><h2 className="h-sec">Your workout’s still open</h2><p className="text-soft mt-1 mb-4">Everything you’ve ticked is saved.</p><button className="btn btn-go w-full" onClick={() => go('/session')}>Carry on</button></div>
          ) : <>
            <div className="flex items-baseline justify-between gap-3"><h2 className="wide text-[1.5rem]">{trained ? 'Next up: ' : ''}{day.name}</h2><span className="text-soft shrink-0">About {estMinutes(slots)} min</span></div>
            <p className="text-soft mt-0.5 mb-4">{trained ? 'You’ve trained today. This one can wait.' : isDay ? 'Today’s a training day.' : nextDay ? `Rest day. Next one’s ${DAY_NAMES[fromKey(nextDay).getDay()]}, or go now if you fancy it.` : ''}</p>
            <div className="grid gap-3 mb-3">
              <Choice label="Where are you training?" value={place} onChange={setPlace} options={PLACES.map((p) => ({ id: p.id, name: p.name }))} />
              {place !== 'lazy' && <Choice label="How much energy have you got?" value={energy} onChange={setEnergy} options={[{ id: 1, name: 'Low energy' }, { id: 2, name: 'Normal' }, { id: 3, name: 'Plenty' }]} />}
            </div>
            <p className="text-soft text-[0.9375rem]">{place === 'lazy' ? 'Two easy sets of five things, with one band and no anchor. It counts the same towards your week.' : energy === 1 ? 'One fewer set of each. Turning up is the win.' : energy === 3 ? 'Same plan. Add a set wherever you feel strong.' : PLACES.find((p) => p.id === place)!.hint + '.'}</p>
            <ol className="rows my-3 border-y border-line">
              {slots.map((s) => { const e = exercise(s.ex), a = adviceFor(s.ex, s.lo, s.hi); return (
                <li key={s.ex} className="py-2.5 flex items-baseline justify-between gap-3">
                  <span className="min-w-0"><span className="font-semibold">{e.name}</span><span className="block text-soft text-[0.9375rem]">{s.sets} × {s.lo}–{s.hi}{e.kind === 'time' ? ' seconds' : ''}{e.sides ? ' each side' : ''}</span></span>
                  <span className="text-right shrink-0 max-w-[45%]">{a.kg !== undefined ? <span className="num">{a.kg} kg</span> : a.band ? <span className="font-medium">{bandLabel(a.band, st.profile.bands)}</span> : e.kind === 'time' ? <span className="num">{a.target} s</span> : e.kind === 'bodyweight' ? <span className="num">{a.target} reps</span> : <span className="text-soft">Find your weight</span>}
                    {a.move === 'up' && <span className="block text-good text-[0.9375rem] font-semibold">Going up</span>}{a.move === 'back' && <span className="block text-soft text-[0.9375rem]">Easing back</span>}</span>
                </li>); })}
            </ol>
            {!slots.length && <p className="my-3">Nothing here matches your kit. Tick some equipment in Settings, or pick Lazy.</p>}
            <button className="btn btn-go w-full" disabled={!slots.length} onClick={() => { startSession(place, energy, dayId ?? day.id); go('/session'); }}>Start {day.name}</button>
            <DaySwitch current={day.id} onPick={setDay} />
          </>}
          {due && !st.active && <div className="panel mt-6"><h3 className="h-sec">Time for a lighter week?</h3><p className="mt-1 mb-3">{due} Seven days of fewer sets and about 10% less weight lets your joints catch up.</p><button className="btn btn-sm" onClick={() => { setProfile({ lighterUntil: addDays(today, 7) }); toast('Lighter week on until ' + DAY_NAMES[fromKey(addDays(today, 7)).getDay()], () => setProfile({ lighterUntil: undefined })); }}>Start a lighter week</button></div>}
          {st.profile.lighterUntil && st.profile.lighterUntil > today && <p className="mt-4 text-soft">Lighter week until {DAY_NAMES[fromKey(st.profile.lighterUntil).getDay()]}. <button className="underline text-link min-h-11" onClick={() => setProfile({ lighterUntil: undefined })}>End it now</button></p>}
        </section>
        <aside className="grid gap-7">
          <section>
            <div className="flex items-baseline justify-between"><h2 className="h-sec">Water</h2><span><span className="num">{water / 1000}</span><span className="text-soft"> of {st.profile.waterTarget / 1000} litres</span></span></div>
            <div className="h-3 rounded-full bg-sunk mt-2 mb-3 overflow-hidden" role="progressbar" aria-label="Water today" aria-valuenow={water} aria-valuemin={0} aria-valuemax={st.profile.waterTarget}><div className="h-full rounded-full bg-link transition-[width]" style={{ width: `${Math.min(100, (water / st.profile.waterTarget) * 100)}%` }} /></div>
            <div className="grid grid-cols-3 gap-2">{[250, 500, 750].map((ml) => <button key={ml} className="btn btn-sm !px-1" onClick={() => addWater(ml)}><Droplet size={16} aria-hidden="true" />{ml} ml</button>)}</div>
          </section>
          <section><h2 className="h-sec mb-2">For your head</h2><div className="grid grid-cols-3 gap-2"><button className="btn btn-sm !px-1" onClick={() => go('/breathe')}><Wind size={18} aria-hidden="true" />Breathe</button><button className="btn btn-sm !px-1" onClick={() => go('/study')}><BookOpen size={18} aria-hidden="true" />Study</button><button className="btn btn-sm !px-1" onClick={() => go('/sounds')}><Headphones size={18} aria-hidden="true" />Sounds</button></div></section>
          <section>
            <div className="flex items-center justify-between"><h2 className="h-sec">Coming up</h2><button className="btn btn-quiet btn-sm -mr-3" onClick={() => go('/reminders')}>Reminders</button></div>
            {!isOn() ? <div className="mt-1"><p className="mb-3">{canNotify ? 'Reminders are off on this device.' : 'This preview can’t send reminders. The installed app can.'}</p>{canNotify && <button className="btn btn-sm" onClick={() => go('/reminders')}><Bell size={18} aria-hidden="true" />Turn on reminders</button>}</div>
              : <ul className="rows">{plan.slice(0, 4).map((n) => <li key={n.key} className="py-2.5"><span className="block font-medium">{n.title}</span><span className="text-soft text-[0.9375rem]">{whenText(n.at, Date.now())}</span></li>)}{!plan.length && <li className="py-2 text-soft">Nothing planned.</li>}</ul>}
          </section>
        </aside>
      </div>
    </div>
  );
}
function DaySwitch({ current, onPick }: { current: string; onPick: (d: string) => void }) {
  const { profile } = useStore();
  const list = usePlanDays(profile.plan);
  return <details className="mt-2"><summary className="min-h-11 flex items-center text-link font-medium">Do a different day</summary><div className="flex flex-wrap gap-2 pt-1">{list.map((d) => <button key={d.id} className="chip" aria-pressed={d.id === current} onClick={() => onPick(d.id)}>{d.name}</button>)}</div></details>;
}
import { plan as getPlan } from '../core/plans';
const usePlanDays = (id: string) => getPlan(id).list;
