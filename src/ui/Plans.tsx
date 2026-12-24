import { counts } from '../core/amount';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { exercise } from '../core/exercises';
import { defaultSlot, estMinutes, isOwnPlan, plan, type Plan, type PlanDay, type PlanSlot } from '../core/plans';
import { MUSCLES, type Muscle } from '../core/types';
import { savePlan } from '../app/plans';
import { remove, restore, setProfile, uid, useStore } from '../app/store';
import { Page, Sheet, Stepper, toast } from './bits';
import { Thumb } from './Move';
import { PickSheet } from './Picker';

const move = <T,>(l: T[], i: number, by: number) => { const n = [...l], j = i + by; if (j < 0 || j >= n.length) return l; [n[i], n[j]] = [n[j], n[i]]; return n; };

/** Every change saves as you make it. */
export function PlanEditor({ id, go }: { id: string; go: (r: string) => void }) {
  const { profile } = useStore();
  const [adding, setAdding] = useState<number | null>(null);
  const [slot, setSlot] = useState<{ d: number; s: number } | null>(null);
  if (!isOwnPlan(id)) return <Page title="Plan"><p className="mb-4">That plan isn’t here any more.</p><button className="btn" onClick={() => go('/train/plan')}>Back to plans</button></Page>;
  const p = plan(id);
  const save = (x: Partial<Plan>) => savePlan({ ...p, ...x });
  const day = (i: number, f: (d: PlanDay) => PlanDay) => save({ list: p.list.map((d, k) => (k === i ? f(d) : d)) });
  const slotSave = (x: Partial<PlanSlot>) => slot && day(slot.d, (d) => ({ ...d, slots: d.slots.map((s, k) => (k === slot.s ? { ...s, ...x } : s)) }));
  const cur = slot ? p.list[slot.d]?.slots[slot.s] : undefined;
  const count = {} as Record<Muscle, number>;
  p.list.forEach((d) => d.slots.forEach((s) => exercise(s.ex).primary.forEach((m) => { count[m] = (count[m] ?? 0) + s.sets; })));
  const none = MUSCLES.filter((m) => ['chest', 'upperback', 'lats', 'shoulders', 'quads', 'hamstrings', 'glutes'].includes(m.id) && !count[m.id]);
  return (
    <Page title="Your plan" aside={<button className="btn btn-sm" onClick={() => go('/train/plan')}>Done</button>}>
      <div className="max-w-3xl grid gap-7">
        <label>Name<input className="field mt-1" value={p.name} maxLength={40} onChange={(e) => save({ name: e.target.value })} /></label>
        {p.list.map((d, i) => (
          <section key={d.id}>
            <div className="flex items-end gap-2">
              <label className="flex-1 min-w-0">Day {i + 1}<input className="field mt-1 font-semibold" value={d.name} maxLength={40} onChange={(e) => day(i, (x) => ({ ...x, name: e.target.value }))} /></label>
              <button className="icon-btn" disabled={!i} aria-label={`Move ${d.name} earlier`} onClick={() => save({ list: move(p.list, i, -1) })}><ArrowUp size={20} /></button>
              <button className="icon-btn" disabled={p.list.length < 2} aria-label={`Delete ${d.name}`} onClick={() => { const was = p.list; save({ list: was.filter((_, k) => k !== i) }); toast(`${d.name} deleted`, () => savePlan({ ...p, list: was })); }}><Trash2 size={20} /></button>
            </div>
            <ul className="rows border-y border-line mt-2">{d.slots.map((s, k) => { const e = exercise(s.ex); return (
              <li key={`${s.ex}${k}`} className="flex items-center gap-1">
                <button className="flex-1 min-w-0 flex items-center gap-3 py-2 text-left" onClick={() => setSlot({ d: i, s: k })}><Thumb e={e} size={56} /><span className="min-w-0"><span className="block font-medium">{e.name}</span><span className="block text-soft text-[0.9375rem]">{s.sets} × {s.lo}–{s.hi}{e.kind === 'time' ? ` ${counts(e).unit}` : ''}, {s.rest} s rest</span></span></button>
                <button className="icon-btn" disabled={!k} aria-label={`Move ${e.name} up`} onClick={() => day(i, (x) => ({ ...x, slots: move(x.slots, k, -1) }))}><ArrowUp size={19} /></button>
                <button className="icon-btn -ml-2" disabled={k === d.slots.length - 1} aria-label={`Move ${e.name} down`} onClick={() => day(i, (x) => ({ ...x, slots: move(x.slots, k, 1) }))}><ArrowDown size={19} /></button>
              </li>); })}{!d.slots.length && <li className="py-3 text-soft">Nothing in this day yet.</li>}</ul>
            <div className="flex items-center justify-between gap-3 mt-2"><button className="btn btn-sm" onClick={() => setAdding(i)}><Plus size={18} aria-hidden="true" />Add an exercise</button>{d.slots.length > 0 && <span className="text-soft">About {estMinutes(d.slots)} min</span>}</div>
          </section>))}
        <button className="btn" onClick={() => save({ list: [...p.list, { id: uid(), name: `Day ${p.list.length + 1}`, slots: [] }] })}><Plus size={18} aria-hidden="true" />Add a day</button>
        {none.length > 0 && p.list.some((d) => d.slots.length) && <p className="text-soft">Nothing in this plan mainly works your {none.map((m) => m.name.toLowerCase()).join(', ')}. That’s fine if it’s on purpose.</p>}
        <button className="btn btn-bad justify-self-start" onClick={() => { const was = profile.plan; remove(p.id); if (was === p.id) setProfile({ plan: 'full3' }); go('/train/plan'); toast(`${p.name} deleted. Your workouts are kept`, () => { restore(p.id); setProfile({ plan: was }); }); }}>Delete this plan</button>
      </div>
      {adding !== null && <PickSheet title={`Add to ${p.list[adding].name}`} exclude={p.list[adding].slots.map((s) => s.ex)} onClose={() => setAdding(null)} onPick={(ex) => { day(adding, (d) => ({ ...d, slots: [...d.slots, defaultSlot(exercise(ex))] })); toast(`${exercise(ex).name} added`); }} />}
      {slot && cur && <Sheet title={exercise(cur.ex).name} onClose={() => setSlot(null)}>
        <SlotFields s={cur} unit={counts(exercise(cur.ex)).unit} onChange={slotSave} />
        <button className="btn btn-bad w-full mt-5" onClick={() => { const was = p.list; day(slot.d, (d) => ({ ...d, slots: d.slots.filter((_, k) => k !== slot.s) })); setSlot(null); toast(`${exercise(cur.ex).name} removed`, () => savePlan({ ...p, list: was })); }}>Take it out</button>
      </Sheet>}
    </Page>
  );
}
export function SlotFields({ s, unit: u, onChange, sets = true }: { s: Pick<PlanSlot, 'lo' | 'hi' | 'rest'> & { sets?: number }; unit: string; onChange: (x: Partial<PlanSlot>) => void; sets?: boolean }) {
  const st = u === 'reps' ? 1 : 5;
  const Row = ({ name, v, k, by, min }: { name: string; v: number; k: 'sets' | 'lo' | 'hi' | 'rest'; by: number; min: number }) => {
    const put = (n: number | undefined) => { if (n === undefined || n < min) return; onChange(k === 'lo' ? { lo: n, hi: Math.max(n, s.hi) } : k === 'hi' ? { hi: n, lo: Math.min(n, s.lo) } : { [k]: n }); };
    return <div className="grid grid-cols-[1fr_11rem] items-center gap-3"><span>{name}</span><Stepper label={name} value={v} onChange={put} down={() => put(v - by)} up={() => put(v + by)} /></div>;
  };
  return <div className="grid gap-3">{sets && Row({ name: 'Sets', v: s.sets ?? 1, k: 'sets', by: 1, min: 1 })}{Row({ name: `Fewest ${u}`, v: s.lo, k: 'lo', by: st, min: 1 })}{Row({ name: `Most ${u}`, v: s.hi, k: 'hi', by: st, min: 1 })}{Row({ name: 'Rest (seconds)', v: s.rest, k: 'rest', by: 15, min: 0 })}</div>;
}
