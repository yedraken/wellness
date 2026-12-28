import { noPicture } from '../core/moves';
import { counts } from '../core/amount';
import { ArrowLeft, ChevronLeft, ChevronRight, Pencil, Plus, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { dayKey, niceDay } from '../core/dates';
import { ALL_EQUIPMENT, HOUSE } from '../core/equipment';
import { allExercises, exercise, findExercise } from '../core/exercises';
import { defaultSlot, plan } from '../core/plans';
import { historyOf, working } from '../core/progress';
import { steps, tempoText } from '../core/steps';
import { alternatives, canDo, isAvoided } from '../core/swap';
import { muscleName, type Exercise, type Place } from '../core/types';
import { addExercise, adviceFor, startFree, usualSlot } from '../app/session';
import { ownPlan, savePlan } from '../app/plans';
import { setPref, setProfile, useStore } from '../app/store';
import { NumField, Sheet, toast } from './bits';
import { browse, leave, openPage, step } from './browse';
import { ExerciseChart } from './charts';
import { FeelIt, HowTo, Mistakes, Section, Thumb, Trainer, videoLink } from './Move';
import { ExerciseForm } from './Picker';
import { setText } from './Train';

/** From the easiest version to the hardest, with this one somewhere in the middle. */
export function ladder(id: string): string[] {
  const all = allExercises(), up = [id], down: string[] = [];
  for (let n = exercise(id).harder; n && !up.includes(n); n = findExercise(n)?.harder) up.push(n);
  for (let e = all.find((x) => x.harder === id); e && !down.includes(e.id) && !up.includes(e.id); e = all.find((x) => x.harder === down[0])) down.unshift(e.id);
  return [...down, ...up];
}
const PLACE_ORDER: Place[] = ['gym', 'bands', 'none', 'body', 'lazy', 'mix'];

/** Previous and next through whatever list you came from. Arrow keys and swiping do the same. */
export function Pager({ kind, id, all, fallback, backTo, nameOf }: { kind: 'ex' | 'pose'; id: string; all: () => string[]; fallback: string; backTo: string; nameOf: (id: string) => string }) {
  const { ids, i, to } = usePager(kind, id, all);
  return (
    <div className="flex items-center justify-between gap-2 -mx-2 mb-1">
      <button className="btn btn-quiet btn-sm" onClick={() => leave(fallback)}><ArrowLeft size={19} aria-hidden="true" />{browse.from && !browse.from.startsWith(fallback) ? 'Back' : backTo}</button>
      {ids.length > 1 && i >= 0 && <span className="flex items-center"><button className="icon-btn" aria-label={`Previous: ${nameOf(ids[(i - 1 + ids.length) % ids.length])}`} onClick={() => to(-1)}><ChevronLeft /></button><span className="text-soft text-[0.9375rem] num whitespace-nowrap">{i + 1} of {ids.length}</span><button className="icon-btn" aria-label={`Next: ${nameOf(ids[(i + 1) % ids.length])}`} onClick={() => to(1)}><ChevronRight /></button></span>}
    </div>
  );
}
export function usePager(kind: 'ex' | 'pose', id: string, all: () => string[]) {
  const ids = browse.ids.includes(id) ? browse.ids : all(), i = ids.indexOf(id);
  const to = (by: 1 | -1) => { if (ids.length > 1 && i >= 0) step(kind, ids[(i + by + ids.length) % ids.length]); };
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest('input, select, textarea, dialog, [role=radiogroup]')) return; if (e.key === 'ArrowLeft') to(-1); if (e.key === 'ArrowRight') to(1); };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  });
  return { ids, i, to };
}

export function ExercisePage({ id, go }: { id: string; go: (r: string) => void }) {
  const st = useStore(), { profile, sessions, active } = st, today = dayKey();
  const e = findExercise(id);
  const all = () => allExercises().filter((x) => x.primary[0] === e?.primary[0]).map((x) => x.id);
  const { to } = usePager('ex', id, all);
  const [days, setDays] = useState(false);
  if (!e) return <div className="p-6"><p className="mb-4">That exercise isn’t here any more.</p><button className="btn" onClick={() => go('/train/exercises')}>See all exercises</button></div>;
  const h = historyOf(id, sessions), use = h.length ? usualSlot(id) : defaultSlot(e), avoided = isAvoided(id, profile, today), rungs = ladder(id), s = steps(e);
  const where = PLACE_ORDER.find((p) => canDo(e, p, p === 'bands' ? { ...profile, hasAnchor: true } : profile));
  const kit = e.needs.map((n) => n.map((k) => (k === 'loop' ? 'A loop band' : k === 'anchor' ? 'somewhere to fix it' : ALL_EQUIPMENT.find((x) => x.id === k)?.name ?? HOUSE.find((x) => x.id === k)?.name ?? profile.gym.extra.find((x) => x.id === k)?.name ?? 'Your own kit')).map((x, i) => (i ? x.charAt(0).toLowerCase() + x.slice(1) : x)).join(' and '));
  const needs = kit.some((x) => !x) ? 'Nothing' : kit.slice(0, 3).map((x, i) => (i ? x.charAt(0).toLowerCase() + x.slice(1) : x)).join(', or ');
  const inside = !!active?.slots.some((l) => l.exercise === id), unit = counts(e).head;
  const fav = !!profile.prefs[id]?.fav;
  const begin = () => {
    if (inside) return go('/session');
    if (active) { addExercise(id); toast(`${e.name} added to your workout`); return; }
    startFree(where ?? 'gym', e.name, [use]); go('/session');
  };
  const facts: [string, string][] = [['Sets', String(use.sets)], [unit + (e.sides ? ', each side' : ''), `${use.lo}–${use.hi}`], ['Rest', `${use.rest} s`], ['Kit', needs]];
  return (
    <article className="px-4 pc:px-8 py-3 pc:py-5 max-w-6xl">
      <Pager kind="ex" id={id} all={all} fallback="/train/exercises" backTo="All exercises" nameOf={(x) => exercise(x).name} />
      <div className="flex items-start justify-between gap-3"><h1 className="h-page">{e.name}</h1><button className="icon-btn -mt-2 -mr-2" aria-pressed={fav} aria-label="Favourite" onClick={() => setPref(id, { fav: !fav || undefined })}><Star className={fav ? 'fill-yellow text-yellow' : ''} /></button></div>
      <p className="text-soft mt-1 mb-4">Works your {e.primary.map((m) => muscleName(m).toLowerCase()).join(' and ')}{e.secondary.length ? `, with help from ${e.secondary.map((m) => muscleName(m).toLowerCase()).join(', ')}` : ''}.</p>
      {avoided && <p className="mb-4">Left out until {niceDay(profile.avoid[id])} because it hurt. <button className="underline text-link min-h-11" onClick={() => { const { [id]: _x, ...rest } = profile.avoid; setProfile({ avoid: rest }); }}>Bring it back</button></p>}
      <div className="grid pc:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] gap-x-10 items-start">
        <div className="pc:sticky pc:top-5 min-w-0">
          <Trainer key={id} e={e} swipe={to} />
          <div className="grid grid-cols-2 gap-2 mt-3"><button className="btn btn-go" onClick={begin}>{inside ? 'Back to your workout' : active ? 'Add to workout' : 'Do it now'}</button><button className="btn" onClick={() => setDays(true)}><Plus size={18} aria-hidden="true" />Add to plan</button></div>
        </div>
        <div className="min-w-0 mt-6 pc:mt-0">
          <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1">{facts.map(([k, v]) => <div key={k} className="contents"><dt className="text-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>)}{!noPicture(e) && <><dt className="text-soft">Speed</dt><dd className="font-semibold">{tempoText(s)}</dd></>}</dl>
          {h.length > 0 ? <p className="mt-3">{adviceFor(id, use.lo, use.hi, active ?? undefined).why}</p> : e.kind !== 'time' && <p className="mt-3 text-soft">Pick something you could do for one to three more reps than you’re asked for.</p>}
          {e.note && <p className="mt-3">{e.note}</p>}
          <HowTo e={e} />
          <Mistakes key={`m${id}`} e={e} />
          <FeelIt e={e} />
          {rungs.length > 1 && <Section title="Easier and harder"><ol className="rows border-y border-line">{rungs.map((x) => { const r = exercise(x), me = x === id; return <li key={x}><button className="w-full text-left py-2 flex items-center gap-3 disabled:opacity-100" disabled={me} aria-current={me || undefined} onClick={() => openPage('ex', x)}><Thumb e={r} size={56} /><span className={me ? 'font-bold' : ''}>{r.name}{me && <span className="block text-soft font-normal">This one</span>}</span></button></li>; })}</ol></Section>}
          <Instead id={id} />
          {h.length > 0 && <Section title="Last times"><ExerciseChart id={id} /><ul className="rows">{h.slice(0, 5).map((x, i) => <li key={i} className="py-2"><span className="font-medium">{niceDay(x.day)}</span><span className="block text-soft">{working(x.log).map((q) => setText(q, profile.bands)).join(', ')}</span></li>)}</ul></Section>}
          <Yours e={e} />
          {videoLink(e.name)}
        </div>
      </div>
      {days && <DaySheet e={e} onClose={() => setDays(false)} />}
    </article>
  );
}
/** What works the same muscle, wherever you are. */
function Instead({ id }: { id: string }) {
  const { profile } = useStore(), today = dayKey(), e = exercise(id);
  const of = (p: Place, ok: (x: Exercise) => boolean) => alternatives(id, p, p === 'bands' ? { ...profile, hasAnchor: true } : profile, today).filter(ok).slice(0, 3);
  const rows: [string, Exercise[]][] = [['My gym', of('gym', (x) => x.kind !== 'band' && x.kind !== 'bodyweight')], ['With a band', of('mix', (x) => !!x.plusBand)], ['Bands', of('bands', (x) => x.kind === 'band')], ['No kit', of('none', () => true)]];
  if (!rows.some((r) => r[1].length)) return null;
  return (
    <Section title="Do this instead">
      <div className="rows border-y border-line">{rows.map(([t, l]) => <div key={t} className="grid grid-cols-[6rem_1fr] py-1"><span className="text-soft pt-2.5">{t}</span><div>{l.length ? l.map((x) => <button key={x.id} className="block min-h-11 text-left underline decoration-line underline-offset-4" onClick={() => openPage('ex', x.id)}>{x.name}</button>) : <span className="block py-2.5">Nothing works your {muscleName(e.primary[0]).toLowerCase()} the same way</span>}</div></div>)}</div>
    </Section>
  );
}
/** Notes and its own weight step, plus editing if you made it. */
function Yours({ e }: { e: Exercise }) {
  const { profile } = useStore(), p = profile.prefs[e.id] ?? {};
  const [edit, setEdit] = useState(false);
  return (
    <Section title="Your settings">
      <label className="block">Notes<input className="field mt-1" value={p.note ?? ''} placeholder="Seat on 4, narrow handle" maxLength={200} onChange={(x) => setPref(e.id, { note: x.target.value || undefined })} /></label>
      {e.kind === 'machine' && <label className="flex items-center justify-between gap-3 mt-3"><span>This one goes up by (kg)</span><NumField className="field !w-24" value={p.step} placeholder={`${profile.gym.machineStep}`} min={0.5} max={50} onChange={(v) => setPref(e.id, { step: v })} /></label>}
      <div className="flex flex-wrap gap-2 mt-3"><button className="chip" aria-pressed={!!p.hide} onClick={() => setPref(e.id, { hide: !p.hide || undefined })}>Never suggest it</button>{e.own && <button className="chip" onClick={() => setEdit(true)}><Pencil size={16} aria-hidden="true" />Edit exercise and muscles</button>}</div>
      {edit && <ExerciseForm id={e.id} onClose={() => setEdit(false)} onSaved={() => setEdit(false)} />}
    </Section>
  );
}
function DaySheet({ e, onClose }: { e: Exercise; onClose: () => void }) {
  const { profile } = useStore(), p = plan(profile.plan);
  const add = (dayId: string) => {
    const mine = ownPlan(p.id), was = structuredClone(mine), d = mine.list.find((x) => x.id === dayId)!;
    savePlan({ ...mine, list: mine.list.map((x) => (x.id === dayId ? { ...x, slots: [...x.slots, usualSlot(e.id)] } : x)) });
    onClose(); toast(`Added to ${d.name}`, () => savePlan(was));
  };
  return (
    <Sheet title="Add to which day?" onClose={onClose}>
      <p className="text-soft mb-2">{p.name}</p>
      <div className="rows border-y border-line">{p.list.map((d) => { const has = d.slots.some((x) => x.ex === e.id); return <button key={d.id} className="w-full text-left py-3" disabled={has} onClick={() => add(d.id)}><span className="block font-semibold">{d.name}</span><span className="block text-soft">{has ? 'Already in it' : d.slots.map((x) => exercise(x.ex).name).join(', ') || 'Nothing in it yet'}</span></button>; })}</div>
    </Sheet>
  );
}
