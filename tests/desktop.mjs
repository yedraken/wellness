// Opens the Windows app itself and uses it: its own window and data, reminders with the window closed, the sync folder,
// the floating timer and deep focus.
//   npm run build && npm run e2e:desktop       on Linux or Windows, with a stand-in for the Windows helper
//   APP=path\to\Wellness.exe npm run e2e:desktop    the installed app, with the real one (see tests/desktop-windows.mjs)
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { _electron } from 'playwright';

const step = async (n, f) => { await f(); console.log('ok  ', n); };
const until = async (f, what, ms = 15_000) => { for (const t = Date.now(); Date.now() - t < ms;) { const v = await f(); if (v) return v; await new Promise((r) => setTimeout(r, 150)); } throw new Error(`never happened: ${what}`); };
const tmp = mkdtempSync(join(tmpdir(), 'wd-')), user = join(tmp, 'user'), fake = join(tmp, 'helper.sh'), front = join(tmp, 'front.json'), log = join(tmp, 'log.txt');
const linux = process.platform === 'linux', real = process.env.APP;
if (linux) {
  writeFileSync(front, '{}'); writeFileSync(log, '');
  writeFileSync(join(tmp, 'helper.mjs'), `import{readFileSync,appendFileSync}from'node:fs';import{createInterface}from'node:readline';let on=false;
setInterval(()=>{if(on)console.log(JSON.stringify({front:JSON.parse(readFileSync(${JSON.stringify(front)},'utf8'))}))},300);
createInterface({input:process.stdin}).on('line',(l)=>{appendFileSync(${JSON.stringify(log)},l+'\\n');if(l==='watch')on=true;if(l==='idle')on=false;if(l==='apps')console.log(JSON.stringify({apps:[{id:'winword.exe',label:'Word'},{id:'steam.exe',label:'Steam'}]}))}).on('close',()=>{appendFileSync(${JSON.stringify(log)},'closed\\n');process.exit()});`);
  writeFileSync(fake, `#!/bin/sh\nexec ${process.execPath} ${join(tmp, 'helper.mjs')} "$@"\n`, { mode: 0o755 });
}
const errors = [];
const start = async (args = []) => {
  const a = await _electron.launch({ executablePath: real ?? createRequire(resolve('desktop/package.json'))('electron'), args: [...(real ? [] : [resolve('desktop')]), ...(linux ? ['--no-sandbox'] : []), `--user-data-dir=${user}`, ...args], env: { ...process.env, ...(linux ? { WELLNESS_HELPER: fake } : {}) }, timeout: 60_000 });
  const p = await a.firstWindow(); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' || /Content Security Policy/.test(m.text())) errors.push(m.text()); });
  await p.waitForSelector('#root *');
  return { a, p };
};
const shown = (a) => a.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().some((w) => w.isVisible()));
const notes = (a) => a.evaluate(({ app }) => [...app.live.values()].map((n) => ({ shown: n.shown, title: n.data.title, route: n.data.route, actions: n.actions.map((x) => x.title) })));
let { a, p } = await start();

await step('Opens in its own window, from its own files, with nothing shared with a browser', async () => {
  assert.equal(new URL(p.url()).protocol, 'app:');
  assert.deepEqual(await p.evaluate(() => [typeof require, typeof process, typeof window.wellnessDesk, isSecureContext]), ['undefined', 'undefined', 'object', true]);
  assert.equal(await p.evaluate(() => navigator.serviceWorker?.getRegistrations().then((r) => r.length).catch(() => 0) ?? 0), 0);
  assert.equal(await p.evaluate(() => fetch('app://wellness/../desktop/main.mjs').then((r) => r.status)), 404);
  assert.equal(await p.evaluate(() => fetch('https://example.com').then(() => 'got out', () => 'stopped')), 'stopped'); errors.length = 0;
});
await step('Sets up, and says reminders arrive with the window closed', async () => {
  await p.click('text=Set it up'); for (let i = 0; i < 3; i++) await p.click('role=button[name="Next"]');
  await p.waitForSelector('text=even with its window closed');
  await p.click('button:has-text("Turn on reminders")'); await p.waitForSelector('nav >> text=Reminders');
});
await step('Closing the window keeps it running, and says so once', async () => {
  await a.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  await until(async () => !(await shown(a)), 'the window closing');
  assert.equal((await notes(a)).filter((n) => /still running/.test(n.title)).length, linux ? (await a.evaluate(({ Notification }) => Notification.isSupported())) ? 1 : 0 : 1);
});
await step('A reminder arrives on time with the window closed, and its button works', async () => {
  if (linux && !(await a.evaluate(({ Notification }) => Notification.isSupported()))) { console.log('     (no notifications on this machine)'); return; }
  const at = new Date(Date.now() + 65_000), time = `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;
  await p.evaluate(() => { location.hash = '/reminders'; }); await p.click('text=Add a reminder');
  await p.fill('dialog input:not([type=time])', 'Refill the bottle'); await p.fill('dialog input[type=time]', time); await p.click('dialog button:has-text("Add"), dialog button:has-text("Save")');
  await until(async () => (await notes(a)).some((n) => n.shown && /Refill the bottle/.test(n.title)), 'the reminder', 130_000);
  assert.equal(await shown(a), false);
  const buttons = (await notes(a)).find((n) => /Refill/.test(n.title)).actions; assert.ok(buttons.length, 'it has buttons');
  await a.evaluate(({ app }) => { [...app.live.values()].find((n) => /Refill/.test(n.data.title)).done(''); });
  await until(() => shown(a), 'the window opening from it');
});
await step('Opening it again brings back the same window', async () => {
  await a.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close()); await until(async () => !(await shown(a)), 'closing');
  await a.evaluate(({ app }) => app.emit('second-instance')); await until(() => shown(a), 'it coming back');
  assert.equal(a.windows().length, 1);
});
const folder = join(tmp, 'My Drive', 'Wellness'); mkdirSync(folder, { recursive: true });
await step('Syncs with a Drive folder by itself: takes in the phone’s entries, and writes over the same file', async () => {
  const now = Date.now(), day = new Date().toISOString().slice(0, 10), file = join(folder, 'wellness-sync.json');
  writeFileSync(join(folder, 'taxes.json'), '{"private":true}');
  writeFileSync(file, JSON.stringify({ app: 'wellness', version: 1, exportedAt: new Date(now).toISOString(), devices: { phone: { name: 'Phone', at: now - 60_000 } }, records: [{ id: 'w1', kind: 'water', updatedAt: now - 60_000, data: { day, ml: 777 } }] }));
  const was = statSync(file).ino;
  await a.evaluate(({ dialog }, f) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [f] }); }, folder);
  await p.evaluate(() => { location.hash = '/settings'; }); await p.click('button:has-text("Choose the folder")');
  await p.waitForSelector('text=Last synced'); await p.waitForSelector('text=/Phone: today/');
  const d = JSON.parse(readFileSync(file, 'utf8')); assert.ok(d.records.some((r) => r.id === 'w1')); assert.ok(d.records.length > 1, 'and its own entries went in');
  assert.equal(statSync(file).ino, was); assert.deepEqual(readdirSync(folder).sort(), ['taxes.json', 'wellness-sync.json']);
  assert.equal(readFileSync(join(folder, 'taxes.json'), 'utf8'), '{"private":true}');
  assert.equal(await p.evaluate(() => window.wellnessDesk.writeFolder('../taxes.json', 'x').then(() => 'wrote', () => 'refused')), 'refused');
});
await step('The study timer floats in its own window, on top', async () => {
  await p.evaluate(() => { location.hash = '/study'; }); await p.click('button:has-text("Start studying")');
  const [w] = await Promise.all([a.waitForEvent('window'), p.click('button:has-text("Float"), button:has-text("Pop")')]);
  await w.waitForSelector('text=/\\d+:\\d\\d/');
  assert.equal(await a.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().filter((x) => x.isAlwaysOnTop()).length), 1);
  assert.equal(await w.evaluate(() => typeof window.wellnessDesk), 'undefined');
  if (process.env.SHOTS) await w.screenshot({ path: join(process.env.SHOTS, 'float.png') });
  await p.click('button:has-text("I’m done")'); await until(() => a.windows().length === 1, 'the timer window closing');
  await p.click('text=Finish for now');
});
if (linux) await step('Deep focus: choose programs, turn one away, let it in for two minutes, and stop with the block', async () => {
  const said = () => readFileSync(log, 'utf8'), see = (x) => writeFileSync(front, JSON.stringify({ hwnd: '42', ours: false, name: '', address: '', ...x }));
  see({ exe: 'winword.exe', path: 'C:\\Program Files\\winword.exe', name: 'Word' });
  await p.click('button[role=radio]:has-text("Deep focus"), button:has-text("Deep focus")'); await p.click('text=Choose programs to approve'); await p.click('dialog label:has-text("Word")'); if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, 'pick.png') }); await p.keyboard.press('Escape');
  await p.waitForSelector('text=1 program approved'); if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, 'deep.png'), fullPage: true });
  await p.click('button:has-text("Start deep focus")'); await p.waitForTimeout(1500); assert.equal(await p.locator('#stray').count(), 0);
  see({ exe: 'steam.exe', path: 'D:\\steam.exe', name: 'Steam' }); await p.waitForSelector('text=Steam isn’t on your list'); assert.match(said(), /^min 42$/m); assert.match(said(), /^front \d+$/m);
  if (process.env.SHOTS) await p.screenshot({ path: join(process.env.SHOTS, 'stray.png') });
  await p.click('button:has-text("2 minutes")'); await until(() => /^restore 42$/m.test(said()), 'it being put back'); await p.waitForTimeout(1200); assert.equal(await p.locator('#stray').count(), 0);
  see({ exe: 'firefox.exe', path: 'C:\\f\\firefox.exe', address: 'www.youtube.com/watch' }); await p.waitForSelector('text=youtube.com isn’t on your list'); await p.waitForSelector('text=a few seconds to close that tab');
  assert.equal(said().match(/^min/gm).length, 1, 'a browser is never minimised');
  see({ exe: 'firefox.exe', path: 'C:\\f\\firefox.exe', address: 'en.wikipedia.org' }); await p.click('text=Back to it');
  await p.click('button:has-text("I’m done")'); await until(() => /closed/.test(said()), 'the helper stopping');
  await p.click('text=Finish for now');
});
await step('Music and sounds play from inside the app', async () => {
  await p.evaluate(() => { location.hash = '/sounds'; });
  const ok = await p.evaluate(async () => { const r = await fetch('music/' + (await (async () => 'x')())); return r.status; }); assert.equal(ok, 404); errors.length = 0;
  const got = []; p.on('response', (r) => { if (/\.webm/.test(r.url())) got.push(r.status()); });
  await p.locator('button[aria-pressed]').filter({ hasText: /Lo-fi|Piano|House/ }).first().click();
  await until(() => got.length > 0 && got.every((s) => s === 200), 'music being read'); await p.waitForTimeout(1500);
});
await step('Everything’s still there after quitting, and it can start without a window', async () => {
  await a.close(); ({ a, p } = await start(['--hidden']));
  await p.waitForSelector('nav >> text=Reminders', { state: 'attached' }); await p.waitForTimeout(800);
  assert.equal(await shown(a), false);
  assert.ok(await p.evaluate(() => !!localStorage['wellness.folder']));
});
assert.deepEqual(errors, []);
await a.close();
console.log('All desktop checks passed');
process.exit(0);
