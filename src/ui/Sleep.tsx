import { Moon, Play, Square } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MEDITATIONS } from '../core/breath';
import { chainMins } from '../core/chain';
import { addDays, dayKey, DAY_NAMES, fromKey, hhmm, mins, niceDay } from '../core/dates';
import { FACES } from '../core/mind';
import { afterSleep, average, bedOn, DEFAULT_SLEEP, long, minsAsleep, steadiness, wakeOn } from '../core/sleep';
import { NIGHT_MIXES, sameMix, WAKE_MIXES } from '../core/sounds';
import { play, setMix, sleepIn, stop, useAmbient, wakeAt } from '../app/ambient';
import { chains, lastNight, saveSleep } from '../app/mind';
import { isOn } from '../app/notifier';
import { local } from '../app/platform';
import { remove, restore, setNotify, setProfile, useStore } from '../app/store';
import { Choice, Page, Switch, toast } from './bits';
import { MoodFaces } from './Mind';
import { Back } from './Plan';
import { Time } from './Reminders';
import { useNow } from './Session';
import { SavedMixes, Volume } from './Sounds';

type Go = (r: string) => void;
/** How long, how it felt, and how regular. By memory, and only if you want to. */
export function SleepPage({ go }: { go: Go }) {
  const st = useStore(), today = dayKey(), night = lastNight(), all = st.list('sleep'), last = st.get('sleep', `sleep:${night}`), plan = st.profile.sleep, base = plan ?? DEFAULT_SLEEP;
  const usual = [...all].sort((a, b) => (a.day < b.day ? 1 : -1))[0];
  const [edit, setEdit] = useState(false), [bed, setBed] = useState(last?.bed ?? (plan ? bedOn(plan, addDays(night, -1)) : usual?.bed ?? base.bed)), [up, setUp] = useState(last?.up ?? (plan ? wakeOn(plan, night) : usual?.up ?? base.wake)), [quality, setQ] = useState(last?.quality);
  const s = steadiness(all, today), avg = average(all, addDays(today, -6), today), cmp = afterSleep(all, st.list('mood'), st.list('study'), st.sessions, today), routine = chains().find((c) => c.own && /bed|sleep|night/i.test(c.name)) ?? chains().find((c) => c.id === 'bed')!;
  const set = (x: Partial<typeof DEFAULT_SLEEP>) => setProfile({ sleep: { ...base, ...x } }), re = st.notify.types.bedtime, weekend = !!(base.bedWeekend || base.wakeWeekend), quiet = MEDITATIONS.filter((m) => m.theme === 'sleep');
  const save = () => { saveSleep({ day: night, bed, up, ...(quality ? { quality } : {}) }); setEdit(false); toast('Saved'); };
  return (
    <Page title="Sleep" back={<Back to="/mind" name="Mind" go={go} />}>
      <div className="grid pc:grid-cols-2 gap-x-12 gap-y-9 items-start">
        <div className="grid gap-9 min-w-0">
          <button className="floor rounded-md p-4 text-left flex items-center gap-4" onClick={() => go('/sleep/night')}><Moon size={28} aria-hidden="true" className="shrink-0 text-yellow" /><span className="flex-1"><span className="wide text-[1.25rem] block">Going to bed?</span><span className="text-soft">A dim screen, something to listen to, and gentle wake-up sounds.</span></span></button>
          <section><h2 className="h-sec">{last && !edit ? 'Last night' : 'How did you sleep last night?'}</h2>
            {last && !edit ? <><p className="mt-1"><span className="wide text-[1.75rem]">{long(minsAsleep(last))}</span> <span className="text-soft">from {last.bed} to {last.up}{last.quality ? `. ${FACES[last.quality - 1].name}` : ''}</span></p><div className="flex gap-2 mt-2"><button className="btn btn-sm" onClick={() => { setBed(last.bed); setUp(last.up); setQ(last.quality); setEdit(true); }}>Change</button><button className="btn btn-sm btn-quiet" onClick={() => { remove(`sleep:${night}`); toast('Removed', () => restore(`sleep:${night}`)); }}>Remove</button></div></>
              : <form className="grid gap-4 mt-2" onSubmit={(e) => { e.preventDefault(); save(); }}><div className="flex flex-wrap items-end gap-3"><label className="text-soft">Asleep at about<span className="block mt-1 text-ink"><Time label="Asleep at about" value={bed} onChange={setBed} /></span></label><label className="text-soft">Woke up at<span className="block mt-1 text-ink"><Time label="Woke up at" value={up} onChange={setUp} /></span></label><span className="pb-3">{long(minsAsleep({ bed, up }))}</span></div><div><p className="mb-2">How was it? Optional.</p><MoodFaces value={quality} onChange={setQ} label="How was it?" /></div><button className="btn btn-go">Save</button></form>}</section>
          <section><h2 className="h-sec mb-1">The last two weeks</h2>{all.length ? <><Nights l={all} today={today} /><p className="mt-3">{avg ? `You’ve averaged ${long(avg.mins)} over the last ${avg.n} night${avg.n === 1 ? '' : 's'} you noted.` : 'Nothing noted in the last week.'}{s ? ` ${s.word}: you’re usually asleep around ${hhmm(Math.round(s.usualBed / 5) * 5)}, give or take ${s.bed} minutes, and up around ${hhmm(Math.round(s.usualUp / 5) * 5)}, give or take ${s.up}.` : ' After five nights it tells you how regular you are.'}</p>{s && s.word !== 'Very steady' && <p className="text-soft mt-1">Getting up at the same time every day, weekends too, is the quickest way to steady it.</p>}</> : <p className="text-soft">Note a night and it starts here.</p>}</section>
          {cmp.pairs.length > 0 && <section><h2 className="h-sec">After longer nights</h2><p className="text-soft mb-2">Days after {long(cmp.cut)} or more, next to days after less. It’s a pattern in your log, not proof of anything.</p><table className="w-full"><thead><tr className="text-soft text-left"><th className="font-normal py-1"><span className="sr-only">What</span></th><th className="font-normal text-right">Longer</th><th className="font-normal text-right">Shorter</th></tr></thead><tbody>{cmp.pairs.map((p) => <tr key={p.id} className="border-t border-line"><th className="text-left font-medium py-2 pr-2">{p.name}</th><td className={`text-right ${p.better === 'long' ? 'font-bold text-good' : ''}`}>{p.long}</td><td className={`text-right ${p.better === 'short' ? 'font-bold text-good' : ''}`}>{p.short}</td></tr>)}</tbody></table></section>}
        </div>
        <div className="grid gap-9 min-w-0">
          <section><div className="flex items-center justify-between gap-4"><div><h2 className="h-sec">When you’d like to sleep</h2><p className="text-soft">Reminders about sleep follow these.</p></div><Switch label="Use a sleep schedule" on={!!plan} onChange={(on) => { const was = st.profile.sleep; setProfile({ sleep: on ? base : undefined }); if (!on) toast('Schedule off', () => setProfile({ sleep: was })); }} /></div>
            {plan && <div className="mt-3 grid gap-3"><div className="flex flex-wrap items-center gap-x-4 gap-y-2"><span className="flex items-center gap-2">Bed<Time label="Bedtime" value={base.bed} onChange={(v) => set({ bed: v })} /></span><span className="flex items-center gap-2">Up<Time label="Wake-up time" value={base.wake} onChange={(v) => set({ wake: v })} /></span></div><p className="text-soft">{long((mins(base.wake) - mins(base.bed) + 1440) % 1440)} in bed.{(mins(base.wake) - mins(base.bed) + 1440) % 1440 < 420 ? ' Most adults need seven hours or more.' : ''}</p>
              <label className="flex items-center justify-between gap-4 border-t border-line pt-3">Different at weekends<Switch label="Different at weekends" on={weekend} onChange={(on) => set(on ? { bedWeekend: base.bed, wakeWeekend: base.wake } : { bedWeekend: undefined, wakeWeekend: undefined })} /></label>
              {weekend && <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><span className="flex items-center gap-2">Fri, Sat<Time label="Weekend bedtime" value={base.bedWeekend ?? base.bed} onChange={(v) => set({ bedWeekend: v })} /></span><span className="flex items-center gap-2">Up<Time label="Weekend wake-up time" value={base.wakeWeekend ?? base.wake} onChange={(v) => set({ wakeWeekend: v })} /></span></div>}
              <label className="flex items-center justify-between gap-4 border-t border-line pt-3"><span>Tell me half an hour before bed</span><Switch label="Tell me half an hour before bed" on={re.on} onChange={(on) => { setNotify({ ...st.notify, types: { ...st.notify.types, bedtime: { ...re, on } } }); if (on && !isOn()) toast('Reminders are off on this device. Turn them on under Reminders'); }} /></label></div>}</section>
          <section><h2 className="h-sec">Your bedtime routine</h2><p className="text-soft mt-1 mb-3">{routine.steps.map((x) => x.name).join(', ')}. {chainMins(routine)} minutes.</p><div className="flex flex-wrap gap-2"><button className="btn btn-sm btn-go" onClick={() => go(`/routine/${routine.id}`)}>Open it</button><button className="btn btn-sm" onClick={() => go(`/routine/${routine.id}?edit=1`)}>{routine.own ? 'Change it' : 'Make it yours'}</button><button className="btn btn-sm" onClick={() => go('/journal?new=dump')}>Empty your head</button></div></section>
          <section><h2 className="h-sec mb-1">To fall asleep to</h2><p className="text-soft mb-1">These all end in silence.</p><ul className="rows border-y border-line">{quiet.map((m) => <li key={m.id}><button className="w-full text-left py-3 flex justify-between gap-3" onClick={() => go(`/breathe/${m.id}`)}><span className="min-w-0"><span className="block font-semibold">{m.name}</span><span className="block text-soft text-[0.9375rem]">{m.when}</span></span><span className="text-soft shrink-0">{m.mins[0]}+ min</span></button></li>)}</ul></section>
          <p className="text-soft">If you’ve slept badly most nights for a month or more, it’s worth seeing your GP. There are good treatments that aren’t tablets.</p>
        </div>
      </div>
    </Page>
  );
}
/** Each night as a bar from falling asleep to waking, so a wandering bedtime shows. */
function Nights({ l, today }: { l: { day: string; bed: string; up: string; quality?: number }[]; today: string }) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13)).map((d) => ({ d, s: l.find((x) => x.day === d) })), at = (t: string) => (mins(t) + 360) % 1440; // minutes after 6 pm
  const have = days.flatMap((x) => (x.s ? [x.s] : [])); if (!have.length) return <p className="text-soft">Nothing in the last two weeks.</p>;
  const starts = have.map((s) => at(s.bed)), lo = Math.floor(Math.min(...starts) / 60) * 60, hi = Math.ceil(Math.max(...have.map((s) => at(s.bed) + minsAsleep(s))) / 60) * 60, W = 340, H = 150, L = 36, y = (m: number) => 6 + ((m - lo) / Math.max(60, hi - lo)) * (H - 28), w = (W - L) / 14, every = hi - lo > 720 ? 180 : 120, ticks: number[] = []; for (let t = Math.ceil(lo / every) * every; t <= hi; t += every) ticks.push(t);
  return <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={days.map((x) => `${niceDay(x.d)}: ${x.s ? `${x.s.bed} to ${x.s.up}` : 'not noted'}`).join('. ')}>
    {ticks.map((t) => <g key={t}><line x1={L} x2={W} y1={y(t)} y2={y(t)} stroke="var(--line)" /><text x={L - 5} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--soft)">{hhmm(t + 1080)}</text></g>)}
    {days.map((x, i) => <g key={x.d}>{x.s && <rect x={L + i * w + w * 0.2} width={w * 0.6} y={y(at(x.s.bed))} height={Math.max(3, y(at(x.s.bed) + minsAsleep(x.s)) - y(at(x.s.bed)))} rx="4" fill="var(--mark)"><title>{`${niceDay(x.d)}: ${x.s.bed} to ${x.s.up}`}</title></rect>}<text x={L + i * w + w / 2} y={H - 4} textAnchor="middle" fontSize="11" fontWeight={x.d === today ? 700 : 400} fill="var(--soft)">{DAY_NAMES[fromKey(x.d).getDay()][0]}</text></g>)}
  </svg>;
}

const OFF = [15, 30, 45, 60, 90];
/** The bedside screen: warm, dim, and with nothing on it that wants anything from you. */
export function Night({ go }: { go: Go }) {
  const st = useStore(), am = useAmbient(), now = useNow(10_000), plan = st.profile.sleep, on = am.on && am.slot === 'night', mix = am.mixes.night;
  const [dim, setDim] = useState(local.get('night.dim', 0.35)), [len, setLen] = useState<number>(local.get('night.off', 45));
  const d = new Date(now), next = (t: string) => { const x = new Date(now); x.setHours(Math.floor(mins(t) / 60), mins(t) % 60, 0, 0); if (x.getTime() <= now + 60_000) x.setDate(x.getDate() + 1); return x.getTime(); };
  const [wake, setWake] = useState(() => (am.wake ? new Date(am.wake).toTimeString().slice(0, 5) : plan ? wakeOn(plan, d.getHours() >= 12 ? addDays(dayKey(), 1) : dayKey()) : DEFAULT_SLEEP.wake));
  useEffect(() => { document.documentElement.dataset.night = '1'; return () => { delete document.documentElement.dataset.night; }; }, []);
  // Falling asleep to something needs a much longer fade than turning it off does.
  const start = () => { play('night', 8); local.set('night.off', len); setTimeout(() => sleepIn(len, Math.min(600, len * 20)), 9000); };
  const chips = (list: { name: string; mix: typeof mix }[], slot: 'night' | 'wake', label: string) => <div className="flex flex-wrap gap-2" role="group" aria-label={label}>{list.map((m) => <button key={m.name} type="button" className="chip" aria-pressed={sameMix(m.mix, am.mixes[slot])} onClick={() => setMix(slot, m.mix)}>{m.name}</button>)}</div>;
  return (
    <div className="floor min-h-full"><div className="fixed inset-0 z-50 pointer-events-none bg-black" style={{ opacity: dim }} aria-hidden="true" />
      <div className="max-w-xl mx-auto px-4 py-6 grid gap-7">
        <div className="text-center"><h1 className="sr-only">Night mode</h1><p className="wide text-[4rem] leading-none" role="timer" aria-label="The time">{d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</p>{plan && <p className="text-soft mt-2">Up at {wakeOn(plan, d.getHours() >= 12 ? addDays(dayKey(), 1) : dayKey())}</p>}</div>
        <label className="grid grid-cols-[5rem_1fr] items-center gap-3">Dimmer<input type="range" className="slider" min={0} max={0.8} step={0.05} value={dim} style={{ ['--v' as string]: `${(dim / 0.8) * 100}%` }} aria-valuetext={`${Math.round((dim / 0.8) * 100)}%`} onChange={(e) => { const v = Number(e.target.value); setDim(v); local.set('night.dim', v); }} /></label>
        <section><h2 className="h-sec mb-3">Something to listen to</h2>{chips(NIGHT_MIXES, 'night', 'Night sounds')}<div className="mt-2"><SavedMixes mix={mix} onPick={(m) => setMix('night', m)} save={false} /></div>
          <p className="mt-4 mb-2">Fade away over</p><Choice label="Fade away over" value={len} onChange={(v) => { setLen(v); if (on) sleepIn(v, Math.min(600, v * 20)); }} options={OFF.map((m) => ({ id: m, name: `${m} min` }))} />
          <button className="btn w-full mt-4" onClick={() => (on ? stop(4) : start())}>{on ? <><Square size={17} aria-hidden="true" />Stop</> : <><Play size={17} aria-hidden="true" />Play</>}</button>{on && <div className="mt-2"><Volume /></div>}</section>
        <section><div className="flex items-center justify-between gap-4"><div><h2 className="h-sec">Wake-up sounds</h2><p className="text-soft">Silent at first, then louder over ten minutes.</p></div><Switch label="Wake-up sounds" on={!!am.wake} onChange={(v) => { wakeAt(v ? next(wake) : null); if (v) toast(`They’ll be at full volume by ${wake}`); }} /></div>
          <div className="mt-3 flex items-center gap-3"><span>By</span><Time label="Wake-up sounds by" value={wake} onChange={(v) => { setWake(v); if (am.wake) wakeAt(next(v)); }} /></div><div className="mt-3">{chips(WAKE_MIXES, 'wake', 'Wake-up sounds to use')}</div>
          <p className="text-soft text-[0.9375rem] mt-3">Keep your usual alarm on as well. This needs Wellness to stay open and the phone charging, and a phone can always decide otherwise.</p></section>
        <section><h2 className="h-sec mb-2">Or be talked to sleep</h2><div className="grid gap-2">{MEDITATIONS.filter((m) => m.story || m.id === 'letgo').map((m) => <button key={m.id} className="btn !justify-between" onClick={() => go(`/breathe/${m.id}`)}><span>{m.name}</span><span className="text-soft font-normal">{m.mins[0]} min</span></button>)}<button className="btn btn-quiet" onClick={() => go('/journal?new=dump')}>Something on your mind? Write it down</button></div></section>
      </div></div>
  );
}
