import { Maximize2, Play, Square, Trash2, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { track } from '../core/music';
import { CALM_MIXES, FOCUS_NOISE, isTrack, mixName, sameMix, SCENES, SOUNDS, VIBES, withSound, type Mix, type SoundId } from '../core/sounds';
import { play, setLevel, setLively, setMix, setPulse, setVolume, sleepIn, stop, useAmbient, type Slot } from '../app/ambient';
import { isAndroid, isDesktop } from '../app/platform';
import { put, remove, restore, uid, useStore } from '../app/store';
import { setVoiceLevel, voiceLevel } from '../app/voice';
import { Choice, Page, Switch, toast } from './bits';
import { Back } from './Plan';
import { Scenery } from './Scene';
import { useNow } from './Session';

const Slider = ({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) => <input type="range" className="slider" min={0.05} max={1} step={0.05} value={value} aria-label={label} aria-valuetext={`${Math.round(value * 100)}%`} style={{ ['--v' as string]: `${((value - 0.05) / 0.95) * 100}%` }} onChange={(e) => onChange(Number(e.target.value))} />;

export function Mixer({ slot }: { slot: Slot }) {
  const { mixes } = useAmbient(), mix = mixes[slot];
  const flip = (id: SoundId) => { const { [id]: had, ...rest } = mix; setMix(slot, had ? rest : withSound(mix, id, isTrack(id) ? 0.7 : 0.5)); };
  return (
    <div className="grid gap-5">{[...new Set(SOUNDS.map((s) => s.group))].map((g) => <section key={g}><h3 className="font-semibold mb-1">{g}</h3><div className="rows border-y border-line">
      {SOUNDS.filter((s) => s.group === g).map((s) => <div key={s.id} className="py-2.5"><div className="flex items-center justify-between gap-4"><span><span className="font-medium">{s.name}</span><span className="block text-soft text-[0.9375rem]">{s.about}</span></span><Switch label={s.name} on={!!mix[s.id]} onChange={() => flip(s.id)} /></div>{!!mix[s.id] && <Slider label={`${s.name} level`} value={mix[s.id]!} onChange={(v) => setMix(slot, { ...mix, [s.id]: v })} />}</div>)}</div></section>)}</div>
  );
}
const pulses = (m: Mix) => (Object.keys(m) as SoundId[]).some((k) => isTrack(k) && track(k).pulse);
export function PulsePicker({ mix }: { mix: Mix }) {
  const { pulse } = useAmbient();
  if (!pulses(mix)) return null;
  return <div className="mt-4"><h3 className="font-semibold mb-2">Focus pulse</h3><Choice label="Focus pulse" value={pulse} onChange={setPulse} options={[{ id: 0, name: 'Off' }, { id: 1, name: 'Low' }, { id: 2, name: 'Medium' }, { id: 3, name: 'High' }]} /><p className="text-soft text-[0.9375rem] mt-1.5">A fast, even flutter inside the music, about 16 times a second and in time with the beat. Turn it down if it bothers you.</p></div>;
}
/** How much is going on. Shown for anything with an arrangement. */
export function EnergyPicker({ mix }: { mix: Mix }) {
  const { lively } = useAmbient();
  if (!(Object.keys(mix) as SoundId[]).some(isTrack)) return null;
  return <div className="mt-4"><h3 className="font-semibold mb-2">Energy</h3><Choice label="Energy" value={lively} onChange={setLively} options={[{ id: 0, name: 'Calm' }, { id: 1, name: 'Steady' }, { id: 2, name: 'Full' }]} /><p className="text-soft text-[0.9375rem] mt-1.5">Calm keeps to a few parts. Full brings in the whole band.</p></div>;
}
type Preset = { name: string; mix: Mix };
const Chips = ({ list, mix, onPick, label }: { list: Preset[]; mix: Mix; onPick: (m: Mix) => void; label: string }) => <div className="flex flex-wrap gap-2" role="group" aria-label={label}>{list.map((p) => <button type="button" key={p.name} className="chip" aria-pressed={sameMix(p.mix, mix)} onClick={() => onPick(p.mix)}>{p.name}</button>)}</div>;
/** Ready-made mixes, with your own underneath. Used before studying and meditating. */
export function SoundPicker({ slot, title }: { slot: 'study' | 'calm'; title: string }) {
  const st = useAmbient(), mix = st.mixes[slot], on = st.on && st.slot === slot, any = Object.keys(mix).length > 0;
  const groups: [string, Preset[]][] = slot === 'study' ? [...VIBES.map((v): [string, Preset[]] => [v.name, v.list]), ['Steady noise', FOCUS_NOISE]] : [['', CALM_MIXES]];
  const mine = useStore().list('mix'), places = SCENES.filter((x) => slot === 'calm' || x.good === 'focus');
  if (slot === 'study') groups.push(['Places', places]); else groups[0][1] = [...CALM_MIXES, ...places.filter((x) => x.good === 'rest')];
  const own = any && !groups.some(([, l]) => l.some((p) => sameMix(p.mix, mix))) && !mine.some((m) => sameMix(m.mix, mix));
  return (
    <section>
      <div className="flex items-center justify-between gap-3 mb-2"><h2 className="h-sec">{title}</h2>{any && <button type="button" className="btn btn-sm" onClick={() => (on ? stop() : play(slot))}>{on ? <><Square size={16} aria-hidden="true" />Stop</> : <><Play size={16} aria-hidden="true" />Listen</>}</button>}</div>
      <div className="grid gap-3">{groups.map(([name, list]) => <div key={name}>{name && <p className="text-soft mb-1.5">{name}</p>}<Chips label={name || title} list={list} mix={mix} onPick={(m) => setMix(slot, m)} /></div>)}
        <div className="flex gap-2"><button type="button" className="chip" aria-pressed={!any} onClick={() => setMix(slot, {})}>No sound</button>{own && <span className="chip" aria-pressed="true">Your mix</span>}</div><SavedMixes mix={mix} onPick={(m) => setMix(slot, m)} save={own} /></div>
      <EnergyPicker mix={mix} /><PulsePicker mix={mix} />
      <details className="mt-1"><summary className="min-h-11 flex items-center text-link">Mix your own</summary><Mixer slot={slot} /></details>
    </section>
  );
}
/** Music, everything else and the spoken voice, each at its own level. */
export function Levels() {
  const { levels } = useAmbient(), [voice, setV] = useState(voiceLevel());
  const row = (name: string, v: number, on: (v: number) => void) => <label className="grid grid-cols-[6.5rem_1fr] items-center gap-3"><span>{name}</span><Slider label={`${name} level`} value={v} onChange={on} /></label>;
  return <div>{row('Music', levels.music, (v) => setLevel('music', v))}{row('Sounds', levels.ambience, (v) => setLevel('ambience', v))}{row('Spoken voice', voice, (v) => { setV(v); setVoiceLevel(v); })}</div>;
}
/** Mixes you've named. As many as you like, and they follow you to your other devices. */
export function SavedMixes({ mix, onPick, save = true }: { mix: Mix; onPick: (m: Mix) => void; save?: boolean }) {
  const l = useStore().list('mix').sort((a, b) => a.made - b.made), [naming, setNaming] = useState(false), [name, setName] = useState(''), kept = l.some((m) => sameMix(m.mix, mix)), any = Object.keys(mix).length > 0;
  const keep = () => { if (!name.trim()) return; put(uid(), 'mix', { name: name.trim(), mix, made: Date.now() }); setName(''); setNaming(false); toast('Mix saved'); };
  if (!l.length && !(save && any)) return null;
  return <div>{l.length > 0 && <ul className="flex flex-wrap gap-2" aria-label="Your mixes">{l.map((m) => <li key={m.id} className="chip !p-0 max-w-full" data-on={sameMix(m.mix, mix)}><button type="button" className="min-h-11 pl-3.5 pr-1 min-w-0 truncate" aria-pressed={sameMix(m.mix, mix)} onClick={() => onPick(m.mix)}>{m.name}</button><button type="button" className="grid place-items-center size-10 shrink-0" aria-label={`Delete ${m.name}`} onClick={() => { remove(m.id); toast(`${m.name} deleted`, () => restore(m.id)); }}><Trash2 size={15} /></button></li>)}</ul>}
    {save && any && !kept && (naming ? <div className="flex gap-2 mt-2"><input className="field flex-1 min-w-0" autoFocus aria-label="Name this mix" placeholder="Sunday revision" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); keep(); } }} /><button type="button" className="btn" disabled={!name.trim()} onClick={keep}>Save</button></div> : <button type="button" className="btn btn-quiet btn-sm -ml-3" onClick={() => setNaming(true)}>Save this mix</button>)}</div>;
}
/** Six places to be. Tap one to hear it, or open it to fill the screen. */
export function ScenePicker({ mix, onPick, go }: { mix: Mix; onPick: (m: Mix) => void; go: (r: string) => void }) {
  return <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">{SCENES.map((x) => { const on = sameMix(x.mix, mix); return <li key={x.id} className="relative"><button type="button" className="floor w-full rounded-md overflow-hidden text-left block" aria-pressed={on} style={{ outline: on ? '3px solid #f2b807' : undefined, outlineOffset: 2 }} onClick={() => onPick(x.mix)}><span className="block h-24"><Scenery id={x.id} still /></span><span className="block p-2.5"><span className="block font-semibold leading-tight">{x.name}</span><span className="block text-soft text-[0.875rem] leading-snug mt-0.5">{x.about}</span></span></button><button type="button" className="icon-btn floor absolute top-1.5 right-1.5 !size-10 !bg-rubber/80" aria-label={`Fill the screen with ${x.name}`} onClick={() => go(`/scene/${x.id}`)}><Maximize2 size={17} /></button></li>; })}</ul>;
}
export function Volume() {
  const { volume } = useAmbient();
  return <label className="flex items-center gap-3"><Volume2 size={20} className="shrink-0 text-soft" aria-hidden="true" /><Slider label="Volume" value={volume} onChange={setVolume} /></label>;
}
const left = (ms: number) => { const m = Math.ceil(ms / 60_000); return m > 1 ? `${m} minutes` : 'a minute'; };
function SavedOnes(p: { mix: Mix; onPick: (m: Mix) => void }) { const own = useStore().list('mix').length > 0, any = Object.keys(p.mix).length > 0; return own || any ? <section><h2 className="h-sec mb-2">Your mixes</h2>{!own && <p className="text-soft">Like what’s playing? Save it under a name of your own.</p>}<SavedMixes {...p} /></section> : null; }
export function Sounds({ go }: { go: (r: string) => void }) {
  const st = useAmbient(), slot = st.on ? st.slot : 'free', on = st.on;
  const now = useNow(15_000, !!st.until);
  const [mins, setMins] = useState<number | null>(null);
  const pick = (m: Mix) => { if (st.on && st.slot !== 'free') stop(); setMix('free', m); play('free'); };
  const any = Object.keys(st.mixes[slot]).length > 0;
  return (
    <Page title="Sounds" back={<Back to="/mind" name="Mind" go={go} />}>
      <div className="grid pc:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-x-12 gap-y-8 items-start">
        <div className="grid gap-7 pc:sticky pc:top-6">
          <section className="floor rounded-md p-5">
            <p className="text-soft">{on ? (st.loading ? 'Getting it ready' : 'Playing') : 'Ready to play'}</p><h2 className="wide text-[1.5rem] mt-0.5 mb-3" aria-live="polite">{mixName(st.mixes[slot])}</h2>
            <button className={`btn w-full ${on ? '' : 'btn-go'}`} disabled={!any} onClick={() => (on ? stop() : play('free'))}>{on ? <><Square size={18} aria-hidden="true" />Stop</> : <><Play size={18} aria-hidden="true" />Play</>}</button>
            {st.failed && <p className="mt-2" role="alert">That one couldn’t load. Check your connection and try again.</p>}
            <div className="mt-3"><Volume /></div>
            <details><summary className="min-h-11 flex items-center text-link">Separate levels</summary><Levels /></details>
            <p className="font-medium mt-3 mb-2">Fade out after</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Fade out after">{[null, 15, 30, 60].map((m) => <button key={String(m)} className="chip" disabled={!on} aria-pressed={on && (st.until ? mins === m : m === null)} onClick={() => { setMins(m); sleepIn(m); }}>{m ? `${m} min` : 'Never'}</button>)}</div>
            <EnergyPicker mix={st.mixes[slot]} /><PulsePicker mix={st.mixes[slot]} />
            {st.until && <p className="text-soft mt-2">Stops in {left(st.until - now)}.</p>}
          </section>
          <p className="text-soft">Keep it low enough that you’d still hear someone talking to you, especially in headphones. {isAndroid || isDesktop ? 'Everything here works offline.' : 'Music works offline once you’ve played it.'}</p>
        </div>
        <div className="grid gap-7 min-w-0">
          <section><h2 className="h-sec">Places</h2><p className="text-soft mb-3">Whole soundscapes, each with a picture that can fill the screen.</p><ScenePicker mix={st.mixes[slot]} onPick={pick} go={go} /></section>
          <SavedOnes mix={st.mixes[slot]} onPick={pick} />
          <section><h2 className="h-sec">Focus music</h2><p className="text-soft mb-3">Real instruments, arranged as it plays, so it moves without ever jumping out at you.</p><div className="grid gap-4">{VIBES.map((v) => <div key={v.name}><h3 className="font-semibold mb-1.5">{v.name}</h3><Chips label={v.name} list={v.list} mix={st.mixes[slot]} onPick={pick} /></div>)}</div></section>
          <section><h2 className="h-sec mb-2">Steady noise</h2><Chips label="Steady noise" list={FOCUS_NOISE} mix={st.mixes[slot]} onPick={pick} /></section>
          <section><h2 className="h-sec mb-2">To calm down</h2><Chips label="To calm down" list={CALM_MIXES} mix={st.mixes[slot]} onPick={pick} /></section>
          <section><h2 className="h-sec mb-3">Mix your own</h2><Mixer slot={slot} /></section>
          <details><summary className="min-h-11 inline-flex items-center text-link">Who recorded the instruments</summary><p className="max-w-[65ch]">The music was made for this app from recordings, cut, layered and mixed. Piano: <a href="https://github.com/sfzinstruments/SalamanderGrandPiano" target="_blank" rel="noreferrer">Salamander Grand Piano</a> by Alexander Holm, <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a>. Electric piano: based on <a href="https://github.com/sfzinstruments/jlearman.jRhodes3d" target="_blank" rel="noreferrer">jRhodes3d</a> by Jeff Learman, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Drums, strings, bass, guitars and percussion are free for anyone to use, from Virtuosity Drums, Versilian Studios, Karoryfer Lecolds and FreePats. Thank you to all of them.</p></details>
        </div>
      </div>
    </Page>
  );
}
