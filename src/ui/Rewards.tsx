import { Award, Check, ChevronRight, Lock } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { addDays, dayKey, fromKey } from '../core/dates';
import { item, ITEMS, tierOf, TIERS } from '../core/plates';
import { CHALLENGE_CHALK, PROMISE, visitChalk, type Bag, type Rewards as R } from '../core/rewards';
import { heard, holdCheers, isWorn, MAX_ON, myRewards, openBag, useCheers, wear } from '../app/rewards';
import { found, rummage, wakeSound } from '../app/sound';
import { setProfile, useStore } from '../app/store';
import { useStudy } from './Study';
import { WeekBar } from './art';
import { Page, Sheet } from './bits';
import { PlateFace, tierColour, Unknown } from './Plate';
import { useNow } from './Session';

export function useRewards(): R { useStore(); return myRewards(useNow(20_000, true)); }
const many = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const wait = (ms: number) => { const m = Math.max(1, Math.ceil(ms / 60_000)), h = Math.floor(m / 60); return h ? `${h} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A gym bag. Zipped, or open with light coming out. */
export function BagArt({ size = 64, open, glow = '#F2B807' }: { size?: number; open?: boolean; glow?: string }) {
  return (
    <svg viewBox="0 0 120 96" width={size} height={size * 0.8} aria-hidden="true">
      <path d="M36 40C36 8 84 8 84 40" fill="none" stroke="#AEB7BC" strokeWidth="6" strokeLinecap="round" />
      {open && <path d="M26 42L10 -6H110L94 42Z" fill={glow} opacity=".35" />}
      <rect x="8" y="36" width="104" height="54" rx="20" fill="#1F55C4" /><path d="M8 56a20 20 0 0 1 20-20h4v54h-4a20 20 0 0 1-20-20zM112 56a20 20 0 0 0-20-20h-4v54h4a20 20 0 0 0 20-20z" fill="#17419A" />
      {open ? <ellipse cx="60" cy="42" rx="36" ry="9" fill="#0D0F10" stroke={glow} strokeWidth="3" /> : <><path d="M26 46H94" stroke="#E9EDEF" strokeWidth="3.5" strokeDasharray="3 2.5" /><rect x="86" y="41" width="9" height="14" rx="3" fill="#F2B807" /></>}
      <circle cx="60" cy="69" r="13" fill="#F2B807" /><circle cx="60" cy="69" r="4.5" fill="#1F55C4" />
    </svg>
  );
}
/** Your level, as a plate that fills up with chalk. */
function LevelPlate({ r, size = 64 }: { r: R; size?: number }) {
  const f = r.level.into / r.level.need, c = 2 * Math.PI * 42;
  return <svg viewBox="0 0 100 100" width={size} height={size} className="shrink-0" role="img" aria-label={`Level ${r.level.level}, ${Math.round(f * 100)}% of the way to the next`}><circle cx="50" cy="50" r="48" fill="#1A1E21" /><circle cx="50" cy="50" r="42" fill="none" stroke="#465057" strokeWidth="9" /><circle cx="50" cy="50" r="42" fill="none" stroke="#F2B807" strokeWidth="9" strokeDasharray={`${f * c} ${c}`} transform="rotate(-90 50 50)" className="transition-[stroke-dasharray] duration-700" /><text x="50" y="61" textAnchor="middle" fill="#E9EDEF" style={{ fontSize: r.level.level > 99 ? 26 : 32, fontWeight: 800, fontStretch: '112%' }}>{r.level.level}</text></svg>;
}

/** At the top of Today: what's waiting for you, and what's next. */
export function RewardStrip({ go }: { go: (r: string) => void }) {
  const { profile } = useStore(), r = useRewards(), [open, setOpen] = useState(false);
  if (profile.noRewards) return null;
  const done = r.challenges.filter((c) => c.done).length, b = r.ready[0];
  return (
    <section aria-label="Rewards" className="floor border-t border-line px-4 pc:px-8 py-3">
      <div className="max-w-6xl flex items-center gap-3 pc:gap-5 flex-wrap">
        <button className="flex items-center gap-3 text-left basis-full pc:basis-0 pc:flex-1 min-h-14 rounded-lg" onClick={() => go('/rewards')}>
          <LevelPlate r={r} size={56} />
          <span className="min-w-0"><span className="block font-semibold">{r.run.days > 1 ? `${r.run.days} days in a row` : r.level.rank}</span><span className="block text-soft text-[0.9375rem]">{r.swept ? 'All three challenges done' : `${done} of 3 challenges done`}. {r.level.need - r.level.into} chalk to level {r.level.level + 1}.</span></span>
          <ChevronRight size={20} className="text-soft shrink-0 ml-auto pc:ml-2" aria-hidden="true" />
        </button>
        {b ? <button className="btn !px-3 w-full pc:w-auto pc:min-w-72 !justify-start !border-yellow" onClick={() => { wakeSound(); setOpen(true); }}><span className="bag-wiggle"><BagArt size={46} /></span><span className="text-left"><span className="block">Open your {b.name.toLowerCase()}</span><span className="block text-soft font-normal text-[0.875rem]">{r.ready.length > 1 ? `and ${many(r.ready.length - 1, 'more bag')}` : b.why}</span></span></button>
          : <p className="text-soft text-[0.9375rem] pc:min-w-56 pc:text-right">Next bag in {wait(r.next - Date.now())}</p>}
      </div>
      {open && <BagDialog onClose={() => setOpen(false)} />}
    </section>
  );
}
/** For the end of something: only there if it earned you a bag. */
export function BagWaiting() {
  const { profile } = useStore(), r = useRewards(), [open, setOpen] = useState(false);
  if (profile.noRewards || (!r.ready.length && !open)) return null;
  return <><button className="btn !border-yellow w-full" onClick={() => { wakeSound(); setOpen(true); }}><span className="bag-wiggle"><BagArt size={42} /></span>{r.ready.length === 1 ? `Open your ${r.ready[0].name.toLowerCase()}` : `Open ${r.ready.length} gym bags`}</button>{open && <BagDialog onClose={() => setOpen(false)} />}</>;
}

export function BagDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), r = useRewards(), { profile } = useStore();
  const [got, setGot] = useState<Bag | null>(null), [stage, setStage] = useState<'shut' | 'shaking' | 'open'>('shut'), [cur, setCur] = useState(r.ready[0]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined), act = useRef<HTMLButtonElement>(null);
  useEffect(() => { ref.current!.showModal(); holdCheers(true); document.body.style.overflow = 'hidden'; return () => { holdCheers(false); document.body.style.overflow = ''; clearTimeout(timer.current); }; }, []);
  useEffect(() => { act.current?.focus(); }, [stage]);
  const reveal = (id: string) => { const g = openBag(id); if (!g) { ref.current?.close(); return; } setGot(g); setStage('open'); found(TIERS.findIndex((t) => t.id === g.tier) + (g.item ? 1 : 0)); };
  const undo = () => { if (!cur || stage !== 'shut') return; wakeSound(); if (calm()) return reveal(cur.id); setStage('shaking'); rummage(); timer.current = setTimeout(() => reveal(cur.id), 750); };
  const next = () => { setGot(null); setCur(r.ready[0]); setStage('shut'); };
  const it = got?.item ? item(got.item)! : null, t = got ? tierOf(got.tier) : null, worn = it && (profile.bar === it.id || profile.plates?.includes(it.id));
  return (
    <dialog ref={ref} className="reveal floor flecked" aria-label="Gym bag" onClose={onClose}>
      <div className="min-h-dvh grid content-center justify-items-center text-center px-5 py-8 gap-4">
        {stage !== 'open' || !got || !t ? <>
          <h2 className="h-page">{cur?.name}</h2><p className="text-soft">{cur?.why}</p>
          <button ref={act} className={`rounded-2xl p-4 ${stage === 'shaking' ? 'bag-shake' : ''}`} onClick={undo} aria-label="Unzip it"><BagArt size={230} /></button>
          <button className="btn btn-go min-w-48" disabled={stage === 'shaking'} onClick={undo}>Unzip it</button><button className="btn btn-quiet" onClick={() => ref.current?.close()}>Later</button>
        </> : <>
          <div className="relative grid place-items-center size-72">
            {got.tier !== 'common' && <svg viewBox="-100 -100 200 200" className="absolute inset-0 rays" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 0L-9 -100H9Z" fill={t.colour} opacity={got.tier === 'rare' ? 0.18 : 0.34} transform={`rotate(${i * 30})`} />)}</svg>}
            <div className="relative find">{it ? <PlateFace id={it.id} size={200} /> : <Chalk n={got.chalk} />}</div>
          </div>
          <div role="status"><p className="font-semibold" style={{ color: t.colour }}>{it ? `${t.name}, and new` : t.id === 'common' ? 'A good handful' : `${t.name} find`}</p><h2 className="wide text-[2rem] mt-1">{it ? it.name : `${got.chalk} chalk`}</h2>
            <p className="text-soft mt-1.5">{it ? `${r.owned.size} of ${ITEMS.length} found` : `${r.level.need - r.level.into} to go until level ${r.level.level + 1}`}{it && !r.dry ? '' : r.owned.size < ITEMS.length && r.dry >= PROMISE - 1 ? '. Your next bag has something new in it for certain' : ''}.</p></div>
          <div className="grid gap-2 w-full max-w-xs">
            {it && <button className="btn" onClick={() => wear(it.id)}>{worn ? <><Check size={18} aria-hidden="true" />{it.bar ? 'In use' : 'On your bar'}</> : it.bar ? 'Use this bar' : 'Put it on your bar'}</button>}
            {r.ready.length > 0 ? <button ref={act} className="btn btn-go" onClick={next}>Next bag ({r.ready.length} left)</button> : <button ref={act} className="btn btn-go" onClick={() => ref.current?.close()}>Done</button>}
            {r.ready.length > 0 && <button className="btn btn-quiet" onClick={() => ref.current?.close()}>Save the rest</button>}
            {!r.ready.length && <p className="text-soft text-[0.9375rem]">Next one in {wait(r.next - Date.now())}</p>}
          </div>
        </>}
      </div>
    </dialog>
  );
}
const Chalk = ({ n }: { n: number }) => <svg viewBox="0 0 160 130" width="200" aria-hidden="true"><ellipse cx="80" cy="112" rx={44 + Math.min(30, n / 4)} ry="13" fill="#E9EDEF" opacity=".35" />{[[52, 74, -14], [92, 78, 10], [70, 42, 6]].slice(0, n < 20 ? 1 : n < 50 ? 2 : 3).map(([x, y, a]) => <g key={x} transform={`rotate(${a} ${x} ${y})`}><rect x={x - 24} y={y - 20} width="48" height="40" rx="6" fill="#F9FAFA" /><path d={`M${x - 24} ${y + 12}h48v2a6 6 0 0 1-6 6h-36a6 6 0 0 1-6-6z`} fill="#C3CBD0" /></g>)}{[[24, 40], [132, 36], [140, 92], [16, 88], [110, 18]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.5" fill="#F9FAFA" opacity=".8" />)}</svg>;

/** Small well-dones that float by. They wait while you're in the middle of something. */
export function Cheers({ top, sub }: { top: string; sub?: string }) {
  const all = useCheers(), off = useStore().profile.noRewards, study = useStudy(), busy = ['/session', '/flow'].includes(top) || (top === '/breathe' && !!sub) || study?.phase === 'focus';
  const c = busy || off ? undefined : all[0];
  useEffect(() => { if (!c) return; const t = setTimeout(() => heard(c.key), c.big ? 4200 : c.kind === 'chalk' ? 1700 : 2900); return () => clearTimeout(t); }, [c]);
  if (!c) return null;
  return <div role="status" className="fixed z-30 inset-x-0 bottom-24 pc:bottom-auto pc:top-6 pc:left-auto pc:right-8 grid place-items-center px-4 pointer-events-none">
    <div key={c.key} className={`cheer relative floor rounded-xl border-2 border-yellow shadow-lg flex items-center gap-3 text-left ${c.big ? 'px-6 py-4' : 'px-4 py-2'}`}>
      {c.big && <span className="confetti" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ ['--a' as string]: `${i * 16.4}deg`, ['--d' as string]: `${70 + (i * 37) % 80}px`, background: ['#C8322B', '#1F55C4', '#F2B807', '#1E8A4C', '#F4F6F6'][i % 5] }} />)}</span>}
      {c.kind === 'trophy' ? <Award className="text-yellow shrink-0" aria-hidden="true" /> : c.kind === 'challenge' ? <Check className="text-good shrink-0" aria-hidden="true" /> : null}
      <span><span className={`block ${c.big ? 'wide text-[1.5rem]' : 'font-bold'}`}>{c.title}</span>{c.body && <span className="block text-soft text-[0.9375rem]">{c.body}</span>}</span>
    </div></div>;
}

export function Rewards({ go, query }: { go: (r: string) => void; query: URLSearchParams }) {
  const st = useStore(), { profile } = st, r = useRewards();
  const [open, setOpen] = useState(query.has('open') && r.ready.length > 0), [look, setLook] = useState<string | null>(null), [every, setEvery] = useState(false);
  useEffect(() => { if (query.has('open')) history.replaceState(null, '', '#/rewards'); }, [query]);
  if (profile.noRewards) return <Page title="Rewards"><p className="mb-4">Rewards are switched off. Everything you’ve found is still here if you change your mind.</p><button className="btn btn-go" onClick={() => setProfile({ noRewards: undefined })}>Switch them on</button></Page>;
  const today = dayKey(), days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)), got = r.trophies.filter((t) => t.have >= t.need), rest = r.trophies.filter((t) => t.have < t.need).sort((a, b) => b.have / b.need - a.have / a.need);
  const l = look ? item(look)! : null;
  return (
    <div>
      <header className="floor flecked px-4 pc:px-8 py-6"><div className="max-w-6xl grid pc:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6 items-center">
        <div className="flex items-center gap-4"><LevelPlate r={r} size={104} /><div><h1 className="h-page">{r.level.rank}</h1><p className="text-soft mt-1">Level {r.level.level}. {r.level.need - r.level.into} chalk to the next one, and the bag that comes with it.</p></div></div>
        <WeekBar done={Math.max(3, Math.min(7, profile.plates?.length || 5))} target={0} look={profile} />
      </div></header>
      <div className="px-4 pc:px-8 py-6 max-w-6xl grid pc:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-x-12 gap-y-9 items-start">
        <div className="grid gap-9">
          <section><h2 className="h-sec mb-2">Gym bags</h2>
            {r.ready.length ? <><button className="btn btn-go w-full" onClick={() => { wakeSound(); setOpen(true); }}>Open {r.ready.length === 1 ? `your ${r.ready[0].name.toLowerCase()}` : `${r.ready.length} bags`}</button><ul className="rows mt-2">{r.ready.slice(0, 6).map((b) => <li key={b.id} className="py-2 flex items-center gap-3"><BagArt size={40} /><span><span className="font-medium block">{b.name}</span><span className="text-soft text-[0.9375rem]">{b.why}{b.until ? `. Here until ${b.until % 12 || 12}${b.until < 12 ? 'am' : 'pm'}` : ''}</span></span></li>)}</ul></>
              : <p>All opened. The next one turns up in <b>{wait(r.next - Date.now())}</b>{new Date().getHours() >= 22 || new Date().getHours() < 5 ? ', because sleep is worth more than chalk' : ''}.</p>}
            <p className="text-soft mt-2">Four turn up each day between 5am and 10pm. You also earn one for a workout, 25 minutes of studying, 8 minutes of stretching, all three challenges and every new level.</p></section>
          <section><h2 className="h-sec mb-1">Today’s challenges</h2><ul className="rows border-y border-line">{r.challenges.map((c) => <li key={c.id}><button className="w-full py-3 flex items-center gap-3 text-left" onClick={() => go(c.route)}><span className={`grid place-items-center size-8 rounded-full shrink-0 ${c.done ? 'bg-[#1e8a4c] text-white' : 'border-2 border-[var(--control)]'}`}>{c.done && <Check size={19} aria-label="Done" />}</span><span className="flex-1"><span className="font-medium block">{c.text}</span>{!c.done && <span className="block h-1.5 rounded-full bg-sunk mt-2 overflow-hidden"><span className="block h-full bg-link rounded-full" style={{ width: `${(c.have / c.need) * 100}%` }} /></span>}</span><span className="text-soft text-[0.9375rem] shrink-0">{c.done ? `+${CHALLENGE_CHALK}` : `${c.have} of ${c.need}${c.unit ? ` ${c.unit}` : ''}`}</span></button></li>)}</ul><p className="text-soft text-[0.9375rem] mt-2">{r.swept ? 'All three. New ones tomorrow.' : 'All three gets you an extra bag. New ones every day.'}</p></section>
          <section><h2 className="h-sec">{r.run.days ? `${many(r.run.days, 'day')} in a row` : 'Days in a row'}</h2>
            <ol className="grid grid-cols-7 gap-1.5 my-3">{days.map((d) => { const on = !!st.get('visit', `visit:${d}`); return <li key={d} className="grid justify-items-center gap-1 text-[0.8125rem]"><span className={`grid place-items-center size-9 rounded-full ${on ? 'bg-yellow text-rubber' : 'border-2 border-dashed border-[var(--control)]'}`}>{on && <Check size={18} aria-hidden="true" />}</span><span className={d === today ? 'font-bold' : 'text-soft'} aria-label={`${fromKey(d).toLocaleDateString('en-GB', { weekday: 'long' })}: ${on ? 'opened' : 'not opened'}`}>{fromKey(d).toLocaleDateString('en-GB', { weekday: 'short' }).slice(0, 2)}</span></li>; })}</ol>
            <p className="text-soft">Opening the app is enough, rest days included. {visitChalk(r.run.days + 1) > visitChalk(r.run.days) ? `Tomorrow’s worth ${visitChalk(r.run.days + 1)} chalk. ` : ''}{r.run.spares ? `You’ve ${many(r.run.spares, 'spare day')}, used by ${r.run.spares === 1 ? 'itself' : 'themselves'} if you miss one.` : 'Seven days in a row earns a spare for when you miss one.'}{r.run.best > r.run.days ? ` Your best is ${r.run.best}.` : ''}</p></section>
          <section><div className="flex items-baseline justify-between gap-3"><h2 className="h-sec mb-1">Trophies</h2><span className="text-soft">{got.length} of {r.trophies.length}</span></div>
            <ul className="rows border-y border-line">{(every ? [...got, ...rest] : [...rest.slice(0, 3), ...got.slice(-3)]).map((t) => { const won = t.have >= t.need; return <li key={t.id} className="py-2.5 flex items-center gap-3"><span className={`grid place-items-center size-10 rounded-full shrink-0 ${won ? 'bg-yellow text-rubber' : 'bg-sunk text-soft'}`}>{won ? <Award size={21} aria-label="Won" /> : <Lock size={17} aria-hidden="true" />}</span><span className="flex-1 min-w-0"><span className="block font-medium">{t.name}</span><span className="block text-soft text-[0.9375rem]">{t.about}</span></span>{!won && t.need > 1 && <span className="text-soft text-[0.9375rem] shrink-0">{t.have} of {t.need}</span>}</li>; })}</ul><button className="btn btn-quiet btn-sm -ml-3" onClick={() => setEvery(!every)}>{every ? 'Show fewer' : 'Show them all'}</button></section>
        </div>
        <div className="grid gap-9">
          <section><div className="flex items-baseline justify-between gap-3"><h2 className="h-sec">Your collection</h2><span className="text-soft">{r.owned.size} of {ITEMS.length}</span></div>
            <p className="text-soft mt-1 mb-3">Tap one to put it on your bar. It holds up to {MAX_ON} different plates, and fills up as you train through the week.</p>
            {[...TIERS].reverse().map((t) => { const all = ITEMS.filter((x) => x.tier === t.id); return <div key={t.id} className="mb-5"><h3 className="font-semibold mb-2 flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: t.colour }} aria-hidden="true" />{t.name} <span className="text-soft font-normal">{all.filter((x) => r.owned.has(x.id)).length} of {all.length}</span></h3>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-2">{all.map((x) => <li key={x.id}>{r.owned.has(x.id) ? <button className={`w-full grid justify-items-center gap-1 rounded-lg p-1.5 text-[0.8125rem] leading-tight border-2 ${isWorn(x.id) ? 'border-link' : 'border-transparent'}`} aria-pressed={isWorn(x.id)} aria-label={x.name} onClick={() => setLook(x.id)}><PlateFace id={x.id} size={58} />{x.name}</button> : <span className="grid justify-items-center gap-1 p-2 text-[0.8125rem] text-soft"><Unknown bar={x.bar} size={58} /><span className="sr-only">Not found yet</span><span aria-hidden="true">?</span></span>}</li>)}</ul></div>; })}
            <details><summary className="min-h-11 flex items-center text-link">What are the chances?</summary><p>Each bag: {TIERS.map((t) => `${t.name.toLowerCase()} ${t.odds}%`).join(', ')}. A bit under half have something new in them, the rest are chalk, and at the latest every third bag has something new until you’ve found the lot. You never get the same one twice, and nothing here can be bought.</p></details></section>
          <section><h2 className="h-sec">What earns chalk</h2><p className="text-soft mt-1">Opening the app, a workout, cardio, stretching, breathing, studying, water up to your target, challenges and bags. Each has a daily limit, and food and weight never count. You can switch rewards off in Settings.</p></section>
        </div>
      </div>
      {open && <BagDialog onClose={() => setOpen(false)} />}
      {l && <Sheet title={l.name} onClose={() => setLook(null)}><div className="grid justify-items-center gap-3 pb-1"><PlateFace id={l.id} size={180} /><p className="font-semibold flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: tierColour(l.id) }} aria-hidden="true" />{tierOf(l.tier).name}</p><button className="btn btn-go w-full" onClick={() => { wear(l.id); setLook(null); }}>{isWorn(l.id) ? (l.bar ? 'Go back to the steel bar' : 'Take it off your bar') : l.bar ? 'Use this bar' : 'Put it on your bar'}</button></div></Sheet>}
    </div>
  );
}
