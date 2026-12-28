import { Check, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { addDays, dayKey } from '../core/dates';
import { approvedApps, countingPulls, DEFAULT_SITES, guardReady, listApps, openPermission, ownApps, refreshGuard, setApprovedApps, setCounting, siteOf, topPulls, useGuard, type AppInfo } from '../app/guard';
import { isAndroid, isDesktop, isPreview, local } from '../app/platform';
import { put, setProfile, useStore } from '../app/store';
import { Choice, Sheet, Switch, toast } from './bits';

/** `subject` is the one you're about to study. It can have its own list, or share the usual one. */
export function DeepSetup({ away, onAway, subject }: { away: boolean; onAway: (v: boolean) => void; subject?: string }) {
  const st = useStore(), s = subject ? st.get('subject', subject) : undefined, [, bump] = useState(0);
  useEffect(() => { void refreshGuard(); }, []);
  const own = !!s && (!!s.sites || ownApps(subject!) !== null), key = own ? subject : undefined;
  const flip = (on: boolean) => { put(subject!, 'subject', { ...s!, sites: on ? st.profile.sites ?? DEFAULT_SITES : undefined }); setApprovedApps(on ? approvedApps() : null, subject); bump((x) => x + 1); };
  return <div className="panel mt-3 grid gap-4">
    {s && <label className="flex items-center justify-between gap-4 pb-3 border-b border-line"><span><span className="font-medium">A separate list for {s.name}</span><span className="block text-soft text-[0.9375rem]">{own ? 'What you approve below only counts for this subject.' : 'It uses your usual list at the moment.'}</span></span><Switch label={`A separate list for ${s.name}`} on={own} onChange={flip} /></label>}
    <div key={key ?? 'usual'}>{isAndroid ? <Phone away={away} onAway={onAway} subject={key} /> : isDesktop ? <Windows subject={key} /> : <Computer subject={key} />}</div><Pulls /></div>;
}
/** Which things interrupt you, if you'd like to know. Counted here and nowhere else. */
export function Pulls() {
  const [on, setOn] = useState(countingPulls()), l = on ? topPulls(addDays(dayKey(), -28)).slice(0, 5) : [], max = l[0]?.n ?? 1;
  return <div className="pt-3 border-t border-line"><label className="flex items-center justify-between gap-4"><span><span className="font-medium">Count what pulls me away</span><span className="block text-soft text-[0.9375rem]">Kept on this device only. Never synced, never in a backup, and switching it off deletes it.</span></span><Switch label="Count what pulls me away" on={on} onChange={(v) => { setCounting(v); setOn(v); }} /></label>
    {on && (l.length ? <ul className="grid gap-2 mt-3" aria-label="Most often in the last four weeks">{l.map((x) => <li key={x.id} className="grid grid-cols-[1fr_auto] gap-x-3"><span className="truncate">{x.label}</span><span className="text-soft">{x.n} time{x.n === 1 ? '' : 's'}</span><span className="col-span-2 h-2 rounded-full bg-sunk overflow-hidden"><span className="block h-full rounded-full" style={{ width: `${(x.n / max) * 100}%`, background: 'var(--mark)' }} /></span></li>)}</ul> : <p className="text-soft mt-2">Nothing yet. The next time something pulls you out of deep focus, it’ll be counted.</p>)}</div>;
}
function Step({ done, title, about, onDo, label }: { done: boolean; title: string; about: string; onDo: () => void; label: string }) {
  return <li className="flex items-center gap-3 py-3"><span className={`grid place-items-center size-7 rounded-full shrink-0 ${done ? 'bg-[#1e8a4c] text-white' : 'border-2 border-[var(--control)]'}`}>{done && <Check size={17} aria-label="Done" />}</span><span className="flex-1"><span className="font-medium block">{title}</span><span className="text-soft text-[0.9375rem]">{about}</span></span>{!done && <button type="button" className="btn btn-sm" onClick={onDo}>{label}</button>}</li>;
}
function Phone({ away, onAway, subject }: { away: boolean; onAway: (v: boolean) => void; subject?: string }) {
  const g = useGuard(), ok = guardReady(g);
  const [apps, setApps] = useState(approvedApps(subject)), [pick, setPick] = useState(false), [quiet, setQuiet] = useState(local.get('study.dnd', true));
  return (
    <div className="grid gap-4">
      {!ok && g.checked && <div><h3 className="font-semibold">Two switches to turn on first</h3><p className="text-soft text-[0.9375rem]">Until both are on, only reminders are held.</p>
        <ol className="rows"><Step done={g.usage} title="Usage access" about="So Wellness can see which app is open" label="Open" onDo={() => void openPermission('usage')} /><Step done={g.overlay} title="Display over other apps" about="So it can bring you back" label="Open" onDo={() => void openPermission('overlay')} /></ol>
        <details><summary className="min-h-11 flex items-center text-link">It’s greyed out, or says “restricted setting”</summary><p>Android 15 and newer block these for apps installed outside the Play Store until you say otherwise. Try the switch once, then open <button type="button" className="underline text-link" onClick={() => void openPermission('app')}>Wellness in your phone’s settings</button>, tap the three dots at the top and choose <b>Allow restricted settings</b>. Then come back here.</p></details></div>}
      <div><h3 className="font-semibold mb-2">What are you studying on?</h3><Choice label="What are you studying on?" value={away ? 1 : 0} onChange={(v: number) => onAway(!!v)} options={[{ id: 1, name: 'Paper or a PC' }, { id: 0, name: 'This phone' }]} /><p className="text-soft text-[0.9375rem] mt-1.5">{away ? 'Then this phone doesn’t need to do anything. Only calls, the clock and Settings will open.' : 'Calls, the clock and Settings always open. So does anything you approve.'}</p></div>
      {!away && <button type="button" className="btn" onClick={() => setPick(true)}>{apps.length ? `${apps.length} app${apps.length === 1 ? '' : 's'} approved` : 'Choose apps to approve'}</button>}
      <div><label className="flex items-center justify-between gap-4"><span><span className="font-medium">Silence other notifications</span><span className="block text-soft text-[0.9375rem]">Uses Do Not Disturb. Calls follow your phone’s own rules for it.</span></span><Switch label="Silence other notifications" on={quiet} onChange={(v) => { setQuiet(v); local.set('study.dnd', v); }} /></label>{quiet && !g.dnd && g.checked && <button type="button" className="btn btn-sm mt-2" onClick={() => void openPermission('dnd')}>Allow Do Not Disturb</button>}</div>
      {!away && <p className="text-soft text-[0.9375rem]">Android doesn’t show Wellness which website you’re on, so approving a browser approves every site in it.</p>}
      {pick && <AppPicker value={apps} onClose={() => setPick(false)} onChange={(a) => { setApps(a); setApprovedApps(a, subject); }} />}
    </div>
  );
}
function AppPicker({ value, onChange, onClose, foot }: { foot?: string; value: AppInfo[]; onChange: (a: AppInfo[]) => void; onClose: () => void }) {
  const [all, setAll] = useState<AppInfo[] | null>(null), [q, setQ] = useState('');
  useEffect(() => { listApps().then(setAll, () => { setAll([]); toast('Couldn’t list your apps'); }); }, []);
  const has = (id: string) => value.some((a) => a.id === id), list = (all ?? []).filter((a) => a.label.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => Number(has(b.id)) - Number(has(a.id)));
  return <Sheet title={isDesktop ? "Programs you study with" : "Apps you study with"} onClose={onClose}><input className="field mb-2" type="search" aria-label="Search apps" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} />{!all && <p className="py-3">Listing your {isDesktop ? 'programs' : 'apps'}…</p>}<div className="rows">{list.map((a) => <label key={a.id} className="flex items-center justify-between gap-4 py-3"><span className="font-medium">{a.label}</span><Switch label={a.label} on={has(a.id)} onChange={(v) => onChange(v ? [...value, a] : value.filter((x) => x.id !== a.id))} /></label>)}</div>{all && !list.length && <p className="py-3 text-soft">No {isDesktop ? 'program' : 'app'} by that name.</p>}{all && foot && <p className="pt-3 text-soft">{foot}</p>}</Sheet>;
}
function Sites({ note, subject }: { note: string; subject?: string }) {
  const st = useStore(), s = subject ? st.get('subject', subject) : undefined, sites = s?.sites ?? st.profile.sites ?? DEFAULT_SITES;
  const save = (l: string[]) => (s ? put(subject!, 'subject', { ...s, sites: l }) : setProfile({ sites: l }));
  const [t, setT] = useState('');
  const add = () => { const x = siteOf(t); if (!x) { toast('Type a website, like bbc.co.uk'); return; } if (!sites.includes(x)) save([...sites, x]); setT(''); };
  return (
      <div><h3 className="font-semibold mb-2">Websites that stay open</h3>
        <ul className="flex flex-wrap gap-2 mb-3">{sites.map((x) => <li key={x} className="chip !pr-1">{x}<button type="button" className="grid place-items-center size-9 rounded-full" aria-label={`Remove ${x}`} onClick={() => save(sites.filter((y) => y !== x))}><X size={16} /></button></li>)}</ul>
        <div className="flex gap-2"><input className="field flex-1 min-w-0" aria-label="Add a website" placeholder="bbc.co.uk" value={t} autoCapitalize="none" spellCheck={false} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} /><button type="button" className="btn" onClick={add}>Add</button></div>
        <p className="text-soft text-[0.9375rem] mt-2">Everything under a site counts, so bbc.co.uk covers news.bbc.co.uk. {note}</p></div>
  );
}
function Windows({ subject }: { subject?: string }) {
  const g = useGuard();
  const [apps, setApps] = useState(approvedApps(subject)), [pick, setPick] = useState(false);
  return (
    <div className="grid gap-4">
      {g.checked && g.kind === 'none' && <p className="text-bad" role="alert">Part of Wellness is missing, so only reminders are held. Antivirus programs sometimes remove wellness-watch.exe. Install Wellness again to put it back.</p>}
      <div><h3 className="font-semibold mb-2">Programs you study with</h3><button type="button" className="btn" onClick={() => setPick(true)}>{apps.length ? `${apps.length} program${apps.length === 1 ? '' : 's'} approved` : 'Choose programs to approve'}</button><p className="text-soft text-[0.9375rem] mt-2">Any other program is minimised, never closed. File Explorer, Notepad, Calculator, Settings and the rest of Windows always open.</p></div>
      <Sites subject={subject} note="On any other site, Wellness comes to the front. Sign-in pages, new tabs and files always work." />
      <p className="text-soft text-[0.9375rem]">This works in Firefox, Edge, Chrome, Brave and Opera. In a browser whose address bar it can’t read, every site stays open. To stop pop-ups from other programs, press <b>Windows + N</b> and turn on Do not disturb.</p>
      {pick && <AppPicker value={apps} foot="Not here? Open it, then come back to this list." onClose={() => setPick(false)} onChange={(a) => { setApps(a); setApprovedApps(a, subject); }} />}
    </div>
  );
}
function Computer({ subject }: { subject?: string }) {
  const g = useGuard();
  return (
    <div className="grid gap-4">
      {g.checked && g.kind !== 'extension' && !isPreview && <p><b>The Windows app does this without an extension</b>, in any main browser, and holds back other programs too. <a target="_blank" rel="noreferrer" href="https://github.com/yedraken/wellness/releases/latest">Get it here</a>.</p>}
      {g.kind === 'extension' ? <p className="flex items-center gap-2 font-medium"><Check className="text-good" aria-hidden="true" />The browser extension is on.</p>
        : isPreview ? <p>This preview can’t hold back websites. The real app can. You can still see how the list works.</p>
          : g.checked && <div><h3 className="font-semibold">Or stay in the browser and add the extension</h3><p className="text-soft text-[0.9375rem]">A web page isn’t allowed to control other sites, so this needs a small helper in Chrome or Edge. Until it’s in, only reminders are held.</p>
            <ol className="list-decimal pl-5 grid gap-1.5 mt-2"><li>Download <b>wellness-focus-extension.zip</b> from the <a target="_blank" rel="noreferrer" href="https://github.com/yedraken/wellness/releases/latest">releases page</a> and unzip it somewhere it can stay.</li><li>Open <b>chrome://extensions</b> (or <b>edge://extensions</b>) and turn on <b>Developer mode</b>.</li><li>Choose <b>Load unpacked</b>, pick the folder, then reload this page.</li></ol></div>}
      <Sites subject={subject} note="Google and Microsoft sign-in pages always work, and so do files on your computer." />
      <p className="text-soft text-[0.9375rem]">It can’t hold back Windows programs like Steam or Discord. For their pop-ups, press <b>Windows + N</b> and turn on Do not disturb.</p>
    </div>
  );
}
