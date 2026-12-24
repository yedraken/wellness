// On a real Android emulator: starts deep focus, opens something that isn't approved, and checks the app comes back.
// GitHub runs this after installing the APK. Needs a device on adb.
import assert from 'node:assert/strict';
import { _android as android } from 'playwright';

const APP = 'app.yedraken.wellness';
const [d] = await android.devices();
const sh = async (c) => (await d.shell(c)).toString().trim();
const front = async () => ((await sh('dumpsys activity activities')).match(/(?:topResumedActivity|mResumedActivity)[^\n]*? ([\w.]+)\/[\w.$]+/) ?? [])[1] ?? '';
const until = async (what, f, secs = 15) => { for (let i = 0; i < secs * 2; i++) { if (await f()) return; await new Promise((r) => setTimeout(r, 500)); } console.log(await sh('logcat -d -t 400 | grep -iE "FocusGuard|Background activity|ActivityTaskManager" | tail -40')); assert.fail(`${what} (in front: ${await front()})`); };
const contacts = () => sh('am start -a android.intent.action.VIEW -d content://contacts/people/');

for (const c of [`appops set ${APP} GET_USAGE_STATS allow`, `appops set ${APP} SYSTEM_ALERT_WINDOW allow`, `cmd notification allow_dnd ${APP}`, `pm grant ${APP} android.permission.POST_NOTIFICATIONS`, `am force-stop ${APP}`, `am start -W -n ${APP}/.MainActivity`]) await sh(c);
const p = await (await d.webView({ pkg: APP })).page();
await p.click('text=Set it up'); for (let i = 0; i < 3; i++) await p.click('role=button[name="Next"]'); await p.click('button:has-text("Not now")');
await p.waitForSelector('text=Coming up');
await p.evaluate(() => { location.hash = '/study'; });
await p.getByRole('radio', { name: 'Deep focus' }).click();
await p.waitForSelector('button:has-text("Start deep focus")'); // both permissions seen
await p.click('button:has-text("Choose apps to approve")'); await p.waitForSelector('dialog [role=switch]'); // the phone's real apps are listed
await p.click('[aria-label="Close"]');
await p.click('button:has-text("Start deep focus")'); await p.waitForSelector('text=Deep focus');
await until('Do Not Disturb never came on', async () => (await sh('settings get global zen_mode')) === '1');

await contacts(); await until('An app that isn\u2019t approved stayed open', async () => (await front()) === APP);
await p.waitForSelector('[role=alert]'); console.log('ok   An unapproved app is sent back');
// Two separate questions: did it open at all, and was it then left alone?
await sh('am start -W -a android.settings.SETTINGS'); await until('Settings never opened', async () => /settings/.test(await front()));
for (let i = 0; i < 12; i++) { assert.match(await front(), /settings/, `Settings was taken away after ${i / 2} seconds`); await new Promise((r) => setTimeout(r, 500)); }
console.log('ok   Settings opens and is left alone');
await sh(`am start -n ${APP}/.MainActivity`); await p.click('button:has-text("I\u2019m done")');
await until('Do Not Disturb was left on', async () => (await sh('settings get global zen_mode')) === '0');
await contacts(); await new Promise((r) => setTimeout(r, 5000)); assert.notEqual(await front(), APP, 'Still holding after the block ended'); console.log('ok   Everything opens again afterwards');
// The recorded music has to come out of the APK and decode in the phone's own web view.
await sh(`am start -n ${APP}/.MainActivity`); await p.evaluate(() => { location.hash = '/sounds'; });
await p.click('button:has-text("Lo-fi")'); await p.locator('p', { hasText: /^Playing$/ }).waitFor({ timeout: 60_000 }); assert.equal(await p.getByText('couldn\u2019t load').count(), 0);
await p.click('button:has-text("Stop")'); console.log('ok   Music plays from the phone, offline');
// A phone without a voice installed is fine; crashing is not.
const v = await p.evaluate(() => window.Capacitor.nativePromise('Voice', 'speak', { text: 'Other side.', rate: 0.95 })); assert.equal(typeof v.ok, 'boolean');
await p.evaluate(() => { location.hash = '/flow/desk'; }); await p.click('button:has-text("Start, ")'); await p.waitForSelector('text=Get into it'); await p.waitForSelector('text=/Breathe|Keep moving/', { timeout: 20_000 });
await p.click('button:has-text("Finish now")'); assert.ok(await sh(`pidof ${APP}`), 'The app closed itself'); console.log('ok   Follows a stretching routine, with the phone\u2019s voice');
await d.close(); process.exit(0);
