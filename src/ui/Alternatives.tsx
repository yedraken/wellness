import { Search } from 'lucide-react';
import { useState } from 'react';
import { dayKey } from '../core/dates';
import { exercise } from '../core/exercises';
import { isPack } from '../core/loads';
import { alternatives, withoutStation } from '../core/swap';
import { muscleName, type Exercise, type Place } from '../core/types';
import { useStore } from '../app/store';
import { Choice, Sheet } from './bits';
import { Thumb } from './Move';
import { ExerciseList } from './Picker';

const kit = (e: Exercise) => `${e.kind === 'band' ? 'Loop band' : isPack(e) ? 'Rucksack' : e.needs[0]?.includes('bottles') ? 'Bottles' : e.kind === 'bodyweight' ? 'Bodyweight' : e.kind === 'time' ? (e.far || e.loaded ? 'Carry' : 'Hold') : e.own ? 'Yours' : e.kind === 'machine' ? 'Machine or cable' : e.kind === 'dumbbell' ? 'Dumbbells' : 'Bar'}${e.plusBand ? ' and a band' : ''}`;
export function AltRow({ e, onPick }: { e: Exercise; onPick: () => void }) {
  return <button type="button" className="w-full text-left min-h-16 py-2 flex items-center gap-3" onClick={onPick}><Thumb e={e} size={52} /><span className="flex-1 min-w-0"><span className="block font-semibold">{e.name}</span><span className="block text-soft text-[0.9375rem]">{kit(e)}. {e.primary.map((m, i) => (i ? muscleName(m).toLowerCase() : muscleName(m))).join(', ')}</span></span></button>;
}
const FIRST = 6;
/** Everything that works the same muscles, closest first, and a way to choose anything at all. */
export function Alternatives({ id, place, used, onPick, busy = false }: { busy?: boolean; id: string; place: Place; used: string[]; onPick: (id: string) => void }) {
  const { profile } = useStore(), [n, setN] = useState(FIRST), [own, setOwn] = useState(false), [bandsToo, setBands] = useState(false);
  const o = exercise(id), today = dayKey(), all = alternatives(id, place, busy && (place === 'gym' || place === 'mix') ? withoutStation(o, profile) : profile, today, used), names = o.primary.map((m) => muscleName(m).toLowerCase()).join(', ').replace(/, ([^,]+)$/, ' or $1');
  // Bands sit at the bottom of a gym list, so they get a button of their own.
  const main = place === 'gym' ? all.filter((e) => e.kind !== 'band') : all, bands = place === 'gym' ? alternatives(id, 'bands', profile, today, used).filter((e) => e.kind === 'band') : [];
  if (own) return <div><button type="button" className="btn btn-quiet btn-sm -ml-3 mb-1" onClick={() => setOwn(false)}>Back to suggestions</button><ExerciseList place={place} exclude={[...used, id]} first={o.primary[0]} onPick={onPick} /></div>;
  return (
    <div>
      <button type="button" className="btn w-full mb-3" onClick={() => setOwn(true)}><Search size={18} aria-hidden="true" />Choose my own</button>
      {main.length > 0 ? <p className="text-soft">{main.length} that work{main.length === 1 ? 's' : ''} your {names}, closest match first.</p> : <p>Nothing else here works your {names}. Choose your own, or skip it and it’ll be back next time.</p>}
      <div className="rows">{[...main.slice(0, n), ...(bandsToo ? bands : [])].map((e) => <AltRow key={e.id} e={e} onPick={() => onPick(e.id)} />)}</div>
      {main.length > n && <button type="button" className="btn w-full mt-2" onClick={() => setN(n + 12)}>Show more</button>}
      {bands.length > 0 && !bandsToo && <button type="button" className="btn btn-quiet mt-2" onClick={() => { setN(main.length); setBands(true); }}>Show band versions too</button>}
    </div>
  );
}
/** Swapping something before you've started: in today's workout, or in one you're building. */
export function SwapReady({ id, place, used, always, onPick, onClose }: { id: string; place: Place; used: string[]; /** Whether to offer making it permanent. */ always?: boolean; onPick: (id: string, always: boolean) => void; onClose: () => void }) {
  const [keep, setKeep] = useState(false), e = exercise(id);
  return (
    <Sheet title={`Swap ${e.name}`} onClose={onClose}>
      {always && <div className="mb-3"><Choice label="How long for" value={keep ? 1 : 0} onChange={(v) => setKeep(!!v)} options={[{ id: 0, name: 'Just today' }, { id: 1, name: 'From now on' }]} />{keep && <p className="text-soft mt-2">You won’t be given it again, and your plan uses what you pick instead. You can undo that in Settings.</p>}</div>}
      <Alternatives id={id} place={place} used={used} onPick={(x) => onPick(x, keep)} />
    </Sheet>
  );
}
