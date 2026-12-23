import { Trash2 } from 'lucide-react';
import { useRef, useState, useSyncExternalStore } from 'react';
import { exercise, midName } from '../core/exercises';
import { dayKey, niceDay } from '../core/dates';
import { canUseFolder, connectGithub, disconnectGithub, exportBackup, folderName, forgetFolder, githubRepo, importBackup, onSync, pickFolder, syncNow, syncOn, syncState } from '../app/sync';
import { isPreview, local } from '../app/platform';
import { setSound, soundOn } from '../app/sound';
import { endSample, eraseAll, isSample, setPref, setProfile, startSample, uid, useStore } from '../app/store';
import { Choice, Page, Sheet, Switch, toast } from './bits';
import { GymSwitch, KitPicker, kitSummary } from './Kit';

export function BandEditor() {
  const { profile } = useStore();
  const bands = [...profile.bands].sort((a, b) => a.tier - b.tier);
  const save = (b: typeof bands) => setProfile({ bands: b.map((x, i) => ({ ...x, tier: i + 1 })) });
  return (
    <div><p className="text-soft mb-2">Lightest first. Colours vary between brands, so match yours. These are for long loops, about 41 inches.</p>
      <ul className="rows border-y border-line">{bands.map((b, i) => <li key={b.id} className="flex items-center gap-2 py-2"><input type="color" className="size-11 shrink-0 rounded-lg bg-transparent" aria-label={`Colour of ${b.name}`} value={b.colour} onChange={(e) => save(bands.map((x) => (x.id === b.id ? { ...x, colour: e.target.value } : x)))} /><input className="field min-w-0 flex-1" aria-label={`Name of band ${i + 1}`} value={b.name} maxLength={24} onChange={(e) => save(bands.map((x) => (x.id === b.id ? { ...x, name: e.target.value } : x)))} /><button type="button" className="btn btn-sm !px-3" disabled={!i} aria-label={`${b.name} is lighter`} onClick={() => { const n = [...bands]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; save(n); }}>↑</button><button type="button" className="icon-btn" aria-label={`Remove ${b.name}`} onClick={() => { const old = bands; save(bands.filter((x) => x.id !== b.id)); toast(`${b.name} removed`, () => save(old)); }}><Trash2 size={19} /></button></li>)}</ul>
      <button type="button" className="btn btn-sm mt-3" onClick={() => save([...bands, { id: uid(), name: 'Blue', colour: '#1F55C4', tier: 99 }])}>Add a band</button>
      <label className="flex items-center justify-between gap-4 mt-4"><span>I have a door anchor or somewhere safe to fix a band<span className="block text-soft text-[0.9375rem]">Adds pulldowns, face pulls and chest presses</span></span><Switch label="I have an anchor" on={profile.hasAnchor} onChange={(v) => setProfile({ hasAnchor: v })} /></label></div>
  );
}
export function Settings({ go }: { go: (r: string) => void }) {
  const { profile } = useStore();
  const [sheet, setSheet] = useState<'gym' | 'bands' | 'erase' | null>(null);
  const [theme, setT] = useState(local.get<'auto' | 'light' | 'dark'>('theme', 'auto')); const [snd, setSnd] = useState(soundOn());
  const file = useRef<HTMLInputElement>(null);
  const avoid = Object.entries(profile.avoid).filter(([, d]) => d > dayKey());
  const swaps = Object.entries(profile.swaps), hid = Object.keys(profile.prefs).filter((id) => profile.prefs[id].hide);
  return (
    <Page title="Settings">
      <div className="grid pc:grid-cols-2 gap-x-12 gap-y-9 items-start">
        <div className="grid gap-9">
          <section><h2 className="h-sec mb-1">Your kit</h2><div className="rows border-y border-line">
            <button className="w-full py-3 text-left" onClick={() => setSheet('gym')}><span className="font-semibold block">{profile.gymName || 'My gym'}</span><span className="text-soft">{kitSummary(profile.gym.missing.length)}{profile.gyms.length ? `, and ${profile.gyms.length} other gym${profile.gyms.length === 1 ? '' : 's'}` : ''}</span></button>
            <button className="w-full py-3 text-left" onClick={() => setSheet('bands')}><span className="font-semibold block">Loop bands</span><span className="text-soft">{profile.bands.map((b) => b.name).join(', ') || 'None yet'}</span></button>
            <button className="w-full py-3 text-left" onClick={() => go('/reminders')}><span className="font-semibold block">Reminders</span><span className="text-soft">What, when and how many</span></button></div></section>
          {avoid.length > 0 && <section><h2 className="h-sec mb-1">Left out because it hurt</h2><ul className="rows border-y border-line">{avoid.map(([id, d]) => <li key={id} className="flex items-center justify-between gap-3 py-2"><span>{exercise(id).name}<span className="block text-soft">Until {niceDay(d)}</span></span><button className="btn btn-sm" onClick={() => { const { [id]: _x, ...r } = profile.avoid; setProfile({ avoid: r }); }}>Bring back</button></li>)}</ul></section>}
          {swaps.length > 0 && <section><h2 className="h-sec mb-1">Swaps we’ve remembered</h2><ul className="rows border-y border-line">{swaps.map(([k, to]) => <li key={k} className="flex items-center justify-between gap-3 py-2"><span>{exercise(to).name}<span className="block text-soft">Instead of {midName(exercise(k.split(':')[1]).name)}</span></span><button className="btn btn-sm" onClick={() => { const { [k]: _x, ...r } = profile.swaps; setProfile({ swaps: r }); }}>Undo swap</button></li>)}</ul></section>}
          {hid.length > 0 && <section><h2 className="h-sec mb-1">Never suggested</h2><ul className="rows border-y border-line">{hid.map((id) => <li key={id} className="flex items-center justify-between gap-3 py-2"><span>{exercise(id).name}</span><button className="btn btn-sm" onClick={() => setPref(id, { hide: undefined })}>Allow it</button></li>)}</ul></section>}
          <section><h2 className="h-sec mb-2">This device</h2><p className="mb-2">Appearance</p><Choice label="Appearance" value={theme} onChange={(t) => { setT(t); local.set('theme', t); applyTheme(); }} options={[{ id: 'auto', name: 'Automatic' }, { id: 'light', name: 'Light' }, { id: 'dark', name: 'Dark' }]} /><label className="flex items-center justify-between py-3 mt-2">Sounds<Switch label="Sounds" on={snd} onChange={(v) => { setSnd(v); setSound(v); }} /></label></section>
        </div>
        <div className="grid gap-9">
          <Sync />
          <section><h2 className="h-sec mb-2">Backup file</h2><p className="text-soft mb-3">One file with everything in it. It isn’t encrypted, so treat it like any private document.</p><div className="flex flex-wrap gap-2"><button className="btn btn-sm" onClick={() => void exportBackup().catch(() => toast(isPreview ? 'The preview can’t save files. The real app can' : 'The backup wasn’t saved'))}>Save a backup</button><button className="btn btn-sm" disabled={isSample()} onClick={() => file.current?.click()}>Add from a backup</button><input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) importBackup(f).then((m) => toast(m), (err: Error) => toast(err.message)); }} /></div></section>
          {!isPreview && <section><h2 className="h-sec mb-2">Sample data</h2>{isSample() ? <button className="btn btn-sm" onClick={() => void endSample().then(() => go('/'))}>Leave the sample</button> : <><p className="text-soft mb-3">Look round with eight weeks of made-up training. Yours is kept apart and untouched.</p><button className="btn btn-sm" onClick={() => { startSample(); go('/'); }}>Look round with sample data</button></>}</section>}
          {!isSample() && <section><h2 className="h-sec mb-2">Start again</h2><button className="btn btn-sm btn-bad" onClick={() => setSheet('erase')}>Erase this device</button></section>}
          <p className="text-soft text-[0.9375rem]">Version {__APP_VERSION__}. Wellness gives general fitness information, not medical advice. If you have a health condition, an injury or you’re pregnant, check with a professional before starting.</p>
        </div>
      </div>
      {sheet === 'gym' && <Sheet title="What’s in your gym?" onClose={() => setSheet(null)}><div className="grid gap-6"><KitPicker /><GymSwitch /></div></Sheet>}
      {sheet === 'bands' && <Sheet title="Loop bands" onClose={() => setSheet(null)}><BandEditor /></Sheet>}
      {sheet === 'erase' && <Sheet title="Erase this device?" onClose={() => setSheet(null)}><p className="mb-4">This deletes every workout, weigh-in and setting stored here, and it can’t be undone. {syncOn() ? 'Sync will be turned off first, so your synced copy stays as it is.' : 'You have no sync set up, so save a backup first if you might want any of it.'}</p><div className="grid gap-2"><button className="btn" onClick={() => void exportBackup()}>Save a backup first</button><button className="btn btn-bad" onClick={async () => { await disconnectGithub(); if (folderName()) await forgetFolder(); await eraseAll(); setSheet(null); go('/'); }}>Erase everything here</button></div></Sheet>}
    </Page>
  );
}
function Sync() {
  const s = useSyncExternalStore(onSync, syncState);
  const [repo, setRepo] = useState(''); const [token, setToken] = useState(''); const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false); const [, bump] = useState(0);
  const r = githubRepo(), folder = folderName();
  if (isSample()) return <section><h2 className="h-sec mb-2">Sync</h2><p className="text-soft">Sync is off while you look at sample data.</p></section>;
  return (
    <section><h2 className="h-sec mb-2">Sync your phone and PC</h2>
      {syncOn() && <div className="panel mb-4"><p>{s.busy ? 'Syncing…' : s.last ? `Last synced ${new Date(s.last).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}` : 'Not synced yet'}</p>{s.note && <p className="mt-1">{s.note}</p>}{s.error && <p className="text-bad mt-1" role="alert">{s.error}</p>}<button className="btn btn-sm mt-3" disabled={s.busy} onClick={() => void syncNow(true)}>Sync now</button></div>}
      {r ? <div className="flex items-center justify-between gap-3 border-y border-line py-3"><span><span className="font-semibold block">GitHub</span><span className="text-soft break-all">{r.owner}/{r.name}</span></span><button className="btn btn-sm" onClick={() => void disconnectGithub().then(() => bump((x) => x + 1))}>Disconnect</button></div>
        : <details className="border-y border-line"><summary className="min-h-14 flex items-center font-semibold">Use a private GitHub repository</summary>
          <ol className="list-decimal pl-5 grid gap-1.5 mb-4"><li>Make a new <b>private</b> repository, such as wellness-data. Not the one with the app’s code: that’s public.</li><li><a target="_blank" rel="noreferrer" href="https://github.com/settings/personal-access-tokens/new">Make a token</a> for that repository only, with “Contents: Read and write”.</li><li>Put both in here, on each device.</li></ol>
          <form className="grid gap-3 pb-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(null); const m = await connectGithub(repo, token); setErr(m); setBusy(false); if (!m) { setToken(''); toast('Connected and synced'); } bump((x) => x + 1); }}>
            <label>Repository<input className="field mt-1" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="yourname/wellness-data" autoCapitalize="none" autoCorrect="off" spellCheck={false} /></label><label>Token<input className="field mt-1" type="password" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" /></label>{err && <p className="text-bad" role="alert">{err}</p>}<button className="btn btn-go" disabled={busy}>{busy ? 'Connecting…' : 'Connect'}</button>
            <p className="text-soft text-[0.9375rem]">The token stays on this device: encrypted on Android, in this browser’s storage on a PC. It’s never put in backups.</p></form></details>}
      {canUseFolder && (folder ? <div className="flex items-center justify-between gap-3 border-b border-line py-3"><span><span className="font-semibold block">Folder on this PC</span><span className="text-soft">{folder}</span></span><button className="btn btn-sm" onClick={() => void forgetFolder().then(() => bump((x) => x + 1))}>Stop using</button></div>
        : <div className="border-b border-line py-3"><p className="font-semibold">Folder on this PC</p><p className="text-soft mb-2">Pick one inside Google Drive, Dropbox or OneDrive and it syncs with the rest of your files.</p><button className="btn btn-sm" onClick={() => void pickFolder().then((m) => { if (m) toast(m); bump((x) => x + 1); })}>Choose a folder</button></div>)}
    </section>
  );
}
export function applyTheme() {
  const t = local.get<'auto' | 'light' | 'dark'>('theme', 'auto');
  if (isPreview && t === 'auto' && document.documentElement.dataset.theme) return; // the viewer has already chosen
  document.documentElement.dataset.theme = t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t;
}
