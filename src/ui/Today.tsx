import { counts } from '../core/amount';
import { Bell, BookOpen, Droplet, Headphones, Wind } from 'lucide-react';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { DAY_NAMES, dayKey, fromKey, weekStart, addDays } from '../core/dates';
import { exercise } from '../core/exercises';
import { bandLabel } from '../core/loads';
import { whenText } from '../core/notify';
import { estMinutes, plan as getPlan, sessionName } from '../core/plans';
import { analyse } from '../core/overload';
import { sessionsIn, streak, weeklyTarget } from '../core/stats';
import { LENGTHS, lengthOf, placeOf, PLACES, type Place } from '../core/types';
import { isOn, onPlan, upcoming } from '../app/notifier';
import { adviceFor, readyDay, startFree, startSession } from '../app/session';
import { put, setProfile, uid, useStore, remove } from '../app/store';
import { canNotify } from '../app/platform';
import { WeekBar } from './art';
import { GymSwitch, HomeKit, kitLine, KitPicker } from './Kit';
import { BandEditor } from './Settings';
import { Choice, Sheet, toast } from './bits';
import { Thumb } from './Move';
import { openPage } from './browse';
import { StretchCard } from './Stretch';
import { ReadyLine } from './Recovery';
import { RewardStrip } from './Rewards';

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
  const [place, setPlace] = useState<Place>(asked && PLACES.some((p) => p.id === asked) ? asked : placeOf(check?.place ?? lastPlace).id);
  const [energy, setEnergy] = useState<1 | 2 | 3>(lengthOf(check?.energy ?? st.profile.length));
  const [dayId, setDay] = useState<string | undefined>(query.get('day') ?? undefined);
  const wk = sessionsIn(weekStart(today), st.training), target = weeklyTarget(st.profile), k = streak(st.training, target, today);
  const trained = wk.some((s) => s.day === today);
  const { day, slots } = readyDay(place, energy, dayId);
  const [other, setOther] = useState(false), [kit, setKit] = useState(false);
  const due = useMemo(() => { const v = analyse(st.training, st.profile, today).verdict; return v.kind === 'deload' ? v.reasons.join(' ') : null; }, [st, today]);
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
          <div className="mt-4 pc:mt-0 pc:w-[32rem]"><WeekBar done={wk.length} target={target} look={st.profile} /></div>
        </div>
      </header>
      <RewardStrip go={go} />
      <div className="px-4 pc:px-8 py-5 max-w-6xl grid pc:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-x-10 gap-y-7 items-start">
        <section>
          {st.active ? (
            <div className="panel"><h2 className="h-sec">Your workout’s still open</h2><p className="text-soft mt-1 mb-4">Everything you’ve ticked is saved.</p><button className="btn btn-go w-full" onClick={() => go('/session')}>Carry on</button></div>
          ) : <>
            <div className="flex items-baseline justify-between gap-3"><h2 className="wide text-[1.5rem]">{trained ? 'Next up: ' : ''}{day.name}</h2><span className="text-soft shrink-0">About {estMinutes(slots)} min</span></div>
            <p className="text-soft mt-0.5 mb-4">{trained ? 'You’ve trained today. This one can wait.' : isDay ? 'Today’s a training day.' : nextDay ? `Rest day. Next one’s ${DAY_NAMES[fromKey(nextDay).getDay()]}, or go now if you fancy it.` : ''}</p>
            <div className="grid gap-3 mb-3">
              <Choice label="Where are you training?" value={place} onChange={setPlace} options={PLACES.map((p) => ({ id: p.id, name: p.name }))} />
              {place !== 'lazy' && <button className="-my-1 min-h-11 flex items-center justify-between gap-3 text-left" onClick={() => setKit(true)}><span className="text-soft min-w-0">{kitLine(place, st.profile)}</span><span className="text-link font-medium shrink-0">Change</span></button>}
              {place !== 'lazy' && <Choice label="How long have you got?" value={energy} onChange={setEnergy} options={LENGTHS.map((l) => ({ id: l.id, name: `${l.name}, ${estMinutes(readyDay(place, l.id, dayId).slots)} min` }))} />}
            </div>
            {(place === 'lazy' || energy !== (st.profile.length ?? 2) || energy !== 2 || place === 'mix') && <p className="text-soft text-[0.9375rem]">{place === 'lazy' ? 'Two easy sets of five things, with one band and no anchor. It counts the same towards your week.' : energy !== 2 ? LENGTHS[energy - 1].hint + '.' : PLACES.find((p) => p.id === place)!.hint + '.'}{place !== 'lazy' && energy !== (st.profile.length ?? 2) && <> <button className="underline text-link min-h-11" onClick={() => { const was = st.profile.length; setProfile({ length: energy }); toast(`${LENGTHS[energy - 1].name} is now your usual`, () => setProfile({ length: was })); }}>Make it my usual</button></>}</p>}
            <ol className="rows my-3 border-y border-line">
              {slots.map((s) => { const e = exercise(s.ex), a = adviceFor(s.ex, s.lo, s.hi); return (
                <li key={s.ex}><button className="w-full text-left py-2 flex items-center gap-3" onClick={() => openPage('ex', s.ex, slots.map((x) => x.ex), day.name)}>
                  <Thumb e={e} size={52} /><span className="min-w-0 flex-1"><span className="font-semibold">{e.name}</span><span className="block text-soft text-[0.9375rem]">{s.sets} × {s.lo}–{s.hi}{e.kind === 'time' ? ` ${counts(e).unit}` : ''}{e.sides ? ' each side' : ''}</span></span>
                  <span className="text-right shrink-0 max-w-[45%]">{a.kg !== undefined ? <span className="num">{a.kg} kg</span> : a.band ? <span className="font-medium">{bandLabel(a.band, st.profile.bands)}</span> : e.kind === 'time' ? <span className="num">{a.target} s</span> : e.kind === 'bodyweight' ? <span className="num">{a.target} reps</span> : <span className="text-soft">Find your weight</span>}
                    {a.move === 'up' && <span className="block text-good text-[0.9375rem] font-semibold">Going up</span>}{a.move === 'back' && <span className="block text-soft text-[0.9375rem]">Easing back</span>}</span>
                </button></li>); })}
            </ol>
            {!slots.length && <p className="my-3">{day.slots.length ? 'Nothing here matches your kit. Tick some equipment in Settings, or pick Lazy.' : 'This day’s empty. Add some exercises to it under Train.'}</p>}
            <button className="btn btn-go w-full" disabled={!slots.length} onClick={() => { startSession(place, energy, dayId ?? day.id); go('/session'); }}>Start {day.name}</button>
            <button className="btn w-full mt-2" onClick={() => setOther(true)}>Do something else</button>
          </>}
          {due && !st.active && <div className="panel mt-6"><h3 className="h-sec">Time for a lighter week?</h3><p className="mt-1 mb-3">{due} Seven days of fewer sets and about 10% less weight lets your joints catch up.</p><button className="btn btn-sm" onClick={() => { setProfile({ lighterUntil: addDays(today, 7) }); toast('Lighter week on until ' + DAY_NAMES[fromKey(addDays(today, 7)).getDay()], () => setProfile({ lighterUntil: undefined })); }}>Start a lighter week</button></div>}
          {st.profile.lighterUntil && st.profile.lighterUntil > today && <p className="mt-4 text-soft">Lighter week until {DAY_NAMES[fromKey(st.profile.lighterUntil).getDay()]}. <button className="underline text-link min-h-11" onClick={() => setProfile({ lighterUntil: today })}>End it now</button></p>}
        </section>
        {kit && <KitSheet place={place} onClose={() => setKit(false)} />}
        {other && <OtherSheet current={day.id} place={place} onDay={setDay} onClose={() => setOther(false)} go={go} />}
        <aside className="grid gap-7">
          <section>
            <div className="flex items-baseline justify-between"><h2 className="h-sec">Water</h2><span><span className="num">{water / 1000}</span><span className="text-soft"> of {st.profile.waterTarget / 1000} litres</span></span></div>
            <div className="h-3 rounded-full bg-sunk mt-2 mb-3 overflow-hidden" role="progressbar" aria-label="Water today" aria-valuenow={water} aria-valuemin={0} aria-valuemax={st.profile.waterTarget}><div className="h-full rounded-full bg-link transition-[width]" style={{ width: `${Math.min(100, (water / st.profile.waterTarget) * 100)}%` }} /></div>
            <div className="grid grid-cols-3 gap-2">{[250, 500, 750].map((ml) => <button key={ml} className="btn btn-sm !px-1" onClick={() => addWater(ml)}><Droplet size={16} aria-hidden="true" />{ml} ml</button>)}</div>
          </section>
          <StretchCard go={go} />
          <ReadyLine go={go} />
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
/** What today's workout can use, for wherever you've said you are. */
export function KitSheet({ place, onClose }: { place: Place; onClose: () => void }) {
  const gym = place === 'gym' || place === 'mix', bands = place === 'mix' || place === 'bands';
  return <Sheet title="What have you got?" onClose={onClose}><div className="grid gap-7">{gym && <><GymSwitch /><KitPicker /></>}{bands && <section><h3 className="h-sec mb-1">Bands</h3><BandEditor /></section>}{!gym && <HomeKit />}</div></Sheet>;
}
/** Everything that isn't "today's plan": another day, one built for you, a blank one, or cardio. */
function OtherSheet({ current, place, onDay, onClose, go }: { current: string; place: Place; onDay: (d: string) => void; onClose: () => void; go: (r: string) => void }) {
  const { profile, sessions } = useStore();
  const list = getPlan(profile.plan).list, last = sessions.find((s) => s.status === 'done');
  const Row = ({ name, about, on }: { name: string; about: string; on: () => void }) => <button className="w-full text-left py-3" onClick={on}><span className="block font-semibold">{name}</span><span className="block text-soft">{about}</span></button>;
  return (
    <Sheet title="Do something else" onClose={onClose}>
      {list.length > 1 && <><p className="font-medium mb-2">Another day from your plan</p><div className="flex flex-wrap gap-2 mb-3">{list.map((d) => <button key={d.id} className="chip" aria-pressed={d.id === current} onClick={() => { onDay(d.id); onClose(); }}>{d.name}</button>)}</div></>}
      <div className="rows border-t border-line">
        {Row({ name: 'Build me one', about: 'Pick muscles and how long you’ve got', on: () => go('/build') })}
        {Row({ name: 'Start with a blank workout', about: 'Add exercises as you go', on: () => { startFree(place, 'My workout', []); go('/session'); } })}
        {last && Row({ name: `Repeat ${sessionName(last)}`, about: 'Same exercises as last time, with today’s numbers', on: () => { startFree(last.place, sessionName(last), last.slots.map((l) => ({ ex: l.exercise, sets: l.sets.length, lo: l.lo, hi: l.hi, rest: l.rest }))); go('/session'); } })}
        {Row({ name: 'Log some cardio', about: 'A run, a class, a swim, anything', on: () => go('/train/cardio') })}
        {Row({ name: 'Add a workout you’ve already done', about: 'For when you forgot to log it', on: () => go('/edit/new') })}
      </div>
    </Sheet>
  );
}
