// On Windows only: installs the app the way you would, checks deep focus against real programs and real browsers,
// then uninstalls it.   node tests/desktop-windows.mjs path\to\Wellness-Setup.exe
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { _electron } from 'playwright';

const step = async (n, f) => { await f(); console.log('ok  ', n); };
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, what, ms = 20_000) => { for (const t = Date.now(); Date.now() - t < ms;) { const v = await f(); if (v) return v; await nap(200); } throw new Error(`never happened: ${what}. In front: ${JSON.stringify(front)}`); };
const tmp = mkdtempSync(join(tmpdir(), 'ww-')), shots = resolve('shots'); mkdirSync(shots, { recursive: true });
const run = (exe, args = []) => { const p = spawn(exe, args, { stdio: 'ignore', detached: true }); p.on('error', () => {}); p.unref(); return p; };
const kill = (name) => spawnSync('taskkill', ['/F', '/T', '/IM', name], { stdio: 'ignore' });
const reg = (...a) => spawnSync('reg', a, { encoding: 'utf8' });

const places = ['wellness'].map((n) => join(process.env.LOCALAPPDATA, 'Programs', n, 'Wellness.exe'));
let exe;
await step('Installs for you alone, without asking for an administrator', async () => {
  const r = spawnSync(resolve(process.argv[2]), ['/S'], { timeout: 240_000 }); assert.equal(r.status, 0);
  exe = await until(() => places.find(existsSync), 'the program being installed', 60_000); console.log('     ', exe);
  assert.ok(existsSync(join(process.env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Wellness.lnk')), 'it’s in the Start menu');
  assert.ok(existsSync(join(dirname(exe), 'resources', 'wellness-watch.exe')));
});
const all = spawnSync(process.execPath, ['tests/desktop.mjs'], { env: { ...process.env, APP: exe, SHOTS: shots }, stdio: 'inherit', timeout: 480_000 });
assert.equal(all.status, 0, 'the checks in desktop.mjs');

// A toy program to be distracted by, and a second copy of the helper to say what's in front.
writeFileSync(join(tmp, 'game.cs'), 'using System.Windows.Forms;using System.Reflection;[assembly:AssemblyTitle("Toy game")]class G{static void Main(){Application.Run(new Form{Text="Toy game",Width=900,Height=700});}}');
execFileSync(join(process.env.SystemRoot, 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'), ['/nologo', '/target:winexe', `/out:${join(tmp, 'toygame.exe')}`, join(tmp, 'game.cs')]);
let front = null;
const spy = spawn(join(dirname(exe), 'resources', 'wellness-watch.exe'), ['4'], { stdio: ['pipe', 'pipe', 'ignore'] });
createInterface({ input: spy.stdout }).on('line', (l) => { const m = JSON.parse(l); if (m.front) front = m.front; }); spy.stdin.write('watch\n');
const isFront = (n) => front?.exe.toLowerCase() === n;

const a = await _electron.launch({ executablePath: exe, args: [`--user-data-dir=${join(tmp, 'user')}`], timeout: 60_000 }), p = await a.firstWindow();
await p.click('text=Set it up'); for (let i = 0; i < 3; i++) await p.click('button:has-text("Next")'); await p.click('button:has-text("Not now")');
await step('Starts with Windows when asked, and stops when asked', async () => {
  const key = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run', has = () => reg('query', key, '/v', 'Wellness');
  await p.evaluate(() => window.wellnessDesk.setSettings({ login: true })); assert.match(has().stdout, /Wellness\.exe.*--hidden/); assert.equal((await p.evaluate(() => window.wellnessDesk.settings())).login, true);
  await p.evaluate(() => window.wellnessDesk.setSettings({ login: false })); assert.notEqual(has().status, 0);
  await p.evaluate(() => window.wellnessDesk.setSettings({ login: true }));
});
await step('Keeps a GitHub token encrypted', async () => {
  await p.evaluate(() => window.wellnessDesk.setSecret('ghp_pretend')); assert.equal(await p.evaluate(() => window.wellnessDesk.getSecret()), 'ghp_pretend');
  assert.ok(!execFileSync('findstr', ['/M', '/C:secret', join(tmp, 'user', 'desktop.json')], { encoding: 'utf8' }).includes('ghp_pretend')); assert.notEqual(spawnSync('findstr', ['/C:ghp_pretend', join(tmp, 'user', 'desktop.json')]).status, 0);
  await p.evaluate(() => window.wellnessDesk.setSecret(null));
});
await step('Speaks with a Windows voice', async () => { assert.ok(await until(() => p.evaluate(() => speechSynthesis.getVoices().length), 'a voice')); });
/*TEMP*/ await a.evaluate(({ app }) => { globalThis.x = 1; }); await p.evaluate(() => window.wellnessDesk.notify({ title: 'Full body A today', body: 'About 45 minutes. Squat, bench and a row.', type: 'workout', route: '/', key: 'z', actions: [{ id: 'start', title: 'Start' }, { id: 'snooze', title: 'Later' }] })); await nap(2500);
writeFileSync(join(tmp, 's.ps1'), `Add-Type -A System.Windows.Forms,System.Drawing;$b=[Windows.Forms.Screen]::PrimaryScreen.Bounds;$i=New-Object Drawing.Bitmap $b.Width,$b.Height;$g=[Drawing.Graphics]::FromImage($i);$g.CopyFromScreen(0,0,0,0,$i.Size);$m=New-Object IO.MemoryStream;$i.Save($m,[Drawing.Imaging.ImageFormat]::Jpeg);[Convert]::ToBase64String($m.ToArray()) -replace '(.{2000})',"PIC$1\`n"`);
console.log(execFileSync('powershell', ['-ExecutionPolicy', 'Bypass', '-File', join(tmp, 's.ps1')], { encoding: 'utf8', maxBuffer: 1e8 }).split(/\r?\n/).map((l) => 'PIC' + l.replace(/^PIC/, '')).join('\n')); /*END*/
await step('Lists the programs you have', async () => {
  const l = await p.evaluate(() => window.wellnessDesk.focusApps()); console.log('     ', l.length, l.slice(0, 8).map((x) => x.label).join(', '));
  assert.ok(l.length > 3); assert.ok(!l.some((x) => ['msedge.exe', 'explorer.exe', 'wellness.exe'].includes(x.id)));
});
await p.evaluate(() => { location.hash = '/study'; }); await p.click('button:has-text("Deep focus")'); await p.click('button:has-text("Start deep focus")'); await nap(1500);
await step('A program that isn’t approved is put away, and Wellness comes forward', async () => {
  run(join(tmp, 'toygame.exe')); await p.waitForSelector('text=Toy game isn’t on your list', { timeout: 20_000 });
  await until(() => isFront('wellness.exe'), 'Wellness being in front');
});
await step('Two minutes brings it back, and it’s left alone', async () => {
  await p.click('button:has-text("2 minutes")'); await until(() => isFront('toygame.exe'), 'the game coming back'); await nap(4000);
  assert.ok(isFront('toygame.exe')); assert.equal(await p.locator('#stray').count(), 0); kill('toygame.exe');
});
const B = [['Edge', 'msedge.exe', [`${process.env['ProgramFiles(x86)']}\\Microsoft\\Edge\\Application\\msedge.exe`]], ['Chrome', 'chrome.exe', [`${process.env.ProgramFiles}\\Google\\Chrome\\Application\\chrome.exe`]], ['Firefox', 'firefox.exe', [`${process.env.ProgramFiles}\\Mozilla Firefox\\firefox.exe`]]];
for (const [name, file, at] of B) {
  const path = at.find(existsSync); if (!path) { console.log(`     (${name} isn’t on this machine)`); continue; }
  await step(`${name}: an approved site is left alone, another brings Wellness forward, with time to close it`, async () => {
    kill(file); await nap(1000); const dir = join(tmp, name), other = `${dir}2`;
    // A brand-new Firefox covers itself with a welcome screen, which nobody who uses it has.
    for (const d of [dir, other]) { mkdirSync(d); writeFileSync(join(d, 'user.js'), 'user_pref("browser.preonboarding.enabled", false); user_pref("termsofuse.bypassNotification", true); user_pref("browser.aboutwelcome.enabled", false); user_pref("datareporting.policy.dataSubmissionPolicyBypassNotification", true);'); }
    const go = (u) => run(path, name === 'Firefox' ? ['-no-remote', '-profile', dir, u] : [`--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', u]);
    go('https://en.wikipedia.org/wiki/Squat_(exercise)'); await until(() => isFront(file) && /wikipedia/.test(front.address), `${name}’s address bar being read`, 60_000); await nap(3000);
    assert.equal(await p.locator('#stray').count(), 0); assert.ok(isFront(file));
    kill(file); await nap(1500); if (name === 'Firefox') run(path, ['-no-remote', '-profile', other, 'https://example.com/']); else go('https://example.com/');
    await p.waitForSelector('text=example.com isn’t on your list', { timeout: 60_000 }); await until(() => isFront('wellness.exe'), 'Wellness being in front');
    kill(file); await p.click('text=Back to it');
  });
}
await p.screenshot({ path: join(shots, 'windows.png') });
await step('It lets go the moment you stop', async () => {
  await p.click('button:has-text("I’m done")'); await nap(500); run(join(tmp, 'toygame.exe')); await until(() => isFront('toygame.exe'), 'the game opening'); await nap(3000);
  assert.ok(isFront('toygame.exe')); kill('toygame.exe');
});
await a.close(); spy.stdin.end();
await step('Uninstalls cleanly, and leaves your data', async () => {
  const un = join(dirname(exe), 'Uninstall Wellness.exe'); assert.ok(existsSync(un)); spawnSync(un, ['/S'], { timeout: 120_000 });
  await until(() => !existsSync(exe), 'the program going', 60_000); await nap(1500);
  assert.notEqual(reg('query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run', '/v', 'Wellness').status, 0, 'it no longer starts with Windows'); assert.ok(existsSync(join(tmp, 'user', 'desktop.json')));
});
console.log('All Windows checks passed'); process.exit(0);
