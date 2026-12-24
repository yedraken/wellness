// On a real Android emulator: makes a sync file with the phone's own file picker, changes it from outside as a PC
// would, and checks the app takes that in and can still open the file after being closed. Runs after android-focus.mjs.
import assert from 'node:assert/strict';
import { _android as android } from 'playwright';

const APP = 'app.yedraken.wellness';
const [d] = await android.devices();
const sh = async (c) => (await d.shell(c)).toString().trim();
const open = async () => { await sh(`am start -W -n ${APP}/.MainActivity`); return (await d.webView({ pkg: APP })).page(); };
const at = (p, r) => p.evaluate((x) => { location.hash = x; }, r);
const tap = async (id) => {
  for (let i = 0; i < 20; i++) {
    const ui = await sh('uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; cat /sdcard/ui.xml'), n = (ui.match(/<node [^>]*>/g) ?? []).find((x) => x.includes(`resource-id="${id}"`) && x.includes('enabled="true"'));
    const b = n && /bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(n)?.slice(1).map(Number);
    if (b) { await sh(`input tap ${(b[0] + b[2]) >> 1} ${(b[1] + b[3]) >> 1}`); return; }
    await new Promise((r) => setTimeout(r, 700));
  }
  console.log(await sh('cat /sdcard/ui.xml')); assert.fail(`never saw ${id}`);
};

await sh('rm -f /sdcard/Download/wellness-sync*.json /sdcard/Documents/wellness-sync*.json');
let p = await open();
await at(p, '/food'); await p.click('button:has-text("250 ml")'); await at(p, '/settings');
await p.click('text=Make a sync file'); await tap('android:id/button1');
await p.waitForSelector('text=Last synced today', { timeout: 30_000 }); assert.equal(await p.locator('[role=alert]').count(), 0);
const path = (await sh('ls /sdcard/Download/wellness-sync*.json /sdcard/Documents/wellness-sync*.json /sdcard/wellness-sync*.json 2>/dev/null')).split('\n')[0].trim(); assert.ok(path, 'no file was made');
const read = async () => JSON.parse(await sh(`cat ${path}`));
const doc = await read(), water = doc.records.find((r) => r.kind === 'water'); assert.ok(water, 'the drink isn\u2019t in the file'); console.log('ok   Makes a sync file with the phone\u2019s file picker:', path);

doc.records.push({ ...water, id: 'from-the-pc', updatedAt: Date.now() }); doc.devices.pc = { name: 'PC', at: Date.now() };
await sh(`echo ${Buffer.from(JSON.stringify(doc)).toString('base64')} | base64 -d > ${path}`);
await p.click('text=Sync now'); await p.waitForSelector('text=PC: today at', { timeout: 30_000 });
await at(p, '/food'); await p.waitForSelector('text=500 of'); console.log('ok   Takes in what the PC added');

await sh(`am force-stop ${APP}`); p = await open(); await at(p, '/food'); await p.waitForSelector('text=500 of'); await p.click('button:has-text("250 ml")');
await sh('input keyevent KEYCODE_HOME'); // leaving is enough: nobody presses Sync
let n = 0; for (let i = 0; i < 20 && n < 3; i++) { await new Promise((r) => setTimeout(r, 700)); n = (await read().catch(() => ({ records: [] }))).records.filter((r) => r.kind === 'water' && !r.deleted).length; }
assert.equal(n, 3, `only ${n} drinks reached the file`); console.log('ok   Keeps its access after being closed, and saves as you leave');
await d.close(); process.exit(0);
