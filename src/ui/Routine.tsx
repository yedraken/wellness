import { ArrowDown, ArrowUp, Check, Copy, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BREATHS, MEDITATIONS, mindName, ownBreath } from '../core/breath';
import { chainMins, kindOf, KINDS, type ChainStep } from '../core/chain';
import { clock } from '../core/dates';
import { BREAK_MIXES, FOCUS_MIXES, mixName, sameMix, SCENES } from '../core/sounds';
import { ROUTINES } from '../core/stretch';
import { ambient, play, setMix, stop } from '../app/ambient';
import { guardReady, useGuard } from '../app/guard';
import { chains, findChain, saveChain, write, type OwnChain } from '../app/mind';
import { isOn } from '../app/notifier';
import { bell, buzz, keepAwake, wakeSound } from '../app/sound';
import { getStudy, quit, start as startStudy } from '../app/study';
import { remove, restore, useStore } from '../app/store';
import { PlateTimer } from './art';
import { DayPicker, NumField, Page, Sheet, Switch, toast } from './bits';
import { Player as Session } from './Breathe';
import { Back } from './Plan';
import { Time } from './Reminders';
import { useNow } from './Session';
import { Player as Stretching } from './Stretch';
import { Running, useStudy } from './Study';

type Go = (r: string) => void;
const what = (s: ChainStep) => (s.kind === 'breathe' || s.kind === 'meditate' ? mindName(s.ref ?? '') : s.kind === 'stretch' ? ROUTINES.find((r) => r.id === s.ref)?.name ?? 'Stretching' : s.kind === 'focus' ? [s.mix && Object.keys(s.mix).length ? mixName(s.mix) : 'No sound', s.deep ? 'distractions held back' : ''].filter(Boolean).join(', ') : s.note ?? kindOf(s.kind).about);
export function Routines({ go }: { go: Go }) {
  useStore();
  const all = chains(), mine = all.filter((c) => c.own), ours = all.filter((c) => !c.own);
  const row = (c: OwnChain) => <li key={c.id}><button className="w-full text-left py-3 flex justify-between gap-4" onClick={() => go(`/routine/${c.id}`)}><span className="min-w-0"><span className="h-sec block">{c.name}</span><span className="block text-soft">{c.about ?? c.steps.map((s) => s.name ?? kindOf(s.kind).name).join(', ')}</span>{c.at?.on && <span className="block text-[0.9375rem]">Reminds you at {c.at.time}</span>}</span><span className="text-soft shrink-0">{chainMins(c)} min</span></button></li>;
  return <Page title="Routines" back={<Back to="/mind" name="Mind" go={go} />}><div className="max-w-2xl"><p className="mb-5">Press start once and it takes you through the lot: breathing, a study block with your music on, a stretch, a few minutes to write down what stuck.</p>
    {mine.length > 0 && <><h2 className="h-sec mb-1">Yours</h2><ul className="rows border-y border-line mb-7">{mine.map(row)}</ul></>}
    <h2 className="h-sec mb-1">Ready made</h2><ul className="rows border-y border-line">{ours.map(row)}</ul>
    <button className="btn mt-4" onClick={() => go(`/routine/${saveChain({ id: '', name: 'My routine', steps: [{ kind: 'breathe', mins: 2, ref: 'even' }, { kind: 'focus', mins: 25 }] })}?edit=1`)}><Plus size={18} aria-hidden="true" />Build your own</button></div></Page>;
}
export function RoutinePage({ id, go, edit }: { id?: string; go: Go; edit?: boolean }) {
  useStore();
  const c = findChain(id), [run, setRun] = useState(false);
  // Editing one of ours makes a copy first, and the address has to follow it or a reload would go back to the original.
  useEffect(() => { if (edit && c && !c.own) location.replace(`#/routine/${saveChain({ ...c, made: Date.now() })}?edit=1`); }, [edit, c?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!c) return <div className="p-6"><p className="mb-4">That routine isn’t here any more.</p><button className="btn btn-go" onClick={() => go('/routines')}>See the others</button></div>;
  if (run) return <Run c={c} go={go} onStop={() => setRun(false)} />;
  if (edit && c.own) return <Editor c={c} go={go} />;
  return (
    <Page title={c.name} back={<Back to="/routines" name="Routines" go={go} />}>
      <div className="max-w-2xl">{c.about && <p className="mb-4">{c.about}.</p>}
        <ol className="rows border-y border-line">{c.steps.map((s, i) => <li key={i} className="py-3 flex justify-between gap-4"><span className="min-w-0"><span className="block font-semibold">{s.name ?? kindOf(s.kind).name}</span><span className="block text-soft">{what(s)}</span></span><span className="num shrink-0">{s.mins} min</span></li>)}</ol>
        <p className="flex justify-between py-3 font-semibold"><span>In all</span><span className="num">{chainMins(c)} minutes</span></p>
        <div className="grid gap-2"><button className="btn btn-go" disabled={!c.steps.length} onClick={() => { const s = getStudy(); if (s && (s.phase === 'focus' || s.phase === 'break')) { toast('Finish the study block you’ve got going first'); return; } if (s) quit(); wakeSound(); setRun(true); scrollTo(0, 0); }}><Play size={18} aria-hidden="true" />Start</button><button className="btn" onClick={() => go(`/routine/${c.id}?edit=1`)}>{c.own ? <><Pencil size={17} aria-hidden="true" />Change it</> : <><Copy size={17} aria-hidden="true" />Make your own copy</>}</button></div>
        {c.at?.on && <p className="text-soft mt-4">Reminds you at {c.at.time}, {c.at.days.length === 7 ? 'every day' : `${c.at.days.length} day${c.at.days.length === 1 ? '' : 's'} a week`}.{isOn() ? '' : ' Reminders are off on this device, though.'}</p>}</div></Page>
  );
}
function Editor({ c, go }: { c: OwnChain; go: Go }) {
  const st = useStore(), [adding, setAdding] = useState(false), own = st.list('breath'), mixes = st.list('mix');
  const save = (x: Partial<OwnChain>) => saveChain({ ...c, ...x }), step = (i: number, x: Partial<ChainStep>) => save({ steps: c.steps.map((s, k) => (k === i ? { ...s, ...x } : s)) }), at = c.at ?? { on: false, time: '16:00', days: [1, 2, 3, 4, 5] };
  const move = (i: number, by: 1 | -1) => { const l = [...c.steps], j = i + by; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; save({ steps: l }); };
  const sounds = [...mixes, ...FOCUS_MIXES, ...SCENES.map((s) => ({ name: s.name, mix: s.mix })), ...BREAK_MIXES];
  return (
    <Page title="Your routine" aside={<button className="btn btn-sm btn-go" onClick={() => go(`/routine/${c.id}`)}>Done</button>}>
      <div className="max-w-2xl grid gap-6">
        <label>Name<input className="field mt-1" value={c.name} maxLength={40} onChange={(e) => save({ name: e.target.value })} /></label>
        <ul className="grid gap-3">{c.steps.map((s, i) => { const k = kindOf(s.kind); return (
          <li key={i} className="panel grid gap-3"><div className="flex items-center gap-1"><span className="flex-1 min-w-0"><span className="block font-semibold">{k.name}</span></span><button className="icon-btn !size-10" aria-label={`Move ${k.name} up`} disabled={!i} onClick={() => move(i, -1)}><ArrowUp size={18} /></button><button className="icon-btn !size-10" aria-label={`Move ${k.name} down`} disabled={i === c.steps.length - 1} onClick={() => move(i, 1)}><ArrowDown size={18} /></button><button className="icon-btn !size-10" aria-label={`Take out ${k.name}`} onClick={() => { const was = c.steps; save({ steps: was.filter((_, n) => n !== i) }); toast('Taken out', () => save({ steps: was })); }}><Trash2 size={18} /></button></div>
            <div className="grid grid-cols-[1fr_6rem] gap-3"><label className="text-soft text-[0.9375rem]">Call it<input className="field mt-1 text-ink" value={s.name ?? ''} placeholder={k.name} maxLength={40} onChange={(e) => step(i, { name: e.target.value || undefined })} /></label><label className="text-soft text-[0.9375rem]">Minutes<NumField className="field mt-1 text-ink" value={s.mins} min={1} max={180} onChange={(v) => v && step(i, { mins: Math.round(v) })} /></label></div>
            {s.kind === 'breathe' && <label className="text-soft text-[0.9375rem]">Which one<select className="field mt-1 text-ink" value={s.ref} onChange={(e) => step(i, { ref: e.target.value })}>{BREATHS.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}{own.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>}
            {s.kind === 'meditate' && <label className="text-soft text-[0.9375rem]">Which one<select className="field mt-1 text-ink" value={s.ref} onChange={(e) => step(i, { ref: e.target.value, mins: MEDITATIONS.find((m) => m.id === e.target.value)?.mins[0] ?? s.mins })}>{MEDITATIONS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>}
            {s.kind === 'stretch' && <label className="text-soft text-[0.9375rem]">Which one<select className="field mt-1 text-ink" value={s.ref} onChange={(e) => step(i, { ref: e.target.value })}>{ROUTINES.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}
            {s.kind === 'focus' && <><label className="text-soft text-[0.9375rem]">Sound<select className="field mt-1 text-ink" value={s.mix && Object.keys(s.mix).length ? sounds.findIndex((m) => sameMix(m.mix, s.mix!)) : -1} onChange={(e) => step(i, { mix: Number(e.target.value) < 0 ? {} : sounds[Number(e.target.value)].mix })}><option value={-1}>No sound</option>{sounds.map((m, n) => <option key={`${n}${m.name}`} value={n}>{m.name}</option>)}</select></label><label className="flex items-center justify-between gap-4"><span>Hold back distractions<span className="block text-soft text-[0.9375rem]">Uses deep focus, if it’s set up on this device</span></span><Switch label="Hold back distractions" on={!!s.deep} onChange={(deep) => step(i, { deep })} /></label></>}
            {['recall', 'move', 'write', 'rest'].includes(s.kind) && <label className="text-soft text-[0.9375rem]">What it says<input className="field mt-1 text-ink" value={s.note ?? ''} maxLength={160} placeholder={k.note ?? k.about} onChange={(e) => step(i, { note: e.target.value || undefined })} /></label>}</li>); })}</ul>
        {!c.steps.length && <p className="text-soft">Empty. Add the first thing.</p>}
        <button className="btn" onClick={() => setAdding(true)}><Plus size={18} aria-hidden="true" />Add a step</button>
        <p className="flex justify-between font-semibold"><span>In all</span><span className="num">{chainMins(c)} minutes</span></p>
        <section className="border-t border-line pt-4"><label className="flex items-center justify-between gap-4"><span className="font-medium">Remind me to do it</span><Switch label="Remind me to do it" on={at.on} onChange={(on) => { save({ at: { ...at, on } }); if (on && !isOn()) toast('Reminders are off on this device. Turn them on under Reminders'); }} /></label>{at.on && <div className="mt-3 grid gap-3"><Time label="Remind me at" value={at.time} onChange={(time) => save({ at: { ...at, time } })} /><DayPicker label="Reminder days" days={at.days} onChange={(days) => (days.length ? save({ at: { ...at, days } }) : toast('Keep at least one day'))} /></div>}</section>
        <button className="btn btn-bad justify-self-start" onClick={() => { remove(c.id); go('/routines'); toast(`${c.name} deleted`, () => restore(c.id)); }}>Delete this routine</button>
      </div>
      {adding && <Sheet title="Add a step" onClose={() => setAdding(false)}><div className="rows">{KINDS.map((k) => <button key={k.id} className="w-full text-left py-3" onClick={() => { save({ steps: [...c.steps, { kind: k.id, mins: k.mins, ...(k.ref ? { ref: k.ref } : {}), ...(k.note ? { note: k.note } : {}) }] }); setAdding(false); }}><span className="block font-semibold">{k.name}</span><span className="block text-soft">{k.about}</span></button>)}</div></Sheet>}
    </Page>
  );
}

/** Takes you through it. Each step is the real thing: the real study timer, the real breathing screen, so it all gets logged as usual. */
function Run({ c, go, onStop }: { c: OwnChain; go: Go; onStop: () => void }) {
  const st = useStore(), [i, setI] = useState(0), [over, setOver] = useState(false), s = c.steps[i], own = s?.ref ? st.get('breath', s.ref) : undefined;
  const next = () => { if (i + 1 >= c.steps.length) setOver(true); else { setI(i + 1); scrollTo(0, 0); } };
  useEffect(() => { keepAwake(true); return () => { keepAwake(false); if (getStudy()?.chain) quit(); }; }, []);
  if (over) return <div className="floor min-h-full"><div className="max-w-xl mx-auto px-4 py-10 grid gap-6"><h1 className="h-page">That’s the lot</h1><p className="text-soft">{c.name}, {c.steps.length} step{c.steps.length === 1 ? '' : 's'}, about {chainMins(c)} minutes. It’s all been logged.</p><button className="btn btn-go" onClick={() => go('/mind')}>Done</button></div></div>;
  const b = s.kind === 'breathe' ? BREATHS.find((x) => x.id === s.ref) ?? (own ? ownBreath(s.ref!, own.name, own.secs, own.mins) : BREATHS[2]) : undefined, m = s.kind === 'meditate' ? MEDITATIONS.find((x) => x.id === s.ref) ?? MEDITATIONS[0] : undefined, items = s.kind === 'stretch' ? ROUTINES.find((r) => r.id === s.ref)?.items ?? ROUTINES[1].items : [];
  return (
    <div className="floor min-h-full flex flex-col"><div className="max-w-xl w-full mx-auto px-4 pt-4"><div className="flex items-center justify-between gap-3"><p className="text-soft truncate">{c.name}, {i + 1} of {c.steps.length}</p><button className="btn btn-quiet btn-sm -mr-3 shrink-0" onClick={() => { if (getStudy()?.chain) quit(); onStop(); }}>Stop</button></div>
      <ol className="flex gap-1 mt-1" aria-label="Steps">{c.steps.map((x, k) => <li key={k} className="h-1.5 rounded-full" style={{ flex: Math.max(2, x.mins), background: k < i ? '#f2b807' : k === i ? '#e9edef' : '#465057' }}><span className="sr-only">{x.name ?? kindOf(x.kind).name}{k < i ? ', done' : k === i ? ', now' : ''}</span></li>)}</ol></div>
      <div className="flex-1 [&>*]:min-h-0" key={i}>{b || m ? <Session b={b} m={m} go={go} routine={{ mins: s.mins, onDone: next }} />
        : s.kind === 'focus' || s.kind === 'recall' ? <Block s={s} go={go} onDone={next} /> : s.kind === 'stretch' ? <Stretching name={s.name ?? 'Stretching'} items={items} go={go} onStop={next} onDone={next} /> : <Pause_ s={s} onDone={next} />}</div>
      <p className="max-w-xl w-full mx-auto px-4 pb-5 text-soft text-center">{c.steps[i + 1] ? `Next: ${c.steps[i + 1].name ?? kindOf(c.steps[i + 1].kind).name}, ${c.steps[i + 1].mins} min` : 'Last one'}</p></div>
  );
}
function Block({ s, go, onDone }: { s: ChainStep; go: Go; onDone: () => void }) {
  const r = useStudy(), g = useGuard(), began = useRef(false), done = useRef(false);
  useEffect(() => { if (began.current) return; began.current = true; if (s.kind === 'focus') setMix('study', s.mix ?? {}); startStudy({ task: s.name ?? kindOf(s.kind).name, mins: s.mins, level: s.deep && guardReady(g) ? 'deep' : 'quiet', away: false, chain: true }); if (s.kind === 'recall' && ambient().on && ambient().slot === 'study') stop(2); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (began.current && r && r.phase !== 'focus' && !done.current) { done.current = true; quit(); onDone(); } }, [r?.phase]); // eslint-disable-line react-hooks/exhaustive-deps
  return r?.phase === 'focus' ? <>{s.kind === 'recall' && <p className="max-w-xl mx-auto px-4 pt-5 text-center">{s.note ?? kindOf('recall').about}</p>}<Running go={go} /></> : null;
}
/** Moving, resting or writing: a clock, and a line saying what it's for. */
function Pause_({ s, onDone }: { s: ChainStep; onDone: () => void }) {
  const [ends] = useState(() => Date.now() + s.mins * 60_000), now = useNow(500), left = Math.max(0, (ends - now) / 1000), [text, setText] = useState(''), fired = useRef(false);
  const go = (rang: boolean) => { if (fired.current) return; fired.current = true; if (ambient().on && ambient().slot === 'break') stop(3); if (text.trim()) write('free', text); if (rang) { bell(); buzz([120, 80, 120]); } onDone(); };
  useEffect(() => { if (s.kind === 'rest' && Object.keys(ambient().mixes.break).length) play('break', 5); return () => { if (ambient().on && ambient().slot === 'break') stop(3); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Writing isn't cut off: the clock's a guide, and it waits for you.
  useEffect(() => { if (left <= 0 && s.kind !== 'write') go(true); });
  return <div className="max-w-xl mx-auto px-4 py-6 grid gap-5"><h1 className="h-page text-center">{s.name ?? kindOf(s.kind).name}</h1><p className="text-center text-[1.125rem] max-w-[36ch] mx-auto">{s.note ?? kindOf(s.kind).note ?? kindOf(s.kind).about}</p>
    {s.kind === 'write' ? <><label><span className="sr-only">Write here</span><textarea className="field !min-h-40 py-2" autoFocus value={text} maxLength={20000} onChange={(e) => setText(e.target.value)} /></label><p className="text-soft text-center num">{left > 0 ? `${clock(Math.ceil(left))} left, but take as long as you like` : 'Take as long as you like'}</p></> : <PlateTimer left={left / (s.mins * 60)} colour="#1E8A4C" big={clock(Math.ceil(left))} label={`${Math.ceil(left / 60)} minutes left`} />}
    <button className={`btn ${s.kind === 'write' ? 'btn-go' : ''}`} onClick={() => go(false)}>{s.kind === 'write' ? <><Check size={18} aria-hidden="true" />{text.trim() ? 'Save and carry on' : 'Carry on'}</> : 'Next'}</button></div>;
}
