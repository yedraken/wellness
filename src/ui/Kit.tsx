import { Check, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ALL_EQUIPMENT, EQUIPMENT, GYM_PRESETS, HOUSE, HOUSE_USUAL } from '../core/equipment';
import { allExercises } from '../core/exercises';
import { canDo } from '../core/swap';
import type { Place, Profile } from '../core/types';
import { addGym, removeGym, setGym, switchGym } from '../app/gyms';
import { setProfile, uid, useStore } from '../app/store';
import { Choice, NumField, Switch, toast } from './bits';

export const kitSummary = (missing: number) => (missing === 0 ? 'Has everything' : `${ALL_EQUIPMENT.length - missing} of ${ALL_EQUIPMENT.length} kinds of kit`);

/** One line saying what a workout will be built from. */
export function kitLine(place: Place, p: Profile): string {
  const house = HOUSE.filter((h) => (p.house ?? HOUSE_USUAL).includes(h.id)).map((h) => ({ pack: 'a rucksack', table: 'a table', chair: 'a chair', bottles: 'bottles', pullupbar: 'a pull-up bar' })[h.id]!);
  const bands = p.bands.length ? `${p.bands.length} band${p.bands.length === 1 ? '' : 's'}${p.hasAnchor ? ' and an anchor' : ''}` : 'no bands yet', gym = p.gymName || 'My gym';
  return place === 'gym' ? gym : place === 'mix' ? `${gym}, with ${bands}` : place === 'bands' ? [bands, ...house].join(', ') : place === 'body' ? 'Only your body, and a bit of floor' : place === 'none' ? (house.length ? `Your body, ${house.join(', ')}` : 'Only your body') : 'Nothing to set up';
}
/** What's in the house, and how strong you are without weights. */
export function HomeKit() {
  const { profile } = useStore(), have = profile.house ?? HOUSE_USUAL, lv = profile.level ?? 2;
  return (
    <div className="grid gap-5">
      <fieldset><legend className="font-semibold">What’s in the house?</legend><p className="text-soft mb-2">These turn a floor workout into a proper one. Untick anything you haven’t got.</p>
        <ul className="rows border-y border-line">{HOUSE.map((h) => <li key={h.id}><label className="flex items-center justify-between gap-4 py-2.5"><span><span className="font-medium block">{h.name}</span><span className="text-soft text-[0.9375rem]">{h.about}</span></span><Switch label={h.name} on={have.includes(h.id)} onChange={(v) => setProfile({ house: v ? [...have, h.id] : have.filter((x) => x !== h.id) })} /></label></li>)}</ul></fieldset>
      <div><p className="font-semibold mb-2">How many good push-ups can you do?</p><Choice label="How many good push-ups can you do?" value={lv} onChange={(level) => setProfile({ level })} options={[{ id: 1, name: 'Under 8' }, { id: 2, name: '8 to 25' }, { id: 3, name: 'Over 25' }]} /><p className="text-soft text-[0.9375rem] mt-2">Decides how hard the bodyweight versions start. They get harder as you do.</p></div>
    </div>
  );
}

/** Which gym you're using. Each one keeps its own kit, dumbbells and plates. */
export function GymSwitch() {
  const { profile } = useStore();
  const [adding, setAdding] = useState(false); const [name, setName] = useState('');
  return (
    <section>
      <label className="block">Name of this gym<input className="field mt-1" value={profile.gymName} maxLength={40} onChange={(e) => setProfile({ gymName: e.target.value })} /></label>
      {profile.gyms.length > 0 && <ul className="rows border-y border-line mt-3">{profile.gyms.map((g) => <li key={g.id} className="flex items-center gap-2 py-2"><span className="flex-1 min-w-0"><span className="block font-medium truncate">{g.name || 'Unnamed gym'}</span><span className="text-soft text-[0.9375rem]">{kitSummary(g.gym.missing.length)}</span></span><button type="button" className="btn btn-sm" onClick={() => { switchGym(g.id); toast(`Now using ${g.name}`); }}>Use this one</button><button type="button" className="icon-btn" aria-label={`Remove ${g.name}`} onClick={() => { const undo = removeGym(g.id); toast(`${g.name} removed`, undo); }}><Trash2 size={19} /></button></li>)}</ul>}
      {adding ? <form className="flex gap-2 mt-3" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; addGym(name.trim()); setName(''); setAdding(false); toast(`Now using ${name.trim()}. It starts with everything`); }}><input className="field" autoFocus aria-label="Name of the new gym" placeholder="Hotel, work gym, home" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /><button className="btn">Add</button></form>
        : <button type="button" className="btn btn-quiet btn-sm -ml-3 mt-1" onClick={() => setAdding(true)}>Add another gym</button>}
    </section>
  );
}

export function KitPicker() {
  const { profile } = useStore(), g = profile.gym;
  const [own, setOwn] = useState(''), [q, setQ] = useState(''), hit = (n: string) => n.toLowerCase().includes(q.trim().toLowerCase());
  const has = (id: string) => !g.missing.includes(id);
  const flip = (id: string) => setGym({ missing: has(id) ? [...g.missing, id] : g.missing.filter((x) => x !== id) });
  const can = allExercises().filter((e) => e.kind !== 'band' && canDo(e, 'gym', profile)).length, all = allExercises().filter((e) => e.kind !== 'band' && canDo(e, 'gym', { ...profile, gym: { ...g, missing: [] } })).length;
  const same = (m: string[]) => m.length === g.missing.length && m.every((x) => g.missing.includes(x));
  return (
    <div className="grid gap-5">
      <div>
        <p className="mb-3">Everything’s ticked to start with. Tap what your gym <b>doesn’t</b> have, or start from nothing and tap what it does.</p>
        <div className="flex flex-wrap gap-2">{GYM_PRESETS.map((p) => <button key={p.id} type="button" className="chip" aria-pressed={same(p.missing)} onClick={() => setGym({ missing: p.missing })}>{p.name}</button>)}</div>
        <p className="mt-3" aria-live="polite"><span className="num">{can}</span> of {all} gym exercises fit your kit.</p>
      </div>
      <label><span className="sr-only">Find a piece of kit</span><input className="field" type="search" placeholder="Find a piece of kit" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} /></label>
      {EQUIPMENT.filter((x) => !q.trim() || x.items.some((i) => hit(i.name))).map((x) => {
        const n = x.items.filter((i) => has(i.id)).length;
        return (
          <fieldset key={x.group} className="min-w-0"><legend className="w-full flex items-center justify-between gap-3 mb-1"><span className="font-semibold">{x.group}</span><button type="button" className="btn btn-quiet btn-sm -mr-3" onClick={() => setGym({ missing: n ? [...new Set([...g.missing, ...x.items.map((i) => i.id)])] : g.missing.filter((m) => !x.items.some((i) => i.id === m)) })}>{n ? 'Has none' : 'Has all'}</button></legend>
            <div className="flex flex-wrap gap-2">{x.items.filter((i) => !q.trim() || hit(i.name)).map((i) => <button key={i.id} type="button" className="chip" aria-pressed={has(i.id)} onClick={() => flip(i.id)}>{has(i.id) && <Check size={16} aria-hidden="true" />}{i.name}</button>)}</div></fieldset>
        );
      })}
      <fieldset className="min-w-0"><legend className="font-semibold mb-1">Something else</legend><p className="text-soft mb-2">Add it here, then use it in exercises you make yourself.</p>
        {g.extra.length > 0 && <ul className="flex flex-wrap gap-2 mb-2">{g.extra.map((x) => <li key={x.id}><button type="button" className="chip" aria-pressed="true" aria-label={`Remove ${x.name}`} onClick={() => { const was = g.extra; setGym({ extra: was.filter((y) => y.id !== x.id) }); toast(`${x.name} removed`, () => setGym({ extra: was })); }}>{x.name}<Trash2 size={15} aria-hidden="true" /></button></li>)}</ul>}
        <div className="flex gap-2"><input className="field" aria-label="Name of the kit" value={own} maxLength={40} placeholder="Atlas stones" onChange={(e) => setOwn(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (own.trim()) { setGym({ extra: [...g.extra, { id: uid(), name: own.trim() }] }); setOwn(''); } } }} /><button type="button" className="btn" disabled={!own.trim()} onClick={() => { setGym({ extra: [...g.extra, { id: uid(), name: own.trim() }] }); setOwn(''); }}>Add</button></div></fieldset>
      {has('dumbbells') && <fieldset><legend className="font-semibold">Dumbbells (kg each)</legend><div className="grid grid-cols-3 gap-2 mt-2"><label className="text-soft">Lightest<NumField className="field mt-1 text-ink" value={g.dbMin} min={0.5} max={50} onChange={(v) => v && setGym({ dbMin: v })} /></label><label className="text-soft">Heaviest<NumField className="field mt-1 text-ink" value={g.dbMax} min={1} max={120} onChange={(v) => v && setGym({ dbMax: v })} /></label><label className="text-soft">Go up by<NumField className="field mt-1 text-ink" value={g.dbStep} min={0.5} max={10} onChange={(v) => v && setGym({ dbStep: v })} /></label></div></fieldset>}
      {(has('barbell') || has('smith')) && <fieldset><legend className="font-semibold mb-2">Plates your gym has in pairs (kg)</legend><div className="flex flex-wrap gap-2">{[25, 20, 15, 10, 5, 2.5, 1.25, 0.5].map((p) => <button key={p} type="button" className="chip num" aria-pressed={g.plates.includes(p)} onClick={() => setGym({ plates: g.plates.includes(p) ? g.plates.filter((x) => x !== p) : [...g.plates, p].sort((a, b) => b - a) })}>{p}</button>)}</div>
        <label className="flex items-center justify-between gap-3 mt-3"><span>The bar weighs (kg)</span><NumField className="field !w-24" value={g.barKg} min={5} max={40} onChange={(v) => v && setGym({ barKg: v })} /></label></fieldset>}
      <label className="flex items-center justify-between gap-3"><span>Machines and cables go up by (kg)<span className="block text-soft text-[0.9375rem]">You can set a different step for any one exercise</span></span><NumField className="field !w-24" value={g.machineStep} min={0.5} max={20} onChange={(v) => v && setGym({ machineStep: v })} /></label>
    </div>
  );
}
