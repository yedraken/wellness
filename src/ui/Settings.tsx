import { Trash2 } from 'lucide-react';
import { useRef, useState, useSyncExternalStore } from 'react';
import { exercise, midName } from '../core/exercises';
import { dayKey, niceDay } from '../core/dates';
import { canUseFolder, connectGithub, disconnectGithub, exportBackup, folderName, lastSaved, forgetFile, forgetFolder, githubRepo, importBackup, onSync, otherDevices, pickFile, pickFolder, placeOf, syncFile, syncNow, syncOn, syncState } from '../app/sync';
import { canLock, MIN_PASSWORD } from '../core/secret';
import { isAndroid, isDesktop, isPreview, local } from '../app/platform';
import { setSound, soundOn } from '../app/sound';
import { endSample, eraseAll, isSample, setPref, setProfile, startSample, uid, useStore } from '../app/store';
import { Choice, Page, Sheet, Switch, toast } from './bits';
import { GymSwitch, HomeKit, kitLine, KitPicker, kitSummary } from './Kit';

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
  const [sheet, setSheet] = useState<'gym' | 'bands' | 'home' | 'erase' | null>(null);
  const [theme, setT] = useState(local.get<'auto' | 'light' | 'dark'>('theme', 'auto')); const [snd, setSnd] = useState(soundOn());
  const avoid = Object.entries(profile.avoid).filter(([, d]) => d > dayKey());
  const swaps = Object.entries(profile.swaps), hid = Object.keys(profile.prefs).filter((id) => profile.prefs[id].hide);
  return (
    <Page title="Settings">
      <div className="grid pc:grid-cols-2 gap-x-12 gap-y-9 items-start">
        <div className="grid gap-9">
          <section><h2 className="h-sec mb-1">Your kit</h2><div className="rows border-y border-line">
            <button className="w-full py-3 text-left" onClick={() => setSheet('gym')}><span className="font-semibold block">{profile.gymName || 'My gym'}</span><span className="text-soft">{kitSummary(profile.gym.missing.length)}{profile.gyms.length ? `, and ${profile.gyms.length} other gym${profile.gyms.length === 1 ? '' : 's'}` : ''}</span></button>
            <button className="w-full py-3 text-left" onClick={() => setSheet('bands')}><span className="font-semibold block">Loop bands</span><span className="text-soft">{profile.bands.map((b) => b.name).join(', ') || 'None yet'}</span></button>
            <button className="w-full py-3 text-left" onClick={() => setSheet('home')}><span className="font-semibold block">At home</span><span className="text-soft">{kitLine('none', profile)}</span></button>
            <button className="w-full py-3 text-left" onClick={() => go('/reminders')}><span className="font-semibold block">Reminders</span><span className="text-soft">What, when and how many</span></button></div></section>
          {avoid.length > 0 && <section><h2 className="h-sec mb-1">Left out because it hurt</h2><ul className="rows border-y border-line">{avoid.map(([id, d]) => <li key={id} className="flex items-center justify-between gap-3 py-2"><span>{exercise(id).name}<span className="block text-soft">Until {niceDay(d)}</span></span><button className="btn btn-sm" onClick={() => { const { [id]: _x, ...r } = profile.avoid; setProfile({ avoid: r }); }}>Bring back</button></li>)}</ul></section>}
          {swaps.length > 0 && <section><h2 className="h-sec mb-1">Swaps we’ve remembered</h2><ul className="rows border-y border-line">{swaps.map(([k, to]) => <li key={k} className="flex items-center justify-between gap-3 py-2"><span>{exercise(to).name}<span className="block text-soft">Instead of {midName(exercise(k.split(':')[1]).name)}</span></span><button className="btn btn-sm" onClick={() => { const { [k]: _x, ...r } = profile.swaps; setProfile({ swaps: r }); }}>Undo swap</button></li>)}</ul></section>}
          {hid.length > 0 && <section><h2 className="h-sec mb-1">Never suggested</h2><ul className="rows border-y border-line">{hid.map((id) => <li key={id} className="flex items-center justify-between gap-3 py-2"><span>{exercise(id).name}</span><button className="btn btn-sm" onClick={() => setPref(id, { hide: undefined })}>Allow it</button></li>)}</ul></section>}
          <section><h2 className="h-sec mb-2">This device</h2><p className="mb-2">Appearance</p><Choice label="Appearance" value={theme} onChange={(t) => { setT(t); local.set('theme', t); applyTheme(); }} options={[{ id: 'auto', name: 'Automatic' }, { id: 'light', name: 'Light' }, { id: 'dark', name: 'Dark' }]} /><label className="flex items-center justify-between py-3 mt-2">Sounds<Switch label="Sounds" on={snd} onChange={(v) => { setSnd(v); setSound(v); }} /></label><label className="flex items-center justify-between gap-4 py-3 border-t border-line"><span>Rewards<span className="block text-soft text-[0.9375rem]">Levels, gym bags, streaks and challenges, on all your devices</span></span><Switch label="Rewards" on={!profile.noRewards} onChange={(v) => setProfile({ noRewards: v ? undefined : true })} /></label></section>
        </div>
        <div className="grid gap-9">
          <Sync />
          <Backup />
          {!isPreview && <section><h2 className="h-sec mb-2">Sample data</h2>{isSample() ? <button className="btn btn-sm" onClick={() => void endSample().then(() => go('/'))}>Leave the sample</button> : <><p className="text-soft mb-3">Look round with eight weeks of made-up training. Yours is kept apart and untouched.</p><button className="btn btn-sm" onClick={() => { startSample(); go('/'); }}>Look round with sample data</button></>}</section>}
          {!isSample() && <section><h2 className="h-sec mb-2">Start again</h2><button className="btn btn-sm btn-bad" onClick={() => setSheet('erase')}>Erase this device</button></section>}
          {!isPreview && <NewVersion />}
          <p className="text-soft text-[0.9375rem]">Version {__APP_VERSION__}. Wellness gives general fitness information, not medical advice. If you have a health condition, an injury or you’re pregnant, check with a professional before starting.</p>
        </div>
      </div>
      {sheet === 'gym' && <Sheet title="What’s in your gym?" onClose={() => setSheet(null)}><div className="grid gap-6"><KitPicker /><GymSwitch /></div></Sheet>}
      {sheet === 'home' && <Sheet title="At home" onClose={() => setSheet(null)}><HomeKit /></Sheet>}
      {sheet === 'bands' && <Sheet title="Loop bands" onClose={() => setSheet(null)}><BandEditor /></Sheet>}
      {sheet === 'erase' && <Sheet title="Erase this device?" onClose={() => setSheet(null)}><p className="mb-4">This deletes every workout, weigh-in and setting stored here, and it can’t be undone. {syncOn() ? 'Sync will be turned off first, so your synced copy stays as it is.' : 'You have no sync set up, so save a backup first if you might want any of it.'}</p><div className="grid gap-2"><button className="btn" onClick={() => void exportBackup()}>Save a backup first</button><button className="btn btn-bad" onClick={async () => { await disconnectGithub(); if (folderName()) await forgetFolder(); if (syncFile()) await forgetFile(); await eraseAll(); setSheet(null); go('/'); }}>Erase everything here</button></div></Sheet>}
    </Page>
  );
}
/** One file with everything in it. A password is offered first, because it's your weight, mood and journal in there. */
function Backup() {
  useSyncExternalStore(onSync, syncState);
  const file = useRef<HTMLInputElement>(null), answer = useRef<(p: string | null) => void>(() => {});
  const [saving, setSaving] = useState(false), [asking, setAsking] = useState(false), [pw, setPw] = useState(''), [again, setAgain] = useState(''), [show, setShow] = useState(false), [busy, setBusy] = useState(false);
  const last = lastSaved(), short = pw.length > 0 && pw.length < MIN_PASSWORD, differ = !show && again !== pw;
  const close = () => { setSaving(false); setPw(''); setAgain(''); };
  const save = async (p: string) => { setBusy(true); try { await exportBackup(p); close(); toast(p ? 'Saved and locked. Keep the password somewhere safe' : 'Backup saved'); } catch { toast(isPreview ? 'The preview can’t save files. The real app can' : 'The backup wasn’t saved'); } setBusy(false); };
  const read = (f: File) => importBackup(f, () => new Promise((ok) => { answer.current = ok; setPw(''); setAsking(true); })).then((m) => m && toast(m), (e: Error) => toast(e.message));
  const Field = ({ label, value, on }: { label: string; value: string; on: (v: string) => void }) => <label className="block">{label}<input className="field mt-1" type={show ? 'text' : 'password'} autoComplete="new-password" value={value} onChange={(e) => on(e.target.value)} /></label>;
  return (
    <section><h2 className="h-sec mb-2">Backup file</h2><p className="text-soft mb-1">One file with everything in it, for a copy you keep yourself. You can lock it with a password.</p><p className="mb-3">{last ? `Last saved ${when(last)}.` : 'You haven’t saved one yet.'}</p>
      <div className="flex flex-wrap gap-2"><button className="btn btn-sm" onClick={() => setSaving(true)}>Save a backup</button><button className="btn btn-sm" disabled={isSample()} onClick={() => file.current?.click()}>Add from a backup</button><input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void read(f); }} /></div>
      {saving && <Sheet title="Save a backup" onClose={close}>
        {canLock() ? <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (pw && !short && !differ) void save(pw); }}><p>It holds your workouts, weight, mood and anything you’ve written. A password keeps it private wherever you put it.</p>
          {Field({ label: 'Password', value: pw, on: setPw })}{!show && Field({ label: 'Same again', value: again, on: setAgain })}
          <label className="flex items-center justify-between gap-4">Show what I’m typing<Switch label="Show the password" on={show} onChange={setShow} /></label>
          <p className="text-soft" role="status">{short ? `At least ${MIN_PASSWORD} characters. A few words in a row are easier to remember.` : pw && differ && again ? 'Those two don’t match yet.' : 'There’s no way to reset it. If you forget it, that backup can’t be opened by anyone.'}</p>
          <button className="btn btn-go" disabled={!pw || short || differ || busy}>{busy ? 'Locking it…' : 'Save it locked'}</button></form> : <p>This browser can’t lock files, so anyone who has the file can read it.</p>}
        <button className="btn w-full mt-2" disabled={busy} onClick={() => void save('')}>Save without a password</button></Sheet>}
      {asking && <Sheet title="This backup is locked" onClose={() => { setAsking(false); answer.current(null); }}><form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); const p = pw; answer.current(p || null); answer.current = () => {}; setAsking(false); setPw(''); }}>{Field({ label: 'Its password', value: pw, on: setPw })}<button className="btn btn-go" disabled={!pw}>Open it</button></form></Sheet>}
    </section>
  );
}
/** Only looks when you ask it to. A browser gets new versions by itself. */
function NewVersion() {
  const [m, setM] = useState<{ text: string; url?: string } | null>(null), [busy, setBusy] = useState(false);
  if (!isAndroid && !isDesktop) return null;
  const look = async () => {
    setBusy(true);
    try {
      const r = await fetch('https://api.github.com/repos/yedraken/wellness/releases/latest', { cache: 'no-store' }), v = String((await r.json()).tag_name ?? '').replace(/^v/, '');
      if (!r.ok || !v) throw new Error();
      setM(newer(v, __APP_VERSION__) ? { text: `Version ${v} is out. It installs over this one and keeps your data.`, url: RELEASES } : { text: 'You have the newest version.' });
    } catch { setM({ text: 'Couldn’t reach GitHub to check. Try again when you’re online.' }); }
    setBusy(false);
  };
  return <section><h2 className="h-sec mb-2">New versions</h2>{m && <p className="mb-3" role="status">{m.text}</p>}{m?.url ? <a className="btn btn-sm btn-go inline-flex no-underline" target="_blank" rel="noreferrer" href={m.url}>Download it</a> : <button className="btn btn-sm" disabled={busy} onClick={() => void look()}>{busy ? 'Checking…' : 'Check for a new version'}</button>}</section>;
}
const newer = (a: string, b: string) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const when = (t: number) => `${niceDay(dayKey(t)).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase())} at ${new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
const RELEASES = 'https://github.com/yedraken/wellness/releases/latest';
const DRIVE_PC = 'https://support.google.com/drive/answer/10838124';
/** Phone: one file from Android's picker. PC: the folder Google Drive keeps on it. Both end up at the same file. */
function Drive({ joining, done }: { joining?: boolean; done: () => void }) {
  const [busy, setBusy] = useState(false), f = syncFile(), folder = folderName();
  const run = async (go: () => Promise<string | null>, on: () => boolean) => { setBusy(true); const m = await go(); setBusy(false); if (m) toast(m); else if (on()) toast('Connected and synced'); done(); };
  if (isAndroid) {
    if (f) { const at = placeOf(f.uri); return <div className="border-y border-line py-3"><div className="flex items-center justify-between gap-3"><span className="min-w-0"><span className="font-semibold block">{at.name}</span><span className="text-soft break-all">{f.name}</span></span><button className="btn btn-sm shrink-0" onClick={() => void forgetFile().then(done)}>Stop using</button></div>{at.here && <p className="mt-2">This file is on your phone, so nothing else can see it. To reach your PC, stop using it and choose Google Drive in the file picker.</p>}</div>; }
    return (
      <div className="border-y border-line py-3"><p className="font-semibold">Google Drive</p><p className="text-soft mb-3">One file in your Drive keeps your phone and PC the same. The app can see that file and nothing else.</p>
        <div className="flex flex-wrap gap-2">{!joining && <button className="btn btn-sm btn-go" disabled={busy} onClick={() => void run(() => pickFile(true), () => !!syncFile())}>Make a sync file</button>}<button className={`btn btn-sm ${joining ? 'btn-go' : ''}`} disabled={busy} onClick={() => void run(() => pickFile(false), () => !!syncFile())}>Use one I’ve already made</button></div>
        <p className="text-soft text-[0.9375rem] mt-3">Android’s file picker opens next. If it doesn’t show Google Drive, tap the menu (☰) at the top. The file is called wellness-sync.json.</p></div>
    );
  }
  if (folder) return <div className="flex items-center justify-between gap-3 border-y border-line py-3"><span><span className="font-semibold block">Folder on this PC</span><span className="text-soft">{folder}</span></span><button className="btn btn-sm" onClick={() => void forgetFolder().then(done)}>Stop using</button></div>;
  return (
    <div className="border-y border-line py-3"><p className="font-semibold">Google Drive</p>
      {canUseFolder ? <><p className="text-soft mb-3">Choose the folder in your Drive that holds wellness-sync.json. If there isn’t one yet, make a new folder and the file will be made for you.</p><button className="btn btn-sm btn-go" disabled={busy} onClick={() => void run(pickFolder, () => !!folderName())}>Choose the folder</button>
        <p className="text-soft text-[0.9375rem] mt-3">This needs <a target="_blank" rel="noreferrer" href={DRIVE_PC}>Google Drive for desktop</a>, which puts your Drive in File Explorer. Dropbox and OneDrive folders work the same way.</p></> : <p className="text-soft">This browser can’t open folders. The <a target="_blank" rel="noreferrer" href={RELEASES}>Windows app</a> can.</p>}</div>
  );
}
export function Sync({ joining }: { joining?: boolean }) {
  const s = useSyncExternalStore(onSync, syncState);
  const [repo, setRepo] = useState(''); const [token, setToken] = useState(''); const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false); const [, bump] = useState(0);
  const r = githubRepo(), others = otherDevices(), again = () => bump((x) => x + 1);
  if (isSample()) return <section><h2 className="h-sec mb-2">Sync</h2><p className="text-soft">Sync is off while you look at sample data.</p></section>;
  return (
    <section>{!joining && <h2 className="h-sec mb-2">Sync your phone and PC</h2>}
      {syncOn() && <div className="panel mb-4"><p>{s.busy ? 'Syncing…' : s.last ? `Last synced ${when(s.last)}` : 'Not synced yet'}</p>{others.length > 0 ? <p className="text-soft mt-1">{others.map((d) => `${d.name}: ${when(d.at)}`).join('. ')}.</p> : !s.busy && !s.error && s.last && <p className="text-soft mt-1">No other device has joined yet. Set this up on your {isAndroid ? 'PC' : 'phone'} too.</p>}{s.note && <p className="mt-1">{s.note}</p>}{s.error && <p className="text-bad mt-1" role="alert">{s.error}</p>}<button className="btn btn-sm mt-3" disabled={s.busy} onClick={() => void syncNow(true)}>Sync now</button></div>}
      <Drive joining={joining} done={again} />
      {r ? <div className="flex items-center justify-between gap-3 border-b border-line py-3"><span><span className="font-semibold block">GitHub</span><span className="text-soft break-all">{r.owner}/{r.name}</span></span><button className="btn btn-sm" onClick={() => void disconnectGithub().then(again)}>Disconnect</button></div>
        : <details className="border-b border-line"><summary className="min-h-14 flex items-center font-semibold">Use a private GitHub repository instead</summary>
          <ol className="list-decimal pl-5 grid gap-1.5 mb-4"><li>Make a new <b>private</b> repository, such as wellness-data. Not the one with the app’s code: that’s public.</li><li><a target="_blank" rel="noreferrer" href="https://github.com/settings/personal-access-tokens/new">Make a token</a> for that repository only, with “Contents: Read and write”.</li><li>Put both in here, on each device.</li></ol>
          <form className="grid gap-3 pb-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(null); const m = await connectGithub(repo, token); setErr(m); setBusy(false); if (!m) { setToken(''); toast('Connected and synced'); } again(); }}>
            <label>Repository<input className="field mt-1" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="yourname/wellness-data" autoCapitalize="none" autoCorrect="off" spellCheck={false} /></label><label>Token<input className="field mt-1" type="password" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" /></label>{err && <p className="text-bad" role="alert">{err}</p>}<button className="btn btn-go" disabled={busy}>{busy ? 'Connecting…' : 'Connect'}</button>
            <p className="text-soft text-[0.9375rem]">The token stays on this device: {isAndroid || isDesktop ? 'encrypted' : 'in this browser’s storage'}. It’s never put in backups.</p></form></details>}
      <p className="text-soft text-[0.9375rem] mt-3">Every entry merges by itself and the newest edit wins, so both devices can be used offline. The sync file isn’t encrypted: keep it somewhere only you can open.</p>
    </section>
  );
}
export function applyTheme() {
  const t = local.get<'auto' | 'light' | 'dark'>('theme', 'auto');
  if (isPreview && t === 'auto' && document.documentElement.dataset.theme) return; // the viewer has already chosen
  document.documentElement.dataset.theme = t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t;
}
