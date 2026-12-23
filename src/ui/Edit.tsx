import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { at, dayKey } from '../core/dates';
import { exercise } from '../core/exercises';
import { bandKey, bandLabel, bandLadder } from '../core/loads';
import { sessionName } from '../core/plans';
import { PLACES, type Session, type SetLog, type SlotLog } from '../core/types';
import { usualSlot } from '../app/session';
import { put, uid, useStore } from '../app/store';
import { Choice, NumField, Page, toast } from './bits';
import { Thumb } from './Move';
import { PickSheet } from './Picker';

const hhmm = (t: number) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
/** Fix a workout you've finished, or add one you forgot to log. Nothing changes until you save. */
export function EditWorkout({ id, go }: { id: string; go: (r: string) => void }) {
  const st = useStore(), was = id === 'new' ? undefined : st.get('session', id);
  const [d, setD] = useState<Session | null>(() => (id === 'new' ? { day: dayKey(), start: at(dayKey(), '18:00').getTime(), end: at(dayKey(), '18:45').getTime(), status: 'done', plan: '', planDay: '', name: '', place: 'gym', energy: 2, slots: [], lastTouch: Date.now() } : was ? structuredClone(was) : null));
  const [adding, setAdding] = useState(false);
  if (!d) return <Page title="Edit workout"><p className="mb-4">That workout isn’t here any more.</p><button className="btn" onClick={() => go('/train/history')}>Back to history</button></Page>;
  const set = (x: Partial<Session>) => setD({ ...d, ...x });
  const slot = (i: number, f: (l: SlotLog) => SlotLog) => set({ slots: d.slots.map((l, k) => (k === i ? f(l) : l)) });
  const one = (i: number, n: number, x: Partial<SetLog>) => slot(i, (l) => ({ ...l, sets: l.sets.map((s, k) => (k === n ? { ...s, ...x } : s)) }));
  const mins = Math.max(1, Math.round(((d.end ?? d.start) - d.start) / 60_000));
  const when = (day: string, time: string, m = mins) => { const start = at(day, time).getTime(); set({ day, start, end: start + m * 60_000 }); };
  const save = () => {
    const slots = d.slots.map((l) => { const e = exercise(l.exercise); return { ...l, sets: l.sets.filter((s) => (e.kind === 'time' ? s.secs : s.reps)).map((s) => ({ ...s, done: true })) }; }).filter((l) => l.sets.length);
    if (!slots.length) { toast('Add at least one set with reps'); return; }
    if (d.start > Date.now() + 60_000) { toast('That’s in the future'); return; }
    const key = id === 'new' ? uid() : id, { id: _i, updatedAt: _u, ...data } = d as Session & { id?: string; updatedAt?: number };
    put(key, 'session', { ...data, name: data.name?.trim() || (data.plan ? sessionName(data) : 'Workout'), slots, status: 'done' });
    toast('Workout saved', was ? () => put(key, 'session', was) : undefined);
    go('/train/history');
  };
  return (
    <Page title={id === 'new' ? 'Add a past workout' : 'Edit workout'} aside={<button className="btn btn-go btn-sm" onClick={save}>Save</button>}>
      <div className="max-w-2xl grid gap-6 pb-4">
        <label>Name<input className="field mt-1" value={d.name ?? (d.plan ? sessionName(d) : '')} placeholder="Workout" maxLength={40} onChange={(e) => set({ name: e.target.value })} /></label>
        <div className="grid grid-cols-3 gap-2"><label className="col-span-3 pc:col-span-1">Day<input className="field mt-1" type="date" value={d.day} max={dayKey()} onChange={(e) => e.target.value && when(e.target.value, hhmm(d.start))} /></label><label className="col-span-2 pc:col-span-1">Started<input className="field mt-1" type="time" value={hhmm(d.start)} onChange={(e) => e.target.value && when(d.day, e.target.value)} /></label><label>Minutes<NumField className="field mt-1" value={mins} min={1} max={600} onChange={(v) => v && when(d.day, hhmm(d.start), v)} /></label></div>
        <Choice label="Where" value={d.place} onChange={(place) => set({ place })} options={PLACES.map((p) => ({ id: p.id, name: p.name }))} />
        {d.slots.map((l, i) => { const e = exercise(l.exercise), t = e.kind === 'time', w = ['barbell', 'dumbbell', 'machine'].includes(e.kind); return (
          <section key={i}>
            <div className="flex items-center gap-3 mb-2"><Thumb e={e} size={56} /><h2 className="h-sec flex-1 min-w-0">{e.name}</h2><button className="icon-btn" aria-label={`Remove ${e.name}`} onClick={() => { const old = d.slots; set({ slots: old.filter((_, k) => k !== i) }); toast(`${e.name} removed`, () => setD((x) => x && { ...x, slots: old })); }}><Trash2 size={20} /></button></div>
            <div className="grid gap-2">{l.sets.map((s, n) => (
              <div key={n} className="grid grid-cols-[1.5rem_minmax(0,1fr)_minmax(0,1fr)_3rem] gap-2 items-center">
                <span className="num text-soft text-center">{n + 1}</span>
                {w ? <label className="flex items-center gap-1.5"><NumField className="field" label={`${e.name} set ${n + 1} weight`} value={s.kg} max={1000} onChange={(kg) => one(i, n, { kg })} /><span className="text-soft">kg</span></label>
                  : e.kind === 'band' ? <select className="field" aria-label={`${e.name} set ${n + 1} band`} value={bandKey(s.band)} onChange={(x) => one(i, n, { band: bandLadder(st.profile.bands).find((b) => bandKey(b) === x.target.value) })}><option value="">Which band?</option>{bandLadder(st.profile.bands).map((b) => <option key={bandKey(b)} value={bandKey(b)}>{bandLabel(b, st.profile.bands)}</option>)}</select>
                    : <span className="text-soft">{t ? 'Held for' : 'Bodyweight'}</span>}
                <label className="flex items-center gap-1.5"><NumField className="field" label={`${e.name} set ${n + 1} ${t ? 'seconds' : 'reps'}`} value={t ? s.secs : s.reps} max={5000} onChange={(v) => one(i, n, t ? { secs: v } : { reps: v })} /><span className="text-soft">{t ? 's' : 'reps'}</span></label>
                <button className="icon-btn" aria-label={`Remove set ${n + 1} of ${e.name}`} onClick={() => slot(i, (x) => ({ ...x, sets: x.sets.filter((_, k) => k !== n) }))}><Trash2 size={18} /></button>
              </div>))}</div>
            <button className="btn btn-sm mt-2" onClick={() => slot(i, (x) => ({ ...x, sets: [...x.sets, { ...(x.sets[x.sets.length - 1] ?? {}), done: true, rir: undefined }] }))}>Add a set</button>
          </section>); })}
        <button className="btn" onClick={() => setAdding(true)}><Plus size={18} aria-hidden="true" />Add an exercise</button>
        <label>Notes<textarea className="field mt-1 !min-h-20 py-2" value={d.note ?? ''} maxLength={2000} onChange={(e) => set({ note: e.target.value || undefined })} /></label>
      </div>
      <div className="border-t border-line py-4 flex gap-2 max-w-2xl"><button className="btn" onClick={() => go('/train/history')}>Cancel</button><button className="btn btn-go flex-1" onClick={save}>Save workout</button></div>
      {adding && <PickSheet title="Add an exercise" onClose={() => setAdding(false)} onPick={(ex) => { const u = usualSlot(ex); set({ slots: [...d.slots, { slot: ex, exercise: ex, lo: u.lo, hi: u.hi, rest: u.rest, sets: Array.from({ length: u.sets }, () => ({ done: true })) }] }); setAdding(false); }} />}
    </Page>
  );
}
