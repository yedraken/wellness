import { dayKey } from '../core/dates';
import { lengthOf, placeOf } from '../core/types';
import { Catch } from './Catch';
import { LoosenPage } from './Loosen';
import { Apple, Award, Bell, Brain, ChartNoAxesColumn, Dumbbell, House, Settings as Gear } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { startNotifier } from '../app/notifier';
import { isAndroid, isPreview } from '../app/platform';
import { endSample, isSample, state, storageProblem, useStore } from '../app/store';
import { getRest, onRest, startSession } from '../app/session';
import { sessionName } from '../core/plans';
import { addWater, Today } from './Today';
import { Breathe, Meditate, ProgrammePage } from './Breathe';
import { JournalPage } from './Journal';
import { MindHome, MindReport } from './Mind';
import { StudyPlan, Topics } from './Plan';
import { ReviewPage } from './Review';
import { RoutinePage, Routines } from './Routine';
import { ScenePage } from './Scene';
import { Night, SleepPage } from './Sleep';
import { Toaster } from './bits';
import { Food } from './Food';
import { Progress } from './Progress';
import { Reminders } from './Reminders';
import { Cheers, Rewards, useRewards } from './Rewards';
import { DoneScreen, RestBar, SessionScreen } from './Session';
import { Settings } from './Settings';
import { Setup } from './Setup';
import { Train } from './Train';
import { Build } from './Build';
import { EditWorkout } from './Edit';
import { ExercisePage } from './Exercise';
import { browse } from './browse';
import { PlanEditor } from './Plans';
import { Sounds } from './Sounds';
import { FlowPage, PosePage } from './Stretch';
import { StudyExtras } from './PopOut';
import { Study, useStudy } from './Study';
import { mixName } from '../core/sounds';
import { clock } from '../core/dates';
import { startWake, stop, useAmbient } from '../app/ambient';
import { elapsed, remaining } from '../app/study';
import { useNow } from './Session';

const NAV = [['/', 'Today', House], ['/train', 'Train', Dumbbell], ['/mind', 'Mind', Brain], ['/food', 'Food', Apple], ['/progress', 'Progress', ChartNoAxesColumn]] as const;
const read = () => decodeURI(location.hash.slice(1)) || '/';
/** Opening the app in the middle of a workout goes straight back to it. After a few hours it's more likely forgotten than going. */
const STILL_GOING = 4 * 3_600_000;
const begin = () => { const a = state().active; if (!location.hash.slice(1) && a && Date.now() - a.lastTouch < STILL_GOING) location.hash = '/session'; return read(); };
export const go = (r: string) => { if (read() === r) window.scrollTo(0, 0); else location.hash = r; };

/** How many gym bags there are to open. */
function Waiting({ cls }: { cls: string }) { const n = useRewards().ready.length, locked = useStudy()?.phase === 'focus'; return n && !locked ? <span className={`absolute ${cls} grid place-items-center min-w-5 h-5 px-1 rounded-full bg-yellow text-rubber text-[0.75rem] font-bold pointer-events-none`}><span className="sr-only">Bags to open: </span>{n}</span> : null; }
/** The way back to your workout, on every screen but its own. While you're resting, the rest timer does this job instead. */
function WorkoutBar({ top }: { top: string }) {
  const { active: a } = useStore(), resting = !!useSyncExternalStore(onRest, getRest), on = !!a && !resting && top !== '/session';
  const now = useNow(15_000, on);
  if (!a || !on) return null;
  const sets = a.slots.flatMap((l) => (l.skipped ? l.sets.filter((s) => s.done) : l.sets)), done = sets.filter((s) => s.done).length;
  return <a href="#/session" className="floor border-t-2 border-line flex items-center gap-3 px-4 min-h-14 no-underline"><Dumbbell size={21} className="text-yellow shrink-0" aria-hidden="true" /><span className="flex-1 min-w-0"><span className="block truncate font-semibold text-chalk leading-tight">{sessionName(a)}</span><span className="block truncate text-soft text-[0.875rem] leading-tight">{sets.length ? `${done} of ${sets.length} sets, ` : ''}{Math.max(0, Math.round((now - a.start) / 60_000))} min in</span></span><span className="font-semibold text-link">Back to workout</span></a>;
}
/** What's still going when you've moved to another screen. */
function NowBar({ top }: { top: string }) {
  const r = useStudy(), a = useAmbient(), running = !!r && (r.phase === 'focus' || r.phase === 'break');
  const now = useNow(1000, running && !!r?.since);
  if (running && top !== '/study' && top !== '/routine' && top !== '/scene') return <a href="#/study" className="floor border-t-2 border-line flex items-center gap-3 px-4 min-h-14 no-underline"><span className="wide text-[1.25rem] text-chalk">{clock(r.total ? Math.ceil(remaining(r, now)) : elapsed(r, now))}</span><span className="flex-1 min-w-0 truncate text-soft">{r.phase === 'break' ? 'Break' : r.task || 'Studying'}</span><span className="font-semibold text-link">Open</span></a>;
  if (a.on && !['/study', '/sounds', '/breathe', '/scene', '/routine'].includes(top) && !(a.slot === 'night' && top === '/sleep')) return <div className="floor border-t-2 border-line flex items-center gap-3 pl-4 pr-2 min-h-14"><a href="#/sounds" className="flex-1 min-w-0 truncate text-chalk no-underline py-3">{mixName(a.mixes[a.slot])} playing</a><button className="btn btn-sm" onClick={() => stop()}>Stop</button></div>;
  return null;
}
export function App() {
  const st = useStore();
  const [route, setRoute] = useState(begin);
  const main = useRef<HTMLElement>(null), first = useRef(true);
  useEffect(() => { const f = () => setRoute(read()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const [path, q] = route.split('?'), seg = path.split('/').filter(Boolean);
  const was = useRef(route);
  useEffect(() => {
    // Back to a list from something in it: put the page where it was.
    const y = /^\/(ex|pose)\//.test(was.current) && browse.from === route ? browse.y : 0;
    was.current = route; window.scrollTo(0, y);
    if (first.current) first.current = false; else main.current?.focus({ preventScroll: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  useEffect(() => { startWake(); }, []);
  useEffect(() => { try { history.scrollRestoration = 'manual'; } catch { /* sandboxed */ } }, []);
  useEffect(() => {
    void startNotifier({
      // "Train" reminders land on Today, where the workout starts, or on the workout that's already open.
      go: (r) => go(r.startsWith('/train') && !/^\/train\/\w/.test(r) ? (state().active ? '/session' : `/${r.includes('?') ? r.slice(r.indexOf('?')) : ''}`) : r),
      act: (a, n) => {
        if (a === 'water') return addWater(250);
        if (a === 'food') return go('/food');
        if (a === 'breathe') return go(n.type === 'winddown' ? '/breathe/478' : '/breathe/cooldown');
        if (a === 'study') return go('/study');
        if (a === 'go') return go(n.route);
        if (a === 'cardio') return go('/train/cardio');
        if (a === 'build') return go('/build');
        if (a === 'stretch') return go(n.route.startsWith('/flow') ? n.route : '/train/stretch');
        if (a === 'start' || a === 'lazy') { if (!state().active) { const st = state(), c = st.get('checkin', `checkin:${dayKey()}`); startSession(a === 'lazy' ? 'lazy' : placeOf(c?.place ?? st.sessions.find((s) => s.place !== 'lazy')?.place).id, lengthOf(c?.energy ?? st.profile.length)); } return go('/session'); }
        go(state().active ? '/session' : '/');
      },
    });
  }, []);
  useEffect(() => {
    if (!isAndroid) return;
    let off = () => {};
    void import('@capacitor/app').then(async ({ App: A }) => {
      const h = await A.addListener('backButton', () => { const d = document.querySelector<HTMLDialogElement>('dialog[open]'); if (d) d.close(); else if (read() === '/') void A.minimizeApp(); else if (history.length > 1) history.back(); else go('/'); });
      off = () => void h.remove();
    });
    return () => off();
  }, []);
  if (!st.profile.setupDone) return <><main><Setup /></main><Toaster /></>;
  const top = `/${seg[0] ?? ''}`;
  const screen = top === '/' ? <Today key={q ?? ''} go={go} query={new URLSearchParams(q)} /> : top === '/ex' ? <ExercisePage key={seg[1]} id={seg[1]} go={go} /> : top === '/loosen' ? <LoosenPage key={seg[1]} area={seg[1]} go={go} /> : top === '/pose' ? <PosePage key={seg[1]} id={seg[1]} go={go} /> : top === '/flow' ? <FlowPage key={path + (q ?? '')} id={seg[1]} query={new URLSearchParams(q)} go={go} /> : top === '/session' ? <SessionScreen go={go} /> : top === '/done' ? <DoneScreen id={seg[1]} go={go} /> : top === '/build' ? <Build key={q ?? ''} go={go} query={new URLSearchParams(q)} /> : top === '/edit' ? <EditWorkout key={seg[1]} id={seg[1] ?? 'new'} go={go} /> : top === '/plan' ? <PlanEditor id={seg[1] ?? ''} go={go} /> : top === '/train' ? <Train tab={seg[1] ?? 'plan'} sub={seg[2]} go={go} /> : top === '/mind' ? (seg[1] === 'report' ? <MindReport go={go} /> : seg[1] === 'programme' ? <ProgrammePage go={go} /> : <MindHome go={go} />) : top === '/meditate' ? <Meditate go={go} theme={seg[1]} /> : top === '/journal' ? <JournalPage key={q ?? ''} go={go} start={new URLSearchParams(q).get('new') ?? undefined} /> : top === '/sleep' ? (seg[1] === 'night' ? <Night go={go} /> : <SleepPage go={go} />) : top === '/routines' ? <Routines go={go} /> : top === '/routine' ? <RoutinePage key={seg[1]} id={seg[1]} go={go} edit={new URLSearchParams(q).has('edit')} /> : top === '/scene' ? <ScenePage id={seg[1]} go={go} /> : top === '/review' ? <ReviewPage go={go} /> : top === '/breathe' ? <Breathe id={seg[1]} query={new URLSearchParams(q)} go={go} /> : top === '/study' ? (seg[1] === 'plan' ? <StudyPlan go={go} /> : seg[1] === 'topics' ? <Topics go={go} /> : <Study key={q ?? ''} go={go} length={Number(new URLSearchParams(q).get('mins')) || undefined} slot={new URLSearchParams(q).get('slot') === 'next'} />) : top === '/sounds' ? <Sounds go={go} /> : top === '/food' ? <Food go={go} /> : top === '/progress' ? <Progress tab={seg[1]} go={go} /> : top === '/rewards' ? <Rewards go={go} query={new URLSearchParams(q)} /> : top === '/reminders' ? <Reminders /> : top === '/settings' ? <Settings go={go} /> : <Today go={go} query={new URLSearchParams()} />;
  const link = (to: string, name: string, I: typeof House, cls: string) => { const on = top === to || (to === '/' && (top === '/session' || top === '/done')) || (to === '/train' && ['/plan', '/edit', '/build', '/ex', '/pose', '/flow', '/loosen'].includes(top)) || (to === '/mind' && ['/study', '/sounds', '/breathe', '/meditate', '/journal', '/sleep', '/routine', '/routines', '/scene'].includes(top)) || (to === '/progress' && top === '/review'); return <a key={to} href={`#${to}`} aria-current={on ? 'page' : undefined} className={`${cls} no-underline ${on ? 'text-yellow font-bold' : 'text-chalk'}`}><I size={22} strokeWidth={on ? 2.6 : 2} aria-hidden="true" /><span>{name}</span></a>; };
  return (
    <div className="pc:grid pc:grid-cols-[13.5rem_minmax(0,1fr)] min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-surface focus:p-3" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>Skip to content</a>
      <nav aria-label="Main" className="floor flecked hidden pc:flex flex-col gap-1 p-4 sticky top-0 h-dvh border-r border-line">
        <p className="wide text-[1.375rem] px-3 py-3 mb-2">Wellness</p>
        {NAV.map(([to, n, I]) => link(to, n, I, 'flex items-center gap-3 px-3 min-h-12 rounded-lg'))}
        {!st.profile.noRewards && <span className="relative">{link('/rewards', 'Rewards', Award, 'flex items-center gap-3 px-3 min-h-12 rounded-lg')}<Waiting cls="right-3 top-3.5" /></span>}
        <div className="mt-auto grid gap-1">{link('/reminders', 'Reminders', Bell, 'flex items-center gap-3 px-3 min-h-12 rounded-lg')}{link('/settings', 'Settings', Gear, 'flex items-center gap-3 px-3 min-h-12 rounded-lg')}</div>
      </nav>
      <div className="flex flex-col min-h-dvh min-w-0">
        <div className="floor flecked pc:hidden flex items-center justify-between pl-4 pr-1 pt-[var(--safe-area-inset-top,env(safe-area-inset-top,0px))] min-h-14"><span className="wide text-[1.125rem]">Wellness</span><span className="flex">{!st.profile.noRewards && <a className="icon-btn text-chalk relative" href="#/rewards" aria-label="Rewards"><Award size={22} /><Waiting cls="right-1 top-1.5" /></a>}<a className="icon-btn text-chalk" href="#/reminders" aria-label="Reminders"><Bell size={22} /></a><a className="icon-btn text-chalk" href="#/settings" aria-label="Settings"><Gear size={22} /></a></span></div>
        {isSample() && <div className="bg-yellow text-rubber px-4 py-1.5 flex items-center justify-between gap-3"><span className="font-medium py-1">{isPreview ? 'Preview with made-up data. Nothing you do here is kept.' : 'Sample data. Nothing you do here is kept.'}</span>{!isPreview && <button className="min-h-11 font-bold underline shrink-0" onClick={() => void endSample().then(() => go('/'))}>Leave</button>}</div>}
        {storageProblem && <p role="alert" className="bg-surface text-bad px-4 py-3 border-b border-line">{storageProblem}</p>}
        <main ref={main} id="main" tabIndex={-1} className="flex-1 outline-none [&>*]:min-h-full flex flex-col [&>*]:flex-1 [&>*]:w-full"><Catch at={path}>{screen}</Catch></main>
        <div className="sticky bottom-0 z-20"><NowBar top={top} /><WorkoutBar top={top} /><RestBar away={top !== '/session'} />
          <nav aria-label="Main" className="floor pc:hidden grid grid-cols-5 border-t border-line pb-[var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px))]">{NAV.map(([to, n, I]) => link(to, n, I, 'flex flex-col items-center justify-center gap-0.5 min-h-16 text-[0.8125rem]'))}</nav></div>
      </div>
      <Toaster /><StudyExtras /><Cheers top={top} sub={seg[1]} />
    </div>
  );
}
