import { useState } from 'react';
import { applyPreset, PRESETS, presetOf } from '../core/notify';
import { turnOn } from '../app/notifier';
import { canNotify, isAndroid, isDesktop, isPreview } from '../app/platform';
import { setNotify, setProfile, startSample, useStore } from '../app/store';
import { WeekBar } from './art';
import { DayPicker, Sheet, toast } from './bits';
import { Dot, Time } from './Reminders';
import { daysFor } from '../core/plans';
import { HomeKit, KitPicker } from './Kit';
import { BandEditor, Sync } from './Settings';
import { PlanList } from './Train';

export function Setup() {
  const { profile, notify } = useStore();
  const [step, setStep] = useState(0), [join, setJoin] = useState(false);
  const finish = async (ask: boolean) => { if (ask) { const p = await turnOn(); if (p !== 'granted') toast('Reminders are off. You can turn them on later'); } setProfile({ setupDone: true }); };
  const next = () => { setStep(step + 1); window.scrollTo(0, 0); };
  if (step === 0) return (
    <div className="floor flecked min-h-dvh grid place-items-center p-6"><div className="w-full max-w-lg grid gap-7">
      <WeekBar done={2} target={3} />
      <div><h1 className="wide text-[2.25rem]">Train with the kit you’ve got</h1><p className="text-soft mt-3 text-[1.0625rem]">Push/pull/legs, upper/lower, full body and more, built from whatever you have: a full gym, bands, both together, or a rucksack and a table.</p></div>
      <div className="grid gap-2"><button className="btn btn-go" onClick={next}>Set it up</button><button className="btn" onClick={() => startSample()}>Look round with sample data</button>{!isPreview && <button className="btn btn-quiet" onClick={() => setJoin(true)}>I already use it on another device</button>}</div>
      {join && <Sheet title="Bring everything across" onClose={() => setJoin(false)}><p className="mb-4">Connect to the same sync file and your workouts, plan and settings come over. If you haven’t set up sync yet, do that first on the device you already use, under Settings.</p><Sync joining /></Sheet>}
    </div></div>
  );
  const steps = [
    { t: 'What’s in your gym?', b: <KitPicker /> },
    { t: 'Pick a plan', b: <><PlanList value={profile.plan} onPick={(p) => setProfile({ plan: p.id, trainDays: daysFor(p, profile.trainDays) })} /><p className="font-medium mt-5 mb-2">Which days suit you?</p><DayPicker label="Training days" days={profile.trainDays} onChange={(d) => d.length && setProfile({ trainDays: d })} /></> },
    { t: 'What have you got at home?', b: <div className="grid gap-7"><HomeKit /><section><h2 className="h-sec mb-1">Loop bands</h2><BandEditor /></section></div> },
    { t: 'Reminders', b: <><div className="rows border-y border-line" role="radiogroup" aria-label="How many reminders">{PRESETS.map((p) => <button key={p.id} role="radio" aria-checked={presetOf(notify) === p.id} className="w-full py-3 text-left flex items-center gap-3" onClick={() => setNotify(applyPreset(p.id, notify))}><Dot on={presetOf(notify) === p.id} /><span><span className="block font-semibold">{p.name}</span><span className="text-soft">{p.about}</span></span></button>)}</div>
      <label className="flex items-center justify-between gap-3 mt-5"><span className="font-medium">When do you usually train?</span><Time label="Training time" value={notify.types.workout.time!} onChange={(time) => setNotify({ ...notify, types: { ...notify.types, workout: { ...notify.types.workout, time } } })} /></label>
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
