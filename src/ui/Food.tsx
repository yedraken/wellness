import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { addDays, dayKey, niceDay } from '../core/dates';
import { dayFood } from '../core/needs';
import { addFood, dropTotal, type NewFood } from '../app/food';
import { put, remove, restore, setProfile, useStore } from '../app/store';
import { Choice, NumField, Page, toast } from './bits';
import { NeedsPanel } from './Needs';
import { addWater } from './Today';

export function Food({ go }: { go: (r: string) => void }) {
  const st = useStore(), today = dayKey();
  const [day, setDay] = useState(today);
  const f = st.get('fuel', `fuel:${day}`), byMeals = st.profile.fuelMode === 'meals', foods = st.list('meal').filter((m) => m.day === day);
  // One figure for each day, whichever way it was logged, so changing how you log never hides what you've already put in.
  const all = dayFood(st.list('fuel'), st.list('meal')), eaten = all.get(day), kcal = eaten?.kcal, protein = eaten?.protein, summed = foods.reduce((a, m) => a + m.kcal, 0);
  // Typing over a day that was added up from foods starts from those figures, so changing one number doesn't lose the other.
  const setFuel = (x: { kcal?: number; protein?: number }) => put(`fuel:${day}`, 'fuel', { ...(eaten?.from === 'foods' ? { kcal, protein } : f), day, ...x });
  const water = st.list('water').filter((w) => w.day === day);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, -i)).map((d) => ({ d, kcal: all.get(d)?.kcal, protein: all.get(d)?.protein }));
  const logged = days.filter((d) => d.kcal);
  return (
    <Page title="Food and water">
      <div className="grid pc:grid-cols-2 gap-x-10 gap-y-7 items-start">
        <section>
          <div className="flex items-center justify-between mb-3"><button className="btn btn-sm" onClick={() => setDay(addDays(day, -1))}>Earlier</button><h2 className="h-sec">{niceDay(day)}</h2><button className="btn btn-sm" disabled={day >= today} onClick={() => setDay(addDays(day, 1))}>Later</button></div>
          <div className="max-w-md mb-4"><Choice label="How you log food" value={st.profile.fuelMode} onChange={(fuelMode) => setProfile({ fuelMode })} options={[{ id: 'total', name: 'Day total' }, { id: 'meals', name: 'Each food' }]} /></div>
          {byMeals && eaten?.from === 'total' && <p className="panel mb-4">{foods.length ? <>You typed in a total of <b>{kcal ?? 0} kcal</b> for this day, so that’s what counts. The foods below add up to {summed}. <button className="underline text-link min-h-11" onClick={() => toast('Using the foods', dropTotal(day))}>Use the foods instead</button></> : <>You logged this day as a total: <b>{kcal ?? 0} kcal{protein !== undefined ? `, ${protein} g of protein` : ''}</b>. It still counts, and anything you add goes on top.</>}</p>}
          {byMeals ? <Meals day={day} /> : <><p className="mb-3">{eaten?.from === 'foods' ? <>Added up from the {foods.length} food{foods.length === 1 ? '' : 's'} you logged. Type a number here only if you want to replace that with a total.</> : 'Copy the two numbers over from your food app.'}</p>
            <div className="grid grid-cols-2 gap-3"><label>Calories<NumField key={`k${day}`} className="field mt-1 num text-[1.25rem]" value={eaten?.from === 'foods' ? undefined : f?.kcal} max={20000} onChange={(k) => setFuel({ kcal: k })} placeholder={eaten?.from === 'foods' ? String(summed) : 'kcal'} /></label><label>Protein (g)<NumField key={`p${day}`} className="field mt-1 num text-[1.25rem]" value={eaten?.from === 'foods' ? undefined : f?.protein} max={1000} onChange={(p) => setFuel({ protein: p })} placeholder={eaten?.from === 'foods' && protein ? String(protein) : 'g'} /></label></div></>}
          <div className="grid gap-4 mt-5"><Meter name="Calories" v={kcal} of={st.profile.kcalTarget} unit="kcal" /><Meter name="Protein" v={protein} of={st.profile.proteinTarget} unit="g" /></div>
          <details className="mt-4"><summary className="min-h-11 flex items-center text-link">{st.profile.kcalTarget || st.profile.proteinTarget ? 'Change' : 'Set'} your daily targets</summary><p className="text-soft mb-3">Use the ones from your food app, or leave them empty.</p><div className="grid grid-cols-2 gap-3 pb-2"><label>Calories<NumField className="field mt-1" value={st.profile.kcalTarget} onChange={(v) => setProfile({ kcalTarget: v })} /></label><label>Protein (g)<NumField className="field mt-1" value={st.profile.proteinTarget} onChange={(v) => setProfile({ proteinTarget: v })} /></label></div></details>
        </section>
        <div className="grid gap-7">
          <NeedsPanel go={go} />
          <section><h2 className="h-sec mb-2">Water</h2><Meter name="" v={water.reduce((a, w) => a + w.ml, 0)} of={st.profile.waterTarget} unit="ml" />
            {day === today && <div className="grid grid-cols-3 gap-2 mt-3">{[250, 500, 750].map((n) => <button key={n} className="btn btn-sm" onClick={() => addWater(n)}>{n} ml</button>)}</div>}
            {water.length > 0 && <button className="btn btn-quiet btn-sm mt-1 -ml-3" onClick={() => { const w = [...water].sort((a, b) => b.updatedAt - a.updatedAt)[0]; remove(w.id); toast(`Removed ${w.ml} ml`, () => restore(w.id)); }}>Remove the last one</button>}
            <label className="flex items-center justify-between gap-3 mt-2">Daily target (ml)<NumField className="field !w-28" value={st.profile.waterTarget} min={250} max={10000} onChange={(v) => v && setProfile({ waterTarget: v })} /></label></section>
          <section><h2 className="h-sec">Last seven days</h2>{logged.length > 1 && <p className="text-soft">Averaging {Math.round(logged.reduce((a, d) => a + d.kcal!, 0) / logged.length)} kcal over {logged.length} logged days.</p>}
            <table className="w-full mt-2"><thead><tr className="text-soft text-left"><th className="font-normal py-1">Day</th><th className="font-normal text-right">Calories</th><th className="font-normal text-right">Protein</th></tr></thead><tbody>{days.map((d) => <tr key={d.d} className="border-t border-line"><th className="font-normal text-left py-2">{niceDay(d.d)}</th><td className="text-right">{d.kcal ?? '–'}</td><td className="text-right">{d.protein !== undefined ? `${d.protein} g` : '–'}</td></tr>)}</tbody></table></section>
        </div>
      </div>
    </Page>
  );
}
function Meter({ name, v, of, unit }: { name: string; v?: number; of?: number; unit: string }) {
  return <div><div className="flex justify-between"><span className="font-medium">{name}</span><span><span className="num">{v ?? 0}</span><span className="text-soft"> {of ? `of ${of} ` : ''}{unit}</span></span></div>{of ? <div className="h-3 rounded-full bg-sunk mt-1.5 overflow-hidden"><div className="h-full rounded-full bg-link" style={{ width: `${Math.min(100, ((v ?? 0) / of) * 100)}%` }} /></div> : null}</div>;
}
function Meals({ day }: { day: string }) {
  const { list } = useStore();
  const all = list('meal'), mine = all.filter((m) => m.day === day).sort((a, b) => a.updatedAt - b.updatedAt);
  const [name, setName] = useState(''); const [kcal, setKcal] = useState<number>(); const [protein, setProtein] = useState<number>();
  const recent = [...new Map([...all].sort((a, b) => a.updatedAt - b.updatedAt).map((m) => [m.name.toLowerCase(), m])).values()].reverse().filter((m) => !mine.some((x) => x.name === m.name)).slice(0, 8);
  const add = (m: NewFood) => toast(`Added ${m.name}`, addFood(day, { name: m.name, kcal: m.kcal, protein: m.protein }));
  return (
    <div>
      <ul className="rows border-y border-line">{mine.map((m) => <li key={m.id} className="flex items-center gap-2"><span className="flex-1 font-medium py-3">{m.name}</span><span className="text-soft">{m.kcal} kcal{m.protein ? `, ${m.protein} g` : ''}</span><button className="icon-btn" aria-label={`Remove ${m.name}`} onClick={() => { remove(m.id); toast(`Removed ${m.name}`, () => restore(m.id)); }}><Trash2 size={19} /></button></li>)}{!mine.length && <li className="py-3 text-soft">Nothing logged yet.</li>}</ul>
      <form className="grid gap-3 mt-4" onSubmit={(e) => { e.preventDefault(); if (!name.trim() || kcal === undefined) { toast('Add a name and the calories'); return; } add({ name: name.trim(), kcal, protein }); setName(''); setKcal(undefined); setProtein(undefined); }}>
        <label>Food<input className="field mt-1" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /></label>
        <div className="grid grid-cols-2 gap-3"><label>Calories<NumField className="field mt-1" value={kcal} onChange={setKcal} /></label><label>Protein (g), optional<NumField className="field mt-1" value={protein} onChange={setProtein} /></label></div>
        <button className="btn btn-go">Add food</button></form>
      {recent.length > 0 && <div className="mt-4"><p className="text-soft mb-2">Add again</p><div className="flex flex-wrap gap-2">{recent.map((m) => <button key={m.id} className="chip" onClick={() => add(m)}>{m.name}, {m.kcal}</button>)}</div></div>}
    </div>
  );
}
