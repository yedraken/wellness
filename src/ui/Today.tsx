import { counts } from '../core/amount';
import { ArrowDown, ArrowUp, Bell, BookOpen, Brain, ChevronRight, Droplet, Eye, EyeOff, NotebookPen, RefreshCw, Shuffle, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState, useSyncExternalStore, type ComponentType, type ReactNode } from 'react';
import { DAY_NAMES, dayKey, fromKey, weekStart, addDays } from '../core/dates';
import { exercise, midName } from '../core/exercises';
import { bandLabel } from '../core/loads';
import { whenText } from '../core/notify';
import { estMinutes, plan as getPlan, sessionName } from '../core/plans';
import { dayFood } from '../core/needs';
import { analyse } from '../core/overload';
import { long, minsAsleep } from '../core/sleep';
import { sessionsIn, streak, weeklyTarget } from '../core/stats';
import { LENGTHS, lengthOf, placeOf, PLACES, type Place } from '../core/types';
import { isOn, onPlan, upcoming } from '../app/notifier';
import { dueNow, lastNight, moodNow, nextSlot, setMoodNow } from '../app/mind';
import { adviceFor, planVersion, readyDay, repeatSession, shuffleDay, startFree, startSession, swapReady } from '../app/session';
import { put, setProfile, uid, useStore, remove } from '../app/store';
import { canNotify } from '../app/platform';
import { WeekBar } from './art';
import { GymSwitch, HomeKit, kitLine, KitPicker } from './Kit';
import { BandEditor } from './Settings';
import { Sheet, toast } from './bits';
import { SwapReady } from './Alternatives';
import { MoodFaces } from './Mind';
import { Thumb } from './Move';
import { openPage } from './browse';
import { hm, Tag } from './Plan';
import { StretchCard } from './Stretch';
import { ReadyLine } from './Recovery';
import { RewardStrip } from './Rewards';

type Go = (r: string) => void;
export function addWater(ml: number) {
  const id = uid();
  put(id, 'water', { day: dayKey(), ml });
  toast(`Added ${ml} ml`, () => remove(id));
}
/** What can go on Today, under the thing you mainly came for. */
export const CARDS = [
  { id: 'quick', name: 'Quick buttons', about: 'Stretch, focus and water, one tap each' }, { id: 'week', name: 'Your week', about: 'The barbell, and how many sessions are left' }, { id: 'train', name: 'Next workout', about: 'What’s up next, and how long it takes' }, { id: 'study', name: 'Studying', about: 'Today’s focus time and what’s due' },
  { id: 'flex', name: 'Flexibility', about: 'Your tight spots or your goal' }, { id: 'mood', name: 'Mood and sleep', about: 'A one-tap check-in' }, { id: 'water', name: 'Water', about: 'How much so far' }, { id: 'food', name: 'Food', about: 'Calories and protein so far' },
  { id: 'recovery', name: 'Recovery', about: 'What’s still resting' }, { id: 'coming', name: 'Coming up', about: 'Your next few reminders' }, { id: 'rewards', name: 'Rewards and challenges', about: 'Bags, chalk and today’s three' },
] as const;
type Card = (typeof CARDS)[number]['id'];
const DEFAULTS: Record<'train' | 'flex' | 'study' | 'food', Card[]> = {
  train: ['train', 'week', 'quick', 'recovery', 'flex', 'coming', 'rewards'], flex: ['flex', 'quick', 'train', 'week', 'mood', 'coming', 'rewards'], study: ['study', 'quick', 'mood', 'train', 'week', 'coming', 'rewards'], food: ['food', 'water', 'quick', 'train', 'week', 'coming', 'rewards'],
};
export const cardsFor = (p: { cards?: string[]; main?: 'train' | 'flex' | 'study' | 'food'; noRewards?: boolean }): Card[] => (p.cards ? p.cards.filter((c): c is Card => CARDS.some((x) => x.id === c)) : DEFAULTS[p.main ?? 'train']).filter((c) => c !== 'rewards' || !p.noRewards);

export function Today({ go, query }: { go: Go; query: URLSearchParams }) {
  const st = useStore(), [edit, setEdit] = useState(false), cards = cardsFor(st.profile);
  // Coming here from a plan day or a "15 minutes" reminder means training, wherever it sits on the page.
  const list = query.has('day') || query.has('place') || st.active ? (['train', ...cards.filter((c) => c !== 'train')] as Card[]) : cards;
  const show: Record<Card, () => ReactNode> = {
    train: () => <NextWorkout go={go} query={query} lead={list[0] === 'train'} />, week: () => <Week />, quick: () => <Quick go={go} />, study: () => <Studying go={go} lead={list[0] === 'study'} />, flex: () => <StretchCard go={go} />, mood: () => <Mood go={go} />, water: () => <Water />, food: () => <Eaten go={go} />, recovery: () => <ReadyLine go={go} />, coming: () => <Coming go={go} />, rewards: () => <RewardStrip go={go} />,
  };
  return (
    <div className="px-4 pc:px-8 py-4 max-w-6xl">
      <div className="flex items-center justify-between gap-3 mb-3"><h1 className="h-page">Today</h1><button className="btn btn-quiet btn-sm -mr-3" onClick={() => setEdit(true)}><SlidersHorizontal size={17} aria-hidden="true" />Customise</button></div>
      <div className="pc:columns-2 gap-x-10">{list.map((c, i) => <div key={c} className={`break-inside-avoid mb-7 ${i ? '' : 'pc:mb-8'}`}>{show[c]()}</div>)}</div>
      {!list.length && <p className="text-soft">You’ve hidden everything. Tap Customise to put something back.</p>}
      {edit && <Customise cards={cards} onClose={() => setEdit(false)} />}
    </div>
  );
}
function Customise({ cards, onClose }: { cards: Card[]; onClose: () => void }) {
  const { profile } = useStore(), off = CARDS.filter((c) => !cards.includes(c.id) && (c.id !== 'rewards' || !profile.noRewards)), save = (l: Card[]) => setProfile({ cards: l });
  const move = (i: number, by: 1 | -1) => { const l = [...cards], j = i + by; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; save(l); };
  const info = (id: Card) => CARDS.find((c) => c.id === id)!;
  return <Sheet title="What’s on Today" onClose={onClose}>
    <p className="text-soft mb-2">Put what you use most at the top. Hiding something here doesn’t switch it off.</p>
    <ul className="rows border-y border-line">{cards.map((id, i) => <li key={id} className="flex items-center gap-1 py-1.5"><span className="flex-1 min-w-0"><span className="block font-medium">{info(id).name}</span><span className="block text-soft text-[0.9375rem]">{info(id).about}</span></span><button className="icon-btn !size-11" aria-label={`Move ${info(id).name} up`} disabled={!i} onClick={() => move(i, -1)}><ArrowUp size={18} /></button><button className="icon-btn !size-11" aria-label={`Move ${info(id).name} down`} disabled={i === cards.length - 1} onClick={() => move(i, 1)}><ArrowDown size={18} /></button><button className="icon-btn !size-11" aria-label={`Hide ${info(id).name}`} onClick={() => save(cards.filter((c) => c !== id))}><Eye size={19} /></button></li>)}</ul>
    {off.length > 0 && <><p className="font-medium mt-5 mb-1">Hidden</p><ul className="rows border-y border-line">{off.map((c) => <li key={c.id} className="flex items-center gap-2 py-1.5"><span className="flex-1 min-w-0"><span className="block font-medium">{c.name}</span><span className="block text-soft text-[0.9375rem]">{c.about}</span></span><button className="icon-btn !size-11" aria-label={`Show ${c.name}`} onClick={() => save([...cards, c.id])}><EyeOff size={19} /></button></li>)}</ul></>}
    {profile.cards && <button className="btn btn-quiet btn-sm -ml-3 mt-3" onClick={() => { const was = profile.cards; setProfile({ cards: undefined }); toast('Back to how it was', () => setProfile({ cards: was })); }}>Put it back to how it started</button>}
  </Sheet>;
}

/** The next workout in one glance: where, how long, and a button. What's in it is one tap away. */
function NextWorkout({ go, query, lead }: { go: Go; query: URLSearchParams; lead: boolean }) {
  const st = useStore(), today = dayKey(), check = st.get('checkin', `checkin:${today}`), lastPlace = st.sessions.find((s) => s.status === 'done' && s.place !== 'lazy')?.place, asked = query.get('place') as Place | null;
  const [place, setP] = useState<Place>(asked && PLACES.some((p) => p.id === asked) ? asked : placeOf(check?.place ?? lastPlace).id), [energy, setE] = useState<1 | 2 | 3>(lengthOf(check?.energy ?? st.profile.length)), [dayId, setDay] = useState<string | undefined>(query.get('day') ?? undefined);
  const [other, setOther] = useState(false), [kit, setKit] = useState(false), [open, setOpen] = useState(false), [swap, setSwap] = useState<number | null>(null), [, again] = useState(0);
  const wk = sessionsIn(weekStart(today), st.training), trained = wk.some((s) => s.day === today), { day, slots, changed } = readyDay(place, energy, dayId), sets = slots.reduce((a, s) => a + s.sets, 0);
  const due = useMemo(() => { const v = analyse(st.training, st.profile, today).verdict; return v.kind === 'deload' ? v.reasons.join(' ') : null; }, [st, today]);
  const isDay = st.profile.trainDays.includes(fromKey(today).getDay()), nextDay = [1, 2, 3, 4, 5, 6, 7].map((n) => addDays(today, n)).find((d) => st.profile.trainDays.includes(fromKey(d).getDay()));
  // What you pick is what today means everywhere: here, repeating an old workout, and the Start button on a reminder.
  const redo = (undo: () => void) => () => { undo(); again((n) => n + 1); };
  const shuffle = () => { const r = shuffleDay(place, energy, dayId); setOpen(true); again((n) => n + 1); if (r.changed) toast(`${r.changed} exercise${r.changed === 1 ? '' : 's'} changed. Same muscles, same sets`, redo(r.undo)); else toast('Nothing else works those muscles with this kit'); };
  const pick = (p: Place, e: 1 | 2 | 3) => { setP(p); setE(e); put(`checkin:${today}`, 'checkin', { day: today, place: p, energy: e }); };
  if (st.active) return <section className="panel"><h2 className="h-sec">Your workout’s still open</h2><p className="text-soft mt-1 mb-4">Everything you’ve ticked is saved.</p><button className="btn btn-go w-full" onClick={() => go('/session')}>Carry on</button></section>;
  return (
    <section>
      <div className="floor flecked rounded-md p-4 pc:p-5">
        <p className="text-soft">{trained ? 'You’ve trained today. Next up' : isDay ? 'Your next workout' : `Rest day${nextDay ? `. Next one’s ${DAY_NAMES[fromKey(nextDay).getDay()]}` : ''}`}</p>
        <h2 className="wide text-[1.625rem] mt-0.5">{day.name}</h2>
        {slots.length > 0 && <p className="mt-1"><b>{estMinutes(slots)}</b> minutes, <b>{slots.length}</b> exercises, <b>{sets}</b> sets</p>}
        <div className="grid grid-cols-2 gap-2 mt-3"><label className="text-soft text-[0.9375rem] min-w-0">Equipment<select className="field mt-1 text-chalk" value={place} onChange={(e) => pick(e.target.value as Place, energy)}>{PLACES.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label className="text-soft text-[0.9375rem] min-w-0">Duration<select className="field mt-1 text-chalk" value={place === 'lazy' ? 0 : energy} disabled={place === 'lazy'} onChange={(e) => pick(place, Number(e.target.value) as 1 | 2 | 3)}>{place === 'lazy' ? <option value={0}>About 15 min</option> : LENGTHS.map((l) => <option key={l.id} value={l.id}>{l.name}, {estMinutes(readyDay(place, l.id, dayId).slots)} min</option>)}</select></label></div>
        {!slots.length && <p className="mt-3">{day.slots.length ? 'Nothing here matches your kit. Tick some equipment in Settings, or pick the 15-minute session.' : 'This day’s empty. Add some exercises to it under Train.'}</p>}
        <button className={`btn ${lead || isDay ? 'btn-go' : ''} w-full mt-4`} disabled={!slots.length} onClick={() => { startSession(place, energy, dayId ?? day.id); go('/session'); }}>Start workout</button>
        <div className="grid grid-cols-2 gap-2 mt-2"><button className="btn !px-2" aria-expanded={open} disabled={!slots.length} onClick={() => setOpen(!open)}>{open ? 'Hide exercises' : 'Review exercises'}</button><button className="btn !px-2" onClick={() => setOther(true)}>Something else</button></div>
        {slots.length > 0 && <button className="btn w-full mt-2" onClick={shuffle}><Shuffle size={18} aria-hidden="true" />{changed ? 'Try another version' : 'Give me different exercises'}</button>}
        {changed && <p className="text-soft text-[0.9375rem] mt-2">Changed for today. <button className="underline text-link min-h-11" onClick={() => { const undo = planVersion(); again((n) => n + 1); toast('Back to your plan’s exercises', redo(undo)); }}>Go back to the plan’s</button></p>}
      </div>
      {open && <div className="mt-3">
        <p className="text-soft text-[0.9375rem]">{place !== 'lazy' && energy !== 2 ? LENGTHS[energy - 1].hint : PLACES.find((p) => p.id === place)!.hint}.{place !== 'lazy' && energy !== (st.profile.length ?? 2) && <> <button className="underline text-link min-h-11" onClick={() => { const was = st.profile.length; setProfile({ length: energy }); toast(`${LENGTHS[energy - 1].name} is now your usual`, () => setProfile({ length: was })); }}>Make it my usual</button></>}</p>
        {!['lazy', 'body'].includes(place) && <button className="w-full min-h-11 flex items-center justify-between gap-3 text-left" onClick={() => setKit(true)}><span className="text-soft min-w-0">{kitLine(place, st.profile)}</span><span className="text-link font-medium shrink-0">Change kit</span></button>}
        <ol className="rows my-2 border-y border-line">{slots.map((s, i) => { const e = exercise(s.ex), a = adviceFor(s.ex, s.lo, s.hi); return (
          <li key={s.ex} className="flex items-center"><button className="flex-1 min-w-0 text-left py-2 flex items-center gap-3" onClick={() => openPage('ex', s.ex, slots.map((x) => x.ex), day.name)}>
            <Thumb e={e} size={52} /><span className="min-w-0 flex-1"><span className="font-semibold">{e.name}</span><span className="block text-soft text-[0.9375rem]">{s.sets} × {s.lo}–{s.hi}{e.kind === 'time' ? ` ${counts(e).unit}` : ''}{e.sides ? ' each side' : ''}</span></span>
            <span className="text-right shrink-0 max-w-[45%]">{a.kg !== undefined ? <span className="num">{a.kg} kg</span> : a.band ? <span className="font-medium">{bandLabel(a.band, st.profile.bands)}</span> : e.kind === 'time' ? <span className="num">{a.target} s</span> : e.kind === 'bodyweight' ? <span className="num">{a.target} reps</span> : <span className="text-soft">Find your weight</span>}
              {a.move === 'up' && <span className="block text-good text-[0.9375rem] font-semibold">Going up</span>}{a.move === 'back' && <span className="block text-soft text-[0.9375rem]">Easing back</span>}</span>
          </button><button className="icon-btn -mr-2" aria-label={`Swap ${e.name}`} onClick={() => setSwap(i)}><RefreshCw size={19} aria-hidden="true" /></button></li>); })}</ol></div>}
      {swap !== null && slots[swap] && <SwapReady always id={slots[swap].ex} place={place} used={slots.map((x) => x.ex)} onClose={() => setSwap(null)} onPick={(to, always) => {
        const was = midName(exercise(slots[swap].ex).name), r = swapReady(place, energy, dayId, swap, to, always), name = midName(exercise(to).name); setSwap(null); again((n) => n + 1);
        toast(!always ? `Swapped to ${name} for today` : r.kept ? `${exercise(to).name} instead of ${was} from now on` : `Swapped for today. ${exercise(to).name} needs kit you haven’t ticked, so it can’t be your usual`, redo(r.undo)); }} />}
      {due && <div className="panel mt-4"><h3 className="h-sec">Time for a lighter week?</h3><p className="mt-1 mb-3">{due} Seven days of fewer sets and about 10% less weight lets your joints catch up.</p><button className="btn btn-sm" onClick={() => { setProfile({ lighterUntil: addDays(today, 7) }); toast('Lighter week on until ' + DAY_NAMES[fromKey(addDays(today, 7)).getDay()], () => setProfile({ lighterUntil: undefined })); }}>Start a lighter week</button></div>}
      {st.profile.lighterUntil && st.profile.lighterUntil > today && <p className="mt-3 text-soft">Lighter week until {DAY_NAMES[fromKey(st.profile.lighterUntil).getDay()]}. <button className="underline text-link min-h-11" onClick={() => setProfile({ lighterUntil: today })}>End it now</button></p>}
      {kit && <KitSheet place={place} onClose={() => setKit(false)} />}
      {other && <OtherSheet current={day.id} place={place} onDay={(d) => setDay(d)} onClose={() => setOther(false)} go={go} />}
    </section>
  );
}
function Week() {
  const st = useStore(), today = dayKey(), wk = sessionsIn(weekStart(today), st.training), target = weeklyTarget(st.profile), k = streak(st.training, target, today), left = target - wk.length;
  return <section><div className="flex items-baseline justify-between gap-3"><h2 className="h-sec">Your week</h2><span className="text-soft">{wk.length} of {target} session{target === 1 ? '' : 's'}</span></div>
    <div className="floor rounded-md px-3 py-2 mt-2"><WeekBar done={wk.length} target={target} look={st.profile} /></div>
    <p className="text-soft mt-2">{left > 0 ? `${left} to go this week.` : wk.length > target ? 'Week done, and then some.' : 'Week done.'}{k.weeks > 0 ? ` ${k.weeks} good week${k.weeks === 1 ? '' : 's'} in a row.` : ''}{k.usedSpare ? ' Last week was quiet, so your spare week covered it.' : ''}</p></section>;
}
function Quick({ go }: { go: Go }) {
  const st = useStore(), today = dayKey(), ml = st.list('water').filter((w) => w.day === today).reduce((a, w) => a + w.ml, 0);
  const b = (name: string, I: ComponentType<{ size?: number | string }>, on: () => void, label?: string) => <button className="btn !px-1 !flex-col !gap-1 !min-h-[4.25rem]" aria-label={label} onClick={on}><I size={20} /><span className="text-[0.9375rem]">{name}</span></button>;
  return <section><h2 className="sr-only">Quick buttons</h2><div className="grid grid-cols-3 gap-2">{b('Stretch', StretchIcon, () => go(st.profile.tight?.length ? '/flow/mine?mins=10' : '/train/stretch'))}{b('Focus', BookOpen, () => go('/study'))}{b('250 ml', Droplet, () => addWater(250), 'Add 250 ml of water')}</div><p className="text-soft text-[0.9375rem] mt-1.5 text-right">Water: {ml / 1000} of {st.profile.waterTarget / 1000} litres</p></section>;
}
const StretchIcon = ({ size = 20 }: { size?: number | string }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="17.5" cy="6.5" r="2" /><path d="M3 19h18M4 15l6-1 4-5M10 14l5 1 4-1" /></svg>;
function Studying({ go, lead }: { go: Go; lead: boolean }) {
  const st = useStore(), today = dayKey(), mins = Math.round(st.list('study').filter((s) => s.day === today).reduce((a, s) => a + s.secs, 0) / 60), slot = nextSlot(), due = dueNow().length;
  return <section className={lead ? 'floor flecked rounded-md p-4 pc:p-5' : ''}><div className="flex items-baseline justify-between gap-3"><h2 className={lead ? 'wide text-[1.625rem]' : 'h-sec'}>Studying</h2><span className="text-soft">{mins ? `${hm(mins)} today` : 'Nothing yet today'}</span></div>
    {slot ? <p className="mt-1">Next: <span className="font-semibold inline-flex"><Tag s={st.get('subject', slot.subject)} /></span> at {slot.time}, {slot.mins} min</p> : <p className="text-soft mt-1">{mins ? 'Another block, or call it a day.' : 'Pick one thing. Five minutes counts.'}</p>}
    <button className={`btn w-full mt-3 ${lead ? 'btn-go' : ''}`} onClick={() => go(slot ? '/study?slot=next' : '/study')}>Start focusing</button>
    <div className="grid grid-cols-2 gap-2 mt-2"><button className="btn !px-2" onClick={() => go('/study/topics')}>{due ? `${due} to go over` : 'Topics'}</button><button className="btn !px-2" onClick={() => go('/study/plan')}>Plan</button></div></section>;
}
function Mood({ go }: { go: Go }) {
  const st = useStore(), m = moodNow(), s = st.get('sleep', `sleep:${lastNight()}`);
  return <section><div className="flex items-center justify-between"><h2 className="h-sec">How are you feeling?</h2><button className="btn btn-quiet btn-sm -mr-3" onClick={() => go('/mind')}><Brain size={17} aria-hidden="true" />Mind</button></div><div className="mt-1"><MoodFaces value={m?.v} onChange={setMoodNow} label="How are you feeling?" /></div>
    <button className="w-full min-h-12 flex items-center justify-between gap-3 text-left mt-1" onClick={() => go('/sleep')}><span>{s ? `Slept ${long(minsAsleep(s))} last night` : 'How did you sleep?'}</span><ChevronRight size={18} aria-hidden="true" className="text-soft" /></button></section>;
}
function Water() {
  const st = useStore(), water = st.list('water').filter((w) => w.day === dayKey()).reduce((a, w) => a + w.ml, 0);
  return <section><div className="flex items-baseline justify-between"><h2 className="h-sec">Water</h2><span><span className="num">{water / 1000}</span><span className="text-soft"> of {st.profile.waterTarget / 1000} litres</span></span></div>
    <div className="h-3 rounded-full bg-sunk mt-2 mb-3 overflow-hidden" role="progressbar" aria-label="Water today" aria-valuenow={water} aria-valuemin={0} aria-valuemax={st.profile.waterTarget}><div className="h-full rounded-full bg-link transition-[width]" style={{ width: `${Math.min(100, (water / st.profile.waterTarget) * 100)}%` }} /></div>
    <div className="grid grid-cols-3 gap-2">{[250, 500, 750].map((ml) => <button key={ml} className="btn btn-sm !px-1" onClick={() => addWater(ml)}><Droplet size={16} aria-hidden="true" />{ml} ml</button>)}</div></section>;
}
function Eaten({ go }: { go: Go }) {
  const st = useStore(), today = dayKey(), f = dayFood(st.list('fuel').filter((x) => x.day === today), st.list('meal').filter((x) => x.day === today)).get(today), p = st.profile;
  return <section><h2 className="h-sec">Food</h2><p className="mt-1">{f ? <><span className="num">{f.kcal ?? 0}</span> <span className="text-soft">{p.kcalTarget ? `of ${p.kcalTarget} ` : ''}kcal</span>{f.protein !== undefined && <>, <span className="num">{f.protein}</span> <span className="text-soft">{p.proteinTarget ? `of ${p.proteinTarget} ` : ''}g of protein</span></>}</> : 'Nothing logged yet today.'}</p><button className="btn w-full mt-3" onClick={() => go('/food')}><NotebookPen size={18} aria-hidden="true" />{f ? 'Open the log' : 'Log your food'}</button></section>;
}
function Coming({ go }: { go: Go }) {
  const plan = useSyncExternalStore(onPlan, upcoming);
  return <section><div className="flex items-center justify-between"><h2 className="h-sec">Coming up</h2><button className="btn btn-quiet btn-sm -mr-3" onClick={() => go('/reminders')}>Reminders</button></div>
    {!isOn() ? <div className="mt-1"><p className="mb-3">{canNotify ? 'Reminders are off on this device.' : 'This preview can’t send reminders. The installed app can.'}</p>{canNotify && <button className="btn btn-sm" onClick={() => go('/reminders')}><Bell size={18} aria-hidden="true" />Turn on reminders</button>}</div>
      : <ul className="rows">{plan.slice(0, 3).map((n) => <li key={n.key} className="py-2.5"><span className="block font-medium">{n.title}</span><span className="text-soft text-[0.9375rem]">{whenText(n.at, Date.now())}</span></li>)}{!plan.length && <li className="py-2 text-soft">Nothing planned.</li>}</ul>}</section>;
}
/** What today's workout can use, for wherever you've said you are. */
export function KitSheet({ place, onClose }: { place: Place; onClose: () => void }) {
  const gym = place === 'gym' || place === 'mix', bands = place === 'mix' || place === 'bands';
  return <Sheet title="What have you got?" onClose={onClose}><div className="grid gap-7">{gym && <><GymSwitch /><KitPicker /></>}{bands && <section><h3 className="h-sec mb-1">Bands</h3><BandEditor /></section>}{!gym && <HomeKit />}</div></Sheet>;
}
/** Everything that isn't "today's plan": another day, one built for you, a blank one, or cardio. */
function OtherSheet({ current, place, onDay, onClose, go }: { current: string; place: Place; onDay: (d: string) => void; onClose: () => void; go: Go }) {
  const { profile, sessions } = useStore();
  const list = getPlan(profile.plan).list, last = sessions.find((s) => s.status === 'done');
  const Row = ({ name, about, on }: { name: string; about: string; on: () => void }) => <button className="w-full text-left py-3" onClick={on}><span className="block font-semibold">{name}</span><span className="block text-soft">{about}</span></button>;
  return (
    <Sheet title="Do something else" onClose={onClose}>
      {list.length > 1 && <><p className="font-medium mb-2">Another day from your plan</p><div className="flex flex-wrap gap-2 mb-3">{list.map((d) => <button key={d.id} className="chip" aria-pressed={d.id === current} onClick={() => { onDay(d.id); onClose(); }}>{d.name}</button>)}</div></>}
      <div className="rows border-t border-line">
        {Row({ name: 'Build me one', about: 'Pick muscles and how long you’ve got', on: () => go('/build') })}
        {Row({ name: 'Start with a blank workout', about: 'Add exercises as you go', on: () => { startFree(place, 'My workout', []); go('/session'); } })}
        {last && Row({ name: `Repeat ${sessionName(last)}`, about: `Last time’s exercises, fitted to what you’ve got now: ${placeOf(place).name.toLowerCase()}`, on: () => { const m = repeatSession(last, place, sessionName(last)); if (m === null) { toast('None of that works with this kit. Try another place'); return; } if (m) toast(m); go('/session'); } })}
        {Row({ name: 'Log some cardio', about: 'A run, a class, a swim, anything', on: () => go('/train/cardio') })}
        {Row({ name: 'Add a workout you’ve already done', about: 'For when you forgot to log it', on: () => go('/edit/new') })}
      </div>
    </Sheet>
  );
}
