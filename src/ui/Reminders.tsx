import { CalendarPlus, Trash2 } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { applyPreset, PRESETS, presetOf, TYPE_INFO, whenText, type NotifySettings, type NotifyType, type Preset, type TypeSetting } from '../core/notify';
import { trainingCalendar } from '../core/ics';
import { estMinutes, plan } from '../core/plans';
import { askExact, exactAllowed, isOn, onPlan, permission, sendTest, turnOff, turnOn, upcoming, type Permission } from '../app/notifier';
import { desk, looking, onLook } from '../app/desk';
import { canNotify, isAndroid, isDesktop, saveFile } from '../app/platform';
import { isSample, setNotify, uid, useStore } from '../app/store';
import { DayPicker, Page, Sheet, Switch, toast } from './bits';

/** The Windows app only: a reminder needs something running to send it. */
function Running() {
  const [s, setS] = useState<{ keep: boolean; login: boolean } | null>(null);
  useEffect(() => { void desk!.settings().then(setS); }, []);
  const flip = (x: { keep?: boolean; login?: boolean }) => void desk!.setSettings(x).then(setS);
  if (!s) return null;
  return <div className="mt-4 pt-2 border-t border-line">
    <label className="flex items-center justify-between gap-4 py-2"><span><span className="font-medium">Start with Windows</span><span className="block text-soft text-[0.9375rem]">Otherwise there are no reminders after a restart until you open it. It starts by the clock, without a window.</span></span><Switch label="Start with Windows" on={s.login} onChange={(login) => flip({ login })} /></label>
    <label className="flex items-center justify-between gap-4 py-2"><span><span className="font-medium">Keep running when I close the window</span><span className="block text-soft text-[0.9375rem]">Quit it from its icon by the clock.</span></span><Switch label="Keep running when I close the window" on={s.keep} onChange={(keep) => flip({ keep })} /></label>
  </div>;
}
export function Reminders() {
  const { notify: s, profile } = useStore();
  const [perm, setPerm] = useState<Permission>('ask'); const [exact, setExact] = useState(true); const [adding, setAdding] = useState(false); const [all, setAll] = useState(false);
  const list = useSyncExternalStore(onPlan, upcoming);
  const check = () => { void permission().then(setPerm); void exactAllowed().then(setExact); };
  useEffect(() => { check(); return onLook(() => { if (looking()) check(); }); }, []);
  const on = isOn() && perm === 'granted';
  const set = (id: NotifyType, x: Partial<TypeSetting>) => setNotify({ ...s, types: { ...s.types, [id]: { ...s.types[id], ...x } } });
  const cur = presetOf(s);
  const calendar = () => { const p = plan(profile.plan); void saveFile('training-days.ics', trainingCalendar(profile, s.types.workout.time!, Math.max(...p.list.map((d) => estMinutes(d.slots))), p.name), 'text/calendar').catch((e: Error) => toast(e.message)); };
  return (
    <Page title="Reminders">
      <div className="grid pc:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-x-12 gap-y-8 items-start">
        <div className="grid gap-7">
          <section className="panel">
            <div className="flex items-center justify-between gap-4"><div><h2 className="h-sec">Reminders on this device</h2><p className="text-soft mt-1">{!canNotify ? 'This preview can’t send reminders. Install the app to use them.' : perm === 'denied' ? `Blocked. Allow notifications for Wellness in your ${isAndroid ? 'phone’s app settings' : 'browser’s site settings'}, then come back.` : isAndroid ? 'They arrive even when the app is closed.' : isDesktop ? 'They arrive while Wellness is running, even with its window closed.' : 'In a browser they only arrive while Wellness is open. Minimised is fine. The Windows app sends them with its window closed.'}</p></div>
              {canNotify && perm !== 'denied' && <Switch label="Reminders on this device" on={on} onChange={async (v) => { if (v) { const p = await turnOn(); setPerm(p); if (p === 'denied') toast('Notifications are blocked for this app'); } else { await turnOff(); check(); } }} />}</div>
            {on && <button className="btn btn-sm mt-3" onClick={async () => { const ok = await sendTest(); toast(ok ? (isAndroid ? 'Test on its way in five seconds' : 'Test sent') : 'That didn’t work. Check notifications are allowed'); }}>Send a test</button>}
            {on && isAndroid && !exact && <div className="mt-4 pt-4 border-t border-line"><p className="mb-2">Android may deliver these a few minutes late, which matters for the rest timer. Allow “Alarms and reminders” to make them exact.</p><button className="btn btn-sm" onClick={() => void askExact().then(check)}>Allow exact timing</button></div>}
            {isDesktop && <Running />}
            {isSample() && <p className="mt-3 text-soft">You’re looking at sample data, so nothing is sent.</p>}
          </section>
          <section><h2 className="h-sec mb-2">How many would you like?</h2>
            <div className="rows border-y border-line" role="radiogroup" aria-label="How many reminders">{PRESETS.map((p) => <button key={p.id} role="radio" aria-checked={cur === p.id} className="w-full py-3 text-left flex items-center gap-3" onClick={() => setNotify(applyPreset(p.id as Preset, s))}><Dot on={cur === p.id} /><span><span className="block font-semibold">{p.name}</span><span className="text-soft">{p.about}</span></span></button>)}</div>
            {!cur && <p className="text-soft mt-2">You’ve picked your own mix below.</p>}</section>
          {[...new Set(TYPE_INFO.map((t) => t.group))].map((g) => <section key={g}><h2 className="h-sec mb-1">{g}</h2><div className="rows border-y border-line">
            {TYPE_INFO.filter((t) => t.group === g).map((t) => { const v = s.types[t.id]; return (
              <div key={t.id} className="py-3"><div className="flex items-center justify-between gap-4"><div><span className="font-semibold">{t.name}</span><span className="block text-soft text-[0.9375rem]">{t.about}</span></div><Switch label={t.name} on={v.on} onChange={(x) => set(t.id, { on: x })} /></div>
                {v.on && t.fields.length > 0 && <div className="flex flex-wrap items-center gap-2 mt-2.5">
                  {t.fields.includes('time') && <Time label={`${t.name}: time`} value={v.time!} onChange={(time) => set(t.id, { time })} />}
                  {t.fields.includes('window') && <><Time label={`${t.name}: from`} value={v.from!} onChange={(from) => set(t.id, { from })} /><span className="text-soft">to</span><Time label={`${t.name}: until`} value={v.to!} onChange={(to) => set(t.id, { to })} /></>}
                  {t.fields.includes('every') && <select className="field !w-auto" aria-label={`${t.name}: how often`} value={v.every} onChange={(e) => set(t.id, { every: Number(e.target.value) })}>{[45, 60, 90, 120, 180].map((n) => <option key={n} value={n}>every {n === 60 ? 'hour' : n % 60 ? `${n} min` : `${n / 60} hours`}</option>)}</select>}
                  {t.fields.includes('days') && <div className="w-full max-w-sm"><DayPicker label={`${t.name}: days`} days={v.days ?? []} onChange={(days) => set(t.id, { days })} /></div>}
                </div>}</div>); })}</div></section>)}
        </div>
        <div className="grid gap-8 pc:sticky pc:top-6">
          <section><h2 className="h-sec mb-1">Your own</h2><p className="text-soft mb-2">Creatine, physio stretches, taking the bins out.</p>
            <ul className="rows">{s.custom.map((c) => <li key={c.id} className="flex items-center gap-3 py-2"><span className="flex-1 min-w-0"><span className="block font-medium break-words">{c.title}</span><span className="text-soft">{c.time}, {c.days.length === 7 ? 'every day' : `${c.days.length} day${c.days.length === 1 ? '' : 's'} a week`}</span></span><Switch label={c.title} on={c.on} onChange={(on) => setNotify({ ...s, custom: s.custom.map((x) => (x.id === c.id ? { ...x, on } : x)) })} /><button className="icon-btn" aria-label={`Delete ${c.title}`} onClick={() => { const old = s; setNotify({ ...s, custom: s.custom.filter((x) => x.id !== c.id) }); toast('Reminder deleted', () => setNotify(old)); }}><Trash2 size={19} /></button></li>)}</ul>
            <button className="btn btn-sm mt-2" onClick={() => setAdding(true)}>Add a reminder</button></section>
          <section><h2 className="h-sec mb-2">Limits</h2>
            <div className="flex items-center justify-between gap-3"><span className="font-medium">Quiet hours</span><Switch label="Quiet hours" on={s.quiet.on} onChange={(on) => setNotify({ ...s, quiet: { ...s.quiet, on } })} /></div>
            {s.quiet.on && <div className="flex items-center gap-2 mt-2"><Time label="Quiet from" value={s.quiet.from} onChange={(from) => setNotify({ ...s, quiet: { ...s.quiet, from } })} /><span className="text-soft">to</span><Time label="Quiet until" value={s.quiet.to} onChange={(to) => setNotify({ ...s, quiet: { ...s.quiet, to } })} /></div>}
            <p className="text-soft text-[0.9375rem] mt-2">Holds back water, moving and other automatic ones. Training, food, breathing, weigh-in and wind-down still ring at the times you set, and so do your own.</p>
            <label className="flex items-center justify-between gap-3 mt-4"><span><span className="font-medium">Most in a day</span><span className="block text-soft text-[0.9375rem]">Your own and the rest timer don’t count</span></span><select className="field !w-24" value={s.cap} onChange={(e) => setNotify({ ...s, cap: Number(e.target.value) })}>{[...new Set([3, 5, 7, 9, 12, 16, 24, s.cap])].sort((a, b) => a - b).map((n) => <option key={n}>{n}</option>)}</select></label></section>
          <section><h2 className="h-sec">What’s coming</h2>{list.length ? <><ul className="rows mt-1">{list.slice(0, all ? 60 : 8).map((n) => <li key={n.key} className="py-2"><span className="block font-medium">{n.title}</span><span className="block text-soft text-[0.9375rem]">{whenText(n.at, Date.now())}</span></li>)}</ul>{list.length > 8 && <button className="btn btn-quiet btn-sm -ml-3" onClick={() => setAll(!all)}>{all ? 'Show fewer' : 'Show the whole week'}</button>}{!on && canNotify && <p className="text-soft mt-1">These will start once reminders are on.</p>}</> : <p className="text-soft mt-1">Nothing planned.</p>}</section>
          <section><h2 className="h-sec">On your calendar too</h2><p className="text-soft mt-1 mb-2">Adds your training days to any calendar app, so your PC reminds you with Wellness closed.</p><button className="btn btn-sm" onClick={calendar}><CalendarPlus size={18} aria-hidden="true" />Get the calendar file</button></section>
        </div>
      </div>
      {adding && <Add s={s} onClose={() => setAdding(false)} />}
    </Page>
  );
}
export const Dot = ({ on }: { on: boolean }) => <span className="size-5 rounded-full shrink-0 border-2" style={{ borderColor: on ? 'var(--link)' : 'var(--control)', boxShadow: on ? 'inset 0 0 0 3px var(--ground)' : undefined, background: on ? 'var(--link)' : 'transparent' }} aria-hidden="true" />;
export const Time = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => <input type="time" className="field !w-32" aria-label={label} value={value} onChange={(e) => e.target.value && onChange(e.target.value)} />;
function Add({ s, onClose }: { s: NotifySettings; onClose: () => void }) {
  const [title, setTitle] = useState(''); const [time, setTime] = useState('08:00'); const [days, setDays] = useState([0, 1, 2, 3, 4, 5, 6]);
  return <Sheet title="New reminder" onClose={onClose}><form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (!title.trim() || !days.length) { toast(days.length ? 'Give it a name' : 'Pick at least one day'); return; } setNotify({ ...s, custom: [...s.custom, { id: uid(), title: title.trim(), time, days, on: true }] }); onClose(); }}>
    <label>What for?<input className="field mt-1" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} autoFocus /></label><div><span className="block mb-1">When?</span><Time label="Time" value={time} onChange={setTime} /></div><DayPicker label="Days" days={days} onChange={setDays} /><button className="btn btn-go">Add reminder</button></form></Sheet>;
}
