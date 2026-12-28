import { useState } from 'react';
import { applyMind, applyPreset, PRESETS, presetOf, type NotifySettings, type NotifyType } from '../core/notify';
import { GEAR, GOALS } from '../core/loosen';
import { DEFAULT_TABLE } from '../core/revise';
import type { Profile } from '../core/types';
import { addSubject, dropSubject } from '../app/mind';
import { gear, startGoal } from '../app/stretch';
import { turnOn } from '../app/notifier';
import { canNotify, isAndroid, isDesktop, isPreview } from '../app/platform';
import { setNotify, setProfile, startSample, useStore } from '../app/store';
import { WeekBar } from './art';
import { Choice, DayPicker, NumField, Sheet, toast } from './bits';
import { Tag } from './Plan';
import { TightPicker } from './Stretch';
import { Dot, Time } from './Reminders';
import { daysFor } from '../core/plans';
import { HomeKit, KitPicker } from './Kit';
import { BandEditor, Sync } from './Settings';
import { PlanList } from './Train';

type Main = NonNullable<Profile['main']>;
const MAINS: { id: Main; name: string; about: string }[] = [
  { id: 'train', name: 'Training', about: 'Workouts built from whatever kit you’ve got' }, { id: 'flex', name: 'Getting more flexible', about: 'Loosen what’s tight, or work towards something like the splits' },
  { id: 'study', name: 'Studying and focus', about: 'Blocks, subjects, exams, and keeping distractions out' }, { id: 'food', name: 'Eating better', about: 'Calories, protein and water, against your own targets' },
];
/** Points the reminders at what you came for. Someone here to revise doesn't need telling it's leg day. */
function tune(main: Main, n: NotifySettings): NotifySettings {
  if (main === 'train') return n;
  const types = { ...n.types }, set = (l: NotifyType[], on: boolean) => l.forEach((t) => { types[t] = { ...types[t], on }; });
  set(['workout', 'prep', 'nudge', 'week', 'comeback', 'recovery', 'ready'], false);
  if (main === 'flex') set(['stretch'], true);
  if (main === 'food') set(['food', 'weigh'], true);
  const out = { ...n, types };
  return main === 'study' ? { ...applyMind('light', out), types: { ...applyMind('light', out).types, study: { ...types.study, on: true } } } : out;
}
export function Setup() {
  const { profile, notify } = useStore();
  const [step, setStep] = useState(0), [join, setJoin] = useState(false), main = profile.main ?? 'train';
  const finish = async (ask: boolean) => { if (ask) { const p = await turnOn(); if (p !== 'granted') toast('Reminders are off. You can turn them on later'); } setNotify(tune(main, notify)); setProfile({ main, setupDone: true }); };
  const next = () => { setStep(step + 1); window.scrollTo(0, 0); };
  if (step === 0) return (
    <div className="floor flecked min-h-dvh grid place-items-center p-6"><div className="w-full max-w-lg grid gap-7">
      <WeekBar done={2} target={3} />
      <div><h1 className="wide text-[2.25rem]">Train with the kit you’ve got. Study without the noise.</h1><p className="text-soft mt-3 text-[1.0625rem]">Workouts, stretching, focus, sleep and food in one place. No account, and nothing leaves your devices.</p></div>
      <div className="grid gap-2"><button className="btn btn-go" onClick={next}>Set it up</button><button className="btn" onClick={() => startSample()}>Look round with sample data</button>{!isPreview && <button className="btn btn-quiet" onClick={() => setJoin(true)}>I already use it on another device</button>}</div>
      {join && <Sheet title="Bring everything across" onClose={() => setJoin(false)}><p className="mb-4">Connect to the same sync file and your workouts, plan and settings come over. If you haven’t set up sync yet, do that first on the device you already use, under Settings.</p><Sync joining /></Sheet>}
    </div></div>
  );
  const when: Record<Main, [NotifyType, string]> = { train: ['workout', 'When do you usually train?'], flex: ['stretch', 'When’s a good time to stretch?'], study: ['study', 'When do you usually study?'], food: ['food', 'When should we ask about food?'] }, [kind, ask] = when[main];
  const middle: Record<Main, { t: string; b: React.ReactNode }[]> = { train: [
    { t: 'What’s in your gym?', b: <KitPicker /> },
    { t: 'Pick a plan', b: <><PlanList value={profile.plan} onPick={(p) => setProfile({ plan: p.id, trainDays: daysFor(p, profile.trainDays) })} /><p className="font-medium mt-5 mb-2">Which days suit you?</p><DayPicker label="Training days" days={profile.trainDays} onChange={(d) => d.length && setProfile({ trainDays: d })} /></> },
    { t: 'What have you got at home?', b: <div className="grid gap-7"><HomeKit /><section><h2 className="h-sec mb-1">Loop bands</h2><BandEditor /></section></div> },
  ], flex: [{ t: 'Where do you feel tight?', b: <FlexStep /> }], study: [{ t: 'What are you studying?', b: <StudyStep /> }], food: [{ t: 'What are you aiming for?', b: <FoodStep /> }] };
  const steps = [
    { t: 'What brings you here?', b: <><div className="rows border-y border-line" role="radiogroup" aria-label="What brings you here?">{MAINS.map((m) => <button key={m.id} role="radio" aria-checked={main === m.id} className="w-full py-3.5 text-left flex items-center gap-3" onClick={() => setProfile({ main: m.id })}><Dot on={main === m.id} /><span><span className="block font-semibold">{m.name}</span><span className="text-soft">{m.about}</span></span></button>)}</div><p className="text-soft mt-4">You get all of it whichever you choose. This decides what we set up now and what’s at the top of the first screen.</p></> },
    ...middle[main],
    { t: 'Reminders', b: <><div className="rows border-y border-line" role="radiogroup" aria-label="How many reminders">{PRESETS.map((p) => <button key={p.id} role="radio" aria-checked={presetOf(notify) === p.id} className="w-full py-3 text-left flex items-center gap-3" onClick={() => setNotify(applyPreset(p.id, notify))}><Dot on={presetOf(notify) === p.id} /><span><span className="block font-semibold">{p.name}</span><span className="text-soft">{p.about}</span></span></button>)}</div>
      <label className="flex items-center justify-between gap-3 mt-5"><span className="font-medium">{ask}</span><Time label={ask} value={notify.types[kind].time!} onChange={(time) => setNotify({ ...notify, types: { ...notify.types, [kind]: { ...notify.types[kind], time } } })} /></label>
      <p className="text-soft mt-4">{!canNotify ? 'This preview can’t send reminders. The installed app can.' : isAndroid ? 'Your phone will ask for permission next.' : isDesktop ? 'They arrive while Wellness is running, even with its window closed.' : 'In a browser they arrive while Wellness is open. The Windows and Android apps send them any time.'} You can change every one later.</p></> },
  ];
  const s = steps[step - 1], last = step === steps.length;
  return (
    <div className="min-h-dvh flex flex-col"><div className="floor h-[var(--safe-area-inset-top,env(safe-area-inset-top,0px))]" /><div className="flex-1 w-full max-w-2xl mx-auto px-4 pt-6 pb-8">
      <p className="text-soft">Step {step} of {steps.length}</p><h1 className="h-page mb-5" key={step}>{s.t}</h1>{s.b}</div>
      <div className="sticky bottom-0 bg-ground border-t border-line"><div className="max-w-2xl mx-auto p-4 pb-[calc(1rem+var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))] flex gap-2"><button className="btn" onClick={() => setStep(step - 1)}>Back</button>
        {last && canNotify ? <><button className="btn" onClick={() => void finish(false)}>Not now</button><button className="btn btn-go flex-1" onClick={() => void finish(true)}>Turn on reminders</button></> : <button className="btn btn-go flex-1" onClick={() => (last ? void finish(false) : next())}>{last ? 'Finish' : 'Next'}</button>}</div></div>
    </div>
  );
}

function FlexStep() {
  const { profile: p } = useStore(), have = gear();
  return <div className="grid gap-6"><TightPicker value={p.tight ?? []} onChange={(tight) => setProfile({ tight })} />
    <div><p className="font-medium mb-2">What have you got?</p><div className="flex flex-wrap gap-2">{GEAR.map((g) => <button key={g.id} type="button" className="chip" aria-pressed={have.includes(g.id)} onClick={() => setProfile({ flexGear: have.includes(g.id) ? have.filter((x) => x !== g.id) : [...have, g.id] })}>{g.name}</button>)}</div></div>
    <label>Working towards something? Optional<select className="field mt-1" value={p.flexGoal?.id ?? ''} onChange={(e) => startGoal(e.target.value || undefined)}><option value="">Not at the moment</option>{GOALS.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label></div>;
}
function StudyStep() {
  const st = useStore(), l = st.list('subject'), [name, setName] = useState(''), t = st.profile.timetable;
  const add = () => { if (name.trim()) { addSubject(name); setName(''); } };
  return <div className="grid gap-6"><div><p className="text-soft mb-3">Subjects, modules, projects. You can add exam dates later, and it’ll work back from them.</p>{l.length > 0 && <ul className="rows border-y border-line mb-3">{l.map((s) => <li key={s.id} className="flex items-center justify-between gap-3 py-2"><Tag s={s} /><button className="btn btn-quiet btn-sm" onClick={() => { const undo = dropSubject(s.id); toast(`${s.name} removed`, undo); }}>Remove</button></li>)}</ul>}
    <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add(); }}><input className="field flex-1 min-w-0" aria-label="Name of the subject" placeholder="Biology" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /><button className="btn" disabled={!name.trim()}>Add</button></form></div>
    {l.length > 0 && <div><p className="font-medium mb-2">Want a timetable?</p><Choice label="Minutes a day" value={t?.on ? t.mins : 0} onChange={(m) => setProfile({ timetable: m ? { ...DEFAULT_TABLE, ...t, on: true, mins: m } : undefined })} options={[{ id: 0, name: 'No' }, { id: 25, name: '25 min' }, { id: 50, name: '50 min' }, { id: 75, name: '75 min' }, { id: 125, name: '2 h' }]} /><p className="text-soft mt-2">On weekdays, shared out between your subjects. Change the days and times under Mind, Focus, Plan.</p></div>}</div>;
}
function FoodStep() {
  const { profile: p } = useStore();
  return <div className="grid gap-6"><div><p className="font-medium mb-2">How would you like to log food?</p><Choice label="How you log food" value={p.fuelMode} onChange={(fuelMode) => setProfile({ fuelMode })} options={[{ id: 'total', name: 'Day total' }, { id: 'meals', name: 'Each food' }]} /><p className="text-soft mt-2">{p.fuelMode === 'total' ? 'Copy two numbers over from another food app at the end of the day.' : 'Type in each thing as you have it.'} You can switch whenever you like.</p></div>
    <div className="grid grid-cols-2 gap-3"><label>Calories a day<NumField className="field mt-1" value={p.kcalTarget} max={10000} placeholder="Not sure yet" onChange={(v) => setProfile({ kcalTarget: v })} /></label><label>Protein (g)<NumField className="field mt-1" value={p.proteinTarget} max={500} placeholder="Not sure yet" onChange={(v) => setProfile({ proteinTarget: v })} /></label></div>
    <p className="text-soft">Leave them empty if you don’t know. After a couple of weeks of food and weigh-ins, the app works out what you actually use.</p>
    <label className="flex items-center justify-between gap-3">Water a day (ml)<NumField className="field !w-28" value={p.waterTarget} min={250} max={10000} onChange={(v) => v && setProfile({ waterTarget: v })} /></label></div>;
}
