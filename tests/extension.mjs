// Loads the Wellness Focus extension into a real browser and runs a deep focus block against pretend websites.
// Run with `npm run build && npm run e2e:extension`.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';

const APP = 'http://localhost:4189/';
const srv = spawn('npx', ['vite', 'preview', '--port', '4189', '--strictPort'], { stdio: 'ignore', detached: true });
process.on('exit', () => { try { process.kill(-srv.pid); } catch { /* gone */ } });
for (let i = 0; i < 50; i++) { try { if ((await fetch(APP)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 200)); }
// Every pretend site is this one little server, with a strict content policy like many real sites have.
const web = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.setHeader('content-security-policy', "default-src 'none'; form-action 'self'"); r.end(`<title>${q.headers.host}</title><h1>Welcome to ${q.headers.host}</h1><textarea id="t"></textarea>`); }).listen(4190);
const ext = resolve('extension');
const c = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'wf-')), { channel: process.env.CHROME ? 'chrome' : 'chromium', headless: true, args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, '--host-resolver-rules=MAP *.test 127.0.0.1:4190'] });
const errors = []; c.on('weberror', (e) => errors.push(e.error().message));
const sw = c.serviceWorkers()[0] ?? await c.waitForEvent('serviceworker');
const step = async (n, f) => { await f(); console.log('ok  ', n); };
const visit = async (u) => { const p = await c.newPage(); await p.goto(u, { waitUntil: 'commit' }).catch(() => {}); await p.waitForTimeout(400); return p; };
const covered = (p) => p.evaluate(() => !!window.__wellnessCover || [...document.documentElement.children].some((e) => getComputedStyle(e).zIndex === '2147483647')).catch(() => false);
const held = (p) => p.url().startsWith('chrome-extension://');

const app = await c.newPage(); await app.goto(APP); await app.click('text=Set it up'); for (let i = 0; i < 3; i++) await app.click('role=button[name="Next"]'); await app.click('button:has-text("Not now"), button:has-text("Finish")');
await app.goto(`${APP}#/study`);
const typing = await visit('http://social.test/'); await typing.fill('#t', 'half a message');

await step('The app notices the extension and starts a block', async () => {
  await app.bringToFront(); await app.getByRole('radio', { name: 'Deep focus' }).click(); await app.waitForSelector('text=The browser extension is on');
  await app.getByLabel('Add a website').fill('https://www.Wiki.test/some/page'); await app.getByLabel('Add a website').press('Enter'); await app.waitForSelector('li:has-text("wiki.test")');
  await app.getByLabel('What’s the one thing?').fill('Essay plan'); await app.click('button:has-text("Start deep focus")'); await app.waitForSelector('h1:has-text("Essay plan")'); await app.waitForTimeout(500);
});
await step('Approved sites open, along with everything under them', async () => {
  for (const u of ['http://wiki.test/', 'http://en.wiki.test/page']) { const p = await visit(u); assert.ok(await p.locator('text=Welcome to').isVisible(), u); assert.ok(!(await covered(p)), `${u} covered`); await p.close(); }
});
await step('Anything else is held, including look-alike names', async () => {
  for (const u of ['http://video.test/', 'http://notwiki.test/', 'http://wiki.test.evil.test/']) { const p = await visit(u); assert.ok(held(p), `${u} opened: ${p.url()}`); await p.close(); }
  await app.bringToFront(); await app.waitForSelector('[role=alert]:has-text("isn’t on your list")'); await app.click('button:has-text("Back to it")');
});
await step('A page that was already open is covered, and what you’d typed is still there', async () => {
  await typing.bringToFront(); await typing.waitForTimeout(700); assert.ok(await covered(typing), 'not covered'); assert.equal(typing.url(), 'http://social.test/');
  assert.equal(await typing.evaluate(() => document.querySelector('#t').value), 'half a message');
  await typing.keyboard.press('Enter'); await typing.waitForTimeout(400); assert.ok(!typing.isClosed(), 'closed a page with writing in it'); assert.equal(await app.evaluate(() => document.visibilityState), 'visible');
});
await step('Two minutes means two minutes', async () => {
  const p = await visit('http://video.test/'); assert.ok(held(p));
  await p.screenshot({ path: process.env.SHOT ?? '/dev/null', type: 'png' }).catch(() => {});
  await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); await p.waitForSelector('text=Welcome to video.test'); // "Let me in for 2 minutes"
  const left = await sw.evaluate(async () => (await chrome.storage.local.get('hold')).hold.passes['video.test'] - Date.now()); assert.ok(left > 100_000 && left < 121_000);
  await sw.evaluate(async () => { const { hold } = await chrome.storage.local.get('hold'); hold.passes['video.test'] = Date.now() - 1; await chrome.storage.local.set({ hold }); await sync(); });
  await p.waitForTimeout(500); assert.ok(await covered(p), 'still open after the pass ran out'); await p.close();
});
await step('Other pages can’t switch it off', async () => {
  const p = await visit('http://wiki.test/'); await p.evaluate(() => window.postMessage({ to: 'wellness-focus', type: 'stop' }, '*')); await p.waitForTimeout(300); await p.close();
  const q = await visit('http://video.test/'); assert.ok(held(q)); await q.close();
});
await step('Pausing opens everything, carrying on closes it, finishing lets go', async () => {
  await app.bringToFront(); await app.click('button:has-text("Pause")'); await app.waitForTimeout(500); await typing.bringToFront(); await typing.waitForTimeout(600); assert.ok(!(await covered(typing)), 'still covered while paused');
  assert.equal(await typing.inputValue('#t'), 'half a message');
  await app.bringToFront(); await app.click('button:has-text("Carry on")'); await app.waitForTimeout(400); let p = await visit('http://video.test/'); assert.ok(held(p));
  await app.bringToFront(); await app.click('button:has-text("I’m done")'); await p.bringToFront(); await p.waitForSelector('text=Welcome to video.test', { timeout: 8000 }); await p.close();
  assert.deepEqual(await sw.evaluate(async () => [await chrome.declarativeNetRequest.getSessionRules(), await chrome.storage.local.get('hold')]), [[], {}]);
});
await step('In a Pomodoro set, breaks open up and the next round closes again', async () => {
  const w = await sw.evaluate(async () => { const n = Date.now(); await chrome.storage.local.set({ hold: { windows: [[n - 5000, n + 1500], [n + 4000, n + 60_000]], title: 'x', home: 'localhost', sites: ['wiki.test'], passes: {} } }); await sync(); return (await chrome.declarativeNetRequest.getSessionRules()).length; });
  assert.equal(w, 1); await new Promise((r) => setTimeout(r, 2200)); assert.equal(await sw.evaluate(async () => { await sync(); return (await chrome.declarativeNetRequest.getSessionRules()).length; }), 0, 'held during the break');
  await new Promise((r) => setTimeout(r, 2300)); assert.equal(await sw.evaluate(async () => { await sync(); return (await chrome.declarativeNetRequest.getSessionRules()).length; }), 1, 'didn’t close again');
});
assert.deepEqual(errors, []);
await c.close(); web.close(); console.log('All good'); process.exit(0);
