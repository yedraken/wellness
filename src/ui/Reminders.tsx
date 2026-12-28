import { CalendarPlus, Trash2 } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { applyMind, applyPreset, BUDGETS, MIND_LEVELS, mindLevelOf, MINDS, muteBudget, mutes, PRESETS, presetOf, seasonOn, seasonRule, TYPE_INFO, whenText, type SeasonId, type NotifySettings, type NotifyType, type Preset, type TypeSetting } from '../core/notify';
import { trainingCalendar } from '../core/ics';
import { estMinutes, plan } from '../core/plans';
import { askExact, exactAllowed, isOn, onPlan, permission, sendTest, turnOff, turnOn, upcoming, type Permission } from '../app/notifier';
import { desk, looking, onLook } from '../app/desk';
import { canNotify, isAndroid, isDesktop, saveFile } from '../app/platform';
import { isSample, setNotify, uid, useStore } from '../app/store';
import { addDays, dayKey, hhmm, niceDay } from '../core/dates';
import { timeOn } from '../core/notify';
import { Choice, DayPicker, Page, Sheet, Switch, toast } from './bits';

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
          <MindDial />
          <Seasons />
          <h2 className="wide text-[1.375rem] -mb-4">One by one</h2>
          {[...new Set(TYPE_INFO.map((t) => t.group))].map((g) => <section key={g}><h2 className="h-sec mb-1">{g}</h2><div className="rows border-y border-line">
            {TYPE_INFO.filter((t) => t.group === g).map((t) => { const v = s.types[t.id]; return (
              <div key={t.id} className="py-3"><div className="flex items-center justify-between gap-4"><div><span className="font-semibold">{t.name}</span><span className="block text-soft text-[0.9375rem]">{t.about}</span></div><Switch label={t.name} on={v.on} onChange={(x) => set(t.id, { on: x })} /></div>
                {v.on && t.fields.length > 0 && <div className="flex flex-wrap items-center gap-2 mt-2.5">
                  {(t.fields.includes('time') || t.fields.includes('times')) && (() => { const m = timeOn(t.id, v, dayKey(), profile.sleep), auto = !!profile.sleep && m !== null && hhmm(m) !== v.time; return <><Time label={`${t.name}: time`} value={m === null ? v.time! : hhmm(m)} onChange={(time) => set(t.id, { time, auto: false })} />{auto && <span className="text-soft text-[0.9375rem]">Follows your sleep times</span>}{profile.sleep && v.auto === false && <button className="btn btn-quiet btn-sm" onClick={() => set(t.id, { auto: undefined })}>Follow my sleep times</button>}</>; })()}
                  {t.fields.includes('times') && <>{(v.times ?? []).map((x, i) => <span key={i} className="flex items-center"><Time label={`${t.name}: time ${i + 2}`} value={x} onChange={(y) => set(t.id, { times: v.times!.map((z, k) => (k === i ? y : z)) })} /><button className="icon-btn !size-11" aria-label={`Remove ${x}`} onClick={() => set(t.id, { times: v.times!.filter((_, k) => k !== i) })}><Trash2 size={17} /></button></span>)}{(v.times?.length ?? 0) < 5 && <button className="btn btn-quiet btn-sm" onClick={() => set(t.id, { times: [...(v.times ?? []), ['09:30', '16:00', '19:30', '11:00', '21:00'].find((x) => x !== v.time && !v.times?.includes(x))!] })}>Add another time</button>}</>}
                  {t.fields.includes('smart') && <label className="w-full flex items-center justify-between gap-4 text-[0.9375rem]"><span>Use the time I finish most blocks<span className="block text-soft">Once there are eight or more to go on</span></span><Switch label="Use the time I finish most blocks" on={!!v.smart} onChange={(smart) => set(t.id, { smart })} /></label>}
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
            <p className="text-soft text-[0.9375rem] mt-2">Holds back water, moving and other automatic ones. Anything with a time you set still rings, and so do bedtime reminders and your own.</p>
            <label className="flex items-center justify-between gap-3 mt-4"><span><span className="font-medium">Most in a day</span><span className="block text-soft text-[0.9375rem]">Everything counts except the rest timer, your own, and your routines</span></span><select className="field !w-24" value={s.cap} onChange={(e) => setNotify({ ...s, cap: Number(e.target.value) })}>{[...new Set([1, 3, 5, 7, 9, 13, 16, 20, s.cap])].sort((a, b) => a - b).map((n) => <option key={n}>{n}</option>)}</select></label>
            <p className="font-medium mt-5">Of those, no more than</p><ul className="mt-1">{BUDGETS.map((b) => <li key={b.id}><label className="flex items-center justify-between gap-3 py-1">{b.name}<select className="field !w-24" value={s.budgets?.[b.id] ?? 99} onChange={(e) => setNotify({ ...s, budgets: { ...s.budgets, [b.id]: Number(e.target.value) } })}>{[...new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 12, 99, s.budgets?.[b.id] ?? 99])].sort((x, y) => x - y).map((n) => <option key={n} value={n}>{n === 99 ? 'No limit' : n}</option>)}</select></label></li>)}</ul>
            <label className="flex items-center justify-between gap-4 mt-4 pt-4 border-t border-line"><span><span className="font-medium">Show details in notifications</span><span className="block text-soft text-[0.9375rem]">Off means your lock screen never says what you’re studying, what you weigh or what you left unfinished. Your own reminders always show what you typed.</span></span><Switch label="Show details in notifications" on={!!s.details} onChange={(details) => setNotify({ ...s, details })} /></label></section>
          <section><h2 className="h-sec">What’s coming</h2>{list.length ? <><ul className="rows mt-1">{list.slice(0, all ? 60 : 8).map((n) => <li key={n.key} className="py-2"><span className="block font-medium">{n.title}</span><span className="block text-soft text-[0.9375rem]">{whenText(n.at, Date.now())}</span></li>)}</ul>{list.length > 8 && <button className="btn btn-quiet btn-sm -ml-3" onClick={() => setAll(!all)}>{all ? 'Show fewer' : 'Show the whole week'}</button>}{!on && canNotify && <p className="text-soft mt-1">These will start once reminders are on.</p>}</> : <p className="text-soft mt-1">Nothing planned.</p>}</section>
          <section><h2 className="h-sec">On your calendar too</h2><p className="text-soft mt-1 mb-2">Adds your training days to any calendar app, so your PC reminds you with Wellness closed.</p><button className="btn btn-sm" onClick={calendar}><CalendarPlus size={18} aria-hidden="true" />Get the calendar file</button></section>
        </div>
      </div>
      {adding && <Add s={s} onClose={() => setAdding(false)} />}
    </Page>
  );
}
/** Mind has a dial of its own, with the day it gives you underneath. */
export function MindDial({ short }: { short?: boolean }) {
  const { notify: s } = useStore(), list = useSyncExternalStore(onPlan, upcoming), level = mindLevelOf(s), tomorrow = addDays(dayKey(), 1), mine = list.filter((n) => MINDS.includes(n.type as NotifyType)), today = mine.filter((n) => dayKey(n.at) === dayKey()), day = today.length ? today : mine.filter((n) => dayKey(n.at) === tomorrow), n = MIND_LEVELS.find((l) => l.id === level);
  return <section><h2 className="h-sec">Mind reminders</h2><p className="text-soft mb-3">Studying, check-ins, breathing and sleep. {level === 'off' ? 'None at the moment.' : `${s.budgets?.mind ?? n?.budget ?? 4} a day at most.`}</p>
    <Choice label="How many about Mind" value={level ?? undefined} onChange={(l) => { const was = s; setNotify(applyMind(l, s)); toast(l === 'off' ? 'Mind reminders are off' : `Up to ${MIND_LEVELS.find((x) => x.id === l)!.budget} a day`, () => setNotify(was)); }} options={MIND_LEVELS.map((l) => ({ id: l.id, name: l.name }))} />
    {!level && <p className="text-soft mt-2">Your own mix. Choosing one of these replaces it.</p>}
    {!short && day.length > 0 && <div className="mt-4"><p className="font-medium mb-1">{today.length ? 'The rest of today' : 'Tomorrow'}</p><ul className="rows border-y border-line">{day.map((x) => <li key={x.key} className="py-2 grid grid-cols-[3.5rem_1fr] gap-2"><span className="num">{new Date(x.at).toTimeString().slice(0, 5)}</span><span><span className="block font-medium">{x.title}</span><span className="block text-soft text-[0.9375rem]">{x.body}</span></span></li>)}</ul>{s.quiet.on && <p className="text-soft text-[0.9375rem] mt-2">Quiet hours, {s.quiet.from} to {s.quiet.to}.</p>}</div>}</section>;
}
const SEASON: Record<SeasonId, { name: string; about: string }> = { exam: { name: 'Exam season', about: 'Revision and bedtime come first. Rewards, nudges and rest-day ideas wait.' }, holiday: { name: 'Holiday', about: 'Only your own reminders, and the rest timer.' }, weekend: { name: 'Weekends', about: 'Nothing before nine, and no study or stand-up nudges.' } };
/** Different weeks want different reminders. Switching one on doesn't touch your usual settings, so switching it off puts them back. */
function Seasons() {
  const { notify: s } = useStore(), [edit, setEdit] = useState<SeasonId | null>(null), now = s.season && (!s.season.until || dayKey() <= s.season.until) ? s.season.id : 'normal', on = seasonOn(s, dayKey());
  const pick = (id: 'normal' | 'exam' | 'holiday') => setNotify({ ...s, season: id === 'normal' ? undefined : { id, ...(id === 'holiday' ? { until: addDays(dayKey(), 7) } : {}) } });
  const row = (id: SeasonId) => <button className="btn btn-quiet btn-sm -mr-3 shrink-0" aria-label={`Change what ${SEASON[id].name.toLowerCase()} does`} onClick={() => setEdit(id)}>Change</button>;
  return <section><h2 className="h-sec">What kind of week is it?</h2><p className="text-soft mb-3">Your usual settings are kept, and come back afterwards.</p><Choice label="What kind of week is it?" value={now} onChange={pick} options={[{ id: 'normal', name: 'Normal' }, { id: 'exam', name: 'Exam season' }, { id: 'holiday', name: 'Holiday' }]} />
    {now !== 'normal' && <div className="mt-3"><div className="flex items-start justify-between gap-3"><p>{SEASON[now].about}</p>{row(now)}</div><label className="flex items-center justify-between gap-3 mt-2"><span>Until{s.season?.until ? ` ${niceDay(s.season.until).toLowerCase().replace(/^\w/, (c) => (/^(t|y)/.test(c) ? c : c.toUpperCase()))}` : ' I change it'}</span><input type="date" className="field !w-44" aria-label="Until" min={dayKey()} value={s.season?.until ?? ''} onChange={(e) => setNotify({ ...s, season: { id: now, ...(e.target.value ? { until: e.target.value } : {}) } })} /></label></div>}
    <div className="flex items-center justify-between gap-3 mt-4 pt-3 border-t border-line"><span className="min-w-0"><span className="font-medium">Easier weekends</span><span className="block text-soft text-[0.9375rem]">{SEASON.weekend.about}{on === 'weekend' ? ' On today.' : ''}</span></span><span className="flex items-center gap-3">{s.weekend && row('weekend')}<Switch label="Easier weekends" on={!!s.weekend} onChange={(weekend) => setNotify({ ...s, weekend })} /></span></div>
    {edit && (() => { const r = seasonRule(s, edit), save = (x: typeof r) => setNotify({ ...s, seasons: { ...s.seasons, [edit]: x } }); return <Sheet title={SEASON[edit].name} onClose={() => setEdit(null)}><p className="text-soft mb-3">Which ones can still remind you? Ones you’ve switched off stay off.</p><ul className="rows border-y border-line">{BUDGETS.map((b) => <li key={b.id}><label className="flex items-center justify-between gap-4 py-2.5"><span>{b.name}{!mutes(r, b.id) && r.mute.some((t) => TYPE_INFO.find((x) => x.id === t)?.budget === b.id) && <span className="block text-soft text-[0.9375rem]">Except: {r.mute.map((t) => TYPE_INFO.find((x) => x.id === t)!).filter((x) => x.budget === b.id).map((x) => x.name.toLowerCase()).join(', ')}</span>}</span><Switch label={b.name} on={!mutes(r, b.id)} onChange={(v) => save(muteBudget(r, b.id, !v))} /></label></li>)}</ul>
      <label className="flex items-center justify-between gap-3 mt-4">Nothing before<input type="time" className="field !w-32" value={r.notBefore ?? ''} onChange={(e) => save({ ...r, notBefore: e.target.value || undefined })} /></label><label className="flex items-center justify-between gap-3 mt-3">Most in a day<select className="field !w-36" value={r.cap ?? -1} onChange={(e) => save({ ...r, cap: Number(e.target.value) < 0 ? undefined : Number(e.target.value) })}><option value={-1}>As usual</option>{[1, 2, 3, 5, 7, 9].map((n) => <option key={n}>{n}</option>)}</select></label>
      {s.seasons?.[edit] && <button className="btn btn-quiet btn-sm -ml-3 mt-3" onClick={() => setNotify({ ...s, seasons: { ...s.seasons, [edit]: undefined } })}>Put it back to how it started</button>}</Sheet>; })()}</section>;
}
export const Dot = ({ on }: { on: boolean }) => <span className="size-5 rounded-full shrink-0 border-2" style={{ borderColor: on ? 'var(--link)' : 'var(--control)', boxShadow: on ? 'inset 0 0 0 3px var(--ground)' : undefined, background: on ? 'var(--link)' : 'transparent' }} aria-hidden="true" />;
export const Time = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => <input type="time" className="field !w-32" aria-label={label} value={value} onChange={(e) => e.target.value && onChange(e.target.value)} />;
function Add({ s, onClose }: { s: NotifySettings; onClose: () => void }) {
  const [title, setTitle] = useState(''); const [time, setTime] = useState('08:00'); const [days, setDays] = useState([0, 1, 2, 3, 4, 5, 6]);
  return <Sheet title="New reminder" onClose={onClose}><form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (!title.trim() || !days.length) { toast(days.length ? 'Give it a name' : 'Pick at least one day'); return; } setNotify({ ...s, custom: [...s.custom, { id: uid(), title: title.trim(), time, days, on: true }] }); onClose(); }}>
    <label>What for?<input className="field mt-1" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} autoFocus /></label><div><span className="block mb-1">When?</span><Time label="Time" value={time} onChange={setTime} /></div><DayPicker label="Days" days={days} onChange={setDays} /><button className="btn btn-go">Add reminder</button></form></Sheet>;
}
