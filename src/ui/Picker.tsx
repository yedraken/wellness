import { kitFilters, searchRank, usesKit } from '../core/search';
import { Plus, Search, Star } from 'lucide-react';
import { useState } from 'react';
import { ALL_EQUIPMENT, kitName } from '../core/equipment';
import { allExercises, exercise } from '../core/exercises';
import { guessFrom, sameName, type Guess } from '../core/guess';
import { moveFor, noPicture } from '../core/moves';
import { canDo, hidden } from '../core/swap';
import { MUSCLES, muscleName, PATTERNS, type Exercise, type LoadKind, type Muscle, type Pattern, type Place } from '../core/types';
import { put, remove, restore, uid, useStore } from '../app/store';
import { Choice, Sheet, Switch, toast } from './bits';
import { Stage, Thumb } from './Move';
import { MusclePick } from './Muscles';

export const KIND_NAMES: Record<LoadKind, string> = { barbell: 'Bar', dumbbell: 'Dumbbells or kettlebells', machine: 'Machine, cable or any other weight', band: 'Loop band', bodyweight: 'Bodyweight', time: 'Timed' };

/** What the library was showing, so coming back from an exercise's page puts you where you were. */
const kept = { q: '', kit: '', m: '' as Muscle | '', mine: true, n: 30 };

/** Search box, muscle filter and the list, shared by the library and the "add an exercise" sheet. */
export function ExerciseList({ place, exclude = [], onPick, first, keep }: { place?: Place; exclude?: string[]; onPick: (id: string, all: string[]) => void; first?: Muscle; keep?: boolean }) {
  const { profile, sessions } = useStore();
  const [q, setQ] = useState(keep ? kept.q : ''); const [m, setM] = useState<Muscle | ''>(first ?? (keep ? kept.m : '')); const [mine, setMine] = useState(keep ? kept.mine : true); const [n, setN] = useState(keep ? kept.n : 30);
  const [kit, setKit] = useState(keep ? kept.kit : '');
  if (keep) Object.assign(kept, { q, m, mine, n, kit });
  const [make, setMake] = useState(false);
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const used = new Map<string, number>(); sessions.slice(0, 40).forEach((s) => s.slots.forEach((l) => used.set(l.exercise, (used.get(l.exercise) ?? 0) + 1)));
  const rank = (e: Exercise) => (profile.prefs[e.id]?.fav ? 1000 : 0) + (e.own ? 200 : 0) + Math.min(100, (used.get(e.id) ?? 0) * 5) + (m && e.primary[0] === m ? 3 : 0);
  const fits = (e: Exercise) => (place ? canDo(e, place, profile) : (['gym', 'bands', 'none', 'body', 'lazy', 'mix'] as Place[]).some((p) => canDo(e, p, profile)));
  const results = allExercises().filter((e) => !exclude.includes(e.id) && (!m || e.primary.includes(m)) && usesKit(e, kit))
    .map((e) => ({ e, match: searchRank(e, q, profile.gym) })).filter((r) => r.match >= 0);
  const list = results.filter(({ e }) => !mine || (fits(e) && !hidden(e.id, profile)))
    .sort((a, b) => b.match - a.match || rank(b.e) - rank(a.e) || a.e.name.localeCompare(b.e.name)).map(({ e }) => e);
  const omitted = results.length - list.length;
  return (
    <div>
      <div className="grid grid-cols-2 pc:grid-cols-[1fr_11rem_11rem] gap-2 mb-2">
        <label className="relative col-span-2 pc:col-span-1"><span className="sr-only">Search exercises</span><Search className="absolute left-3 top-3 text-soft" aria-hidden="true" /><input className="field !pl-11" type="search" placeholder="Search exercises" value={q} onChange={(e) => { setQ(e.target.value); setN(30); }} /></label>
        <select className="field" aria-label="Muscle" value={m} onChange={(e) => { setM(e.target.value as Muscle | ''); setN(30); }}><option value="">Every muscle</option>{MUSCLES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <select className="field min-w-0" aria-label="Filter by kit" value={kit} onChange={(e) => { setKit(e.target.value); setN(30); }}><option value="">All equipment</option>{kitFilters.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
      </div>
      <div className="flex flex-wrap items-center gap-2 mb-1"><button type="button" className="chip" aria-pressed={mine} onClick={() => setMine(!mine)}>Only what I can do</button><button type="button" className="chip" onClick={() => setMake(true)}><Plus size={17} aria-hidden="true" />Make your own</button><span className="text-soft">{list.length} exercise{list.length === 1 ? '' : 's'}</span></div>
      {omitted > 0 && (q.trim() || kit) && <button type="button" className="text-link text-left min-h-11" onClick={() => setMine(false)}>Show {omitted} more hidden by your kit or preferences</button>}
      <div className="rows">{list.slice(0, n).map((e) => <button key={e.id} type="button" className="w-full min-h-16 py-2 text-left flex items-center gap-3" onClick={() => onPick(e.id, list.map((x) => x.id))}><Thumb e={e} /><span className="flex-1 min-w-0"><span className="block font-semibold">{e.name}{profile.prefs[e.id]?.fav && <Star size={15} className="inline ml-1.5 -mt-1 fill-current" aria-label="Favourite" />}</span><span className="block text-soft text-[0.9375rem]">{e.primary.map(muscleName).join(', ')}{e.own ? ', yours' : ''}</span></span></button>)}</div>
      {list.length > n && <button type="button" className="btn w-full mt-3" onClick={() => setN(n + 40)}>Show more</button>}
      {q.trim().length > 2 && !list.some((e) => e.name.toLowerCase() === words.join(' ')) && <button type="button" className={`btn w-full mt-3 ${list.length ? '' : 'btn-go'}`} onClick={() => setMake(true)}><Plus size={18} aria-hidden="true" />Add “{q.trim()}” as your own</button>}
      {!results.length && <p className="py-4">Nothing in the app matches{mine ? '. Try turning off “Only what I can do”, or add it yourself' : ', so add it yourself'}. It’ll count towards your muscles like anything else.</p>}
      {make && <ExerciseForm name={q} muscle={m || undefined} onClose={() => setMake(false)} onSaved={(id) => { setMake(false); onPick(id, [id]); }} />}
    </div>
  );
}
export function PickSheet({ title, onClose, ...p }: { title: string; onClose: () => void; place?: Place; exclude?: string[]; onPick: (id: string) => void; first?: Muscle }) {
  return <Sheet title={title} onClose={onClose}><ExerciseList {...p} /></Sheet>;
}

const strip = ({ like: _l, ...g }: Guess) => g;
/** Make an exercise, or change one you made. */
export function ExerciseForm({ id, name = '', muscle, onClose, onSaved }: { id?: string; name?: string; muscle?: Muscle; onClose: () => void; onSaved: (id: string) => void }) {
  const { profile } = useStore();
  const fresh = (n: string): Exercise => { const g = guessFrom(n); return { id: uid(), name: n, needs: [[]], cues: [], own: true, ...(g ? strip(g) : { pattern: 'other', primary: [], secondary: [], kind: 'machine' }), ...(muscle && !g ? { primary: [muscle] } : {}) }; };
  const [d, setD] = useState<Exercise>(() => (id ? { ...exercise(id) } : fresh(name)));
  // Fills itself in from the name until you change something by hand.
  const [mine, setMine] = useState(!!id);
  const set = (x: Partial<Exercise>) => { setMine(true); setD({ ...d, ...x }); };
  const rename = (n: string) => setD(mine ? { ...d, name: n } : { ...fresh(n), id: d.id });
  const guess = mine ? null : guessFrom(d.name), twin = id ? undefined : sameName(d.name);
  const need = d.needs[0]?.filter((x) => x !== 'loop') ?? [], kit = [...profile.gym.extra, ...ALL_EQUIPMENT];
  const save = () => {
    if (!d.name.trim()) { toast('Give it a name'); return; }
    if (!d.primary.length) { toast('Tap at least one main muscle'); return; }
    const x: Exercise = { ...d, name: d.name.trim(), own: true, secondary: d.secondary.filter((m) => !d.primary.includes(m)), needs: [[...need, ...(d.kind === 'band' ? ['loop'] : [])]], also: d.also?.trim() || undefined, cues: d.cues.map((c) => c.trim()).filter(Boolean), lazy: !need.length && !d.loaded && (d.kind === 'bodyweight' || d.kind === 'time' || d.kind === 'band') };
    put(x.id, 'exercise', x);
    toast(id ? 'Saved' : `${x.name} added`);
    onSaved(x.id);
  };
  return (
    <Sheet title={id ? 'Change this exercise' : 'Make your own'} onClose={onClose}>
      <div className="grid gap-5">
        <label>Name<input className="field mt-1" value={d.name} maxLength={60} autoFocus={!id} onChange={(e) => rename(e.target.value)} /></label>
        {twin && <p className="-mt-3">{twin.name} is already in the app. <button type="button" className="underline text-link min-h-11" onClick={() => onSaved(twin.id)}>Use that one</button></p>}
        <fieldset><legend className="font-medium">What did it work?</legend>{guess && !twin && <p className="mb-1">Filled in from {guess.like ? `“${guess.like}”` : 'the name'}. Change anything that’s wrong.</p>}<MusclePick main={d.primary} help={d.secondary} onChange={(x) => set({ primary: x.main, secondary: x.help })} />
          <label className="block mt-3">Anything else it hit<input className="field mt-1" value={d.also ?? ''} maxLength={80} placeholder="Neck, shins, hip flexors" onChange={(e) => set({ also: e.target.value })} /></label></fieldset>
        <div><p className="font-medium mb-2">What do you count?</p><Choice label="What do you count?" value={d.kind !== 'time' ? 'reps' : d.far ? 'm' : 'secs'} onChange={(v) => set(v === 'reps' ? { kind: d.kind === 'time' ? (d.loaded ? 'machine' : 'bodyweight') : d.kind, far: undefined, loaded: undefined } : { kind: 'time', far: v === 'm' || undefined, loaded: d.kind === 'time' ? d.loaded : d.kind !== 'bodyweight' || undefined })} options={[{ id: 'reps', name: 'Reps' }, { id: 'secs', name: 'Seconds' }, { id: 'm', name: 'Metres' }]} />
          {d.kind === 'time' ? <label className="flex items-center justify-between gap-3 mt-3">I use a weight for it<Switch label="I use a weight for it" on={!!d.loaded} onChange={(v) => set({ loaded: v || undefined })} /></label>
            : <label className="block mt-3">What you lift<select className="field mt-1" value={d.kind} onChange={(e) => set({ kind: e.target.value as LoadKind })}>{(Object.keys(KIND_NAMES) as LoadKind[]).filter((k) => k !== 'time').map((k) => <option key={k} value={k}>{KIND_NAMES[k]}</option>)}</select></label>}</div>
        <div><label>Which movement is it most like?<select className="field mt-1" value={d.pattern} onChange={(e) => set({ pattern: e.target.value as Pattern, move: undefined })}>{PATTERNS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          {noPicture(d) ? <p className="text-soft mt-2">The body map will be its picture.</p> : <div className="max-w-60 mt-2"><Stage e={{ ...d, primary: d.primary.length ? d.primary : ['chest'] }} label={`Picture for ${d.name || 'your exercise'}: ${moveFor(d)}`} /></div>}</div>
        <div><label>Kit it needs, if any<select className="field mt-1" value="" onChange={(e) => e.target.value && set({ needs: [[...need, e.target.value]] })}><option value="">{need.length ? 'Add another' : 'Nothing'}</option>{kit.filter((k) => !need.includes(k.id)).map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select></label>
          {need.length > 0 && <div className="flex flex-wrap gap-2 mt-2">{need.map((x) => <button key={x} type="button" className="chip" aria-pressed="true" aria-label={`Remove ${kitName(x, profile.gym)}`} onClick={() => set({ needs: [need.filter((y) => y !== x)] })}>{kitName(x, profile.gym)} ×</button>)}</div>}</div>
        <label className="flex items-center justify-between gap-3">Reps are for each side<Switch label="Reps are for each side" on={!!d.sides} onChange={(v) => set({ sides: v || undefined })} /></label>
        <label>How you do it, one point on each line<textarea className="field mt-1 !min-h-20 py-2" value={d.cues.join('\n')} placeholder="Optional" onChange={(e) => set({ cues: e.target.value.split('\n') })} /></label>
        <div className="grid gap-2"><button type="button" className="btn btn-go" onClick={save}>{id ? 'Save changes' : 'Add exercise'}</button>
          {id && <button type="button" className="btn btn-bad" onClick={() => { remove(id); onClose(); toast(`${d.name} deleted. Past workouts keep it`, () => restore(id)); }}>Delete exercise</button>}</div>
      </div>
    </Sheet>
  );
}
