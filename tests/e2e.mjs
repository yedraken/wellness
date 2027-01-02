// Opens the built app in a real browser: a whole workout, reminders on "Android" and in a browser, and sync.
// Run with `npm run build && npm run e2e`. Android's plugins and GitHub's server are stand-ins here.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const URL = 'http://localhost:4188/';
const srv = spawn('npx', ['vite', 'preview', '--port', '4188', '--strictPort'], { stdio: 'ignore', detached: true });
const stop = () => { try { process.kill(-srv.pid); } catch { /* gone */ } };
process.on('exit', stop);
for (let i = 0; i < 50; i++) { try { if ((await fetch(URL)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 200)); }
const browser = await chromium.launch({ channel: process.env.CHROME ? 'chrome' : 'chromium' });
const errors = [];
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' };
const open = async (opts = {}, init, arg) => {
  const c = await browser.newContext({ ...phone, ...opts });
  if (init) await c.addInitScript(init, arg);
  const p = await c.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  return { c, p };
};
const setup = async (p, remind = true) => {
  await p.goto(URL); await p.click('text=Set it up');
  for (let i = 0; i < 4; i++) await p.click('role=button[name="Next"]');
  if (remind) await p.getByRole('radio', { name: /^Plenty/ }).click(); // the default is a quiet three a day
  await p.click(remind ? 'button:has-text("Turn on reminders")' : 'button:has-text("Not now"), button:has-text("Finish")');
  await p.waitForSelector('text=Coming up');
};
// ONLY=stretch npm run e2e runs just the steps whose names match.
const step = async (name, f) => { if (process.env.ONLY && !new RegExp(process.env.ONLY, 'i').test(name)) return; await f(); console.log('ok  ', name); };

// ── Android: the real app code, with recording stand-ins for the phone's plugins.
const fakePhone = (exact) => {
  const log = (window.__ln = { scheduled: new Map(), calls: [], channels: [], types: [], listeners: {}, exactAsked: 0 });
  const LocalNotifications = {
    checkPermissions: async () => ({ display: sessionStorage.ok ? 'granted' : 'prompt' }), requestPermissions: async () => { sessionStorage.ok = 1; return { display: 'granted' }; },
    checkExactNotificationSetting: async () => ({ exact_alarm: exact ? 'granted' : 'denied' }), changeExactNotificationSetting: async () => ({ exact_alarm: 'granted' }),
    schedule: async ({ notifications }) => { for (const n of notifications) { if (n.isExactNotification !== false && !exact) log.exactAsked++; log.scheduled.set(n.id, { ...n, at: n.schedule ? new Date(n.schedule.at).getTime() : Date.now() }); } log.calls.push('schedule'); return { notifications }; },
    cancel: async ({ notifications }) => { notifications.forEach((n) => log.scheduled.delete(n.id)); }, getPending: async () => ({ notifications: [...log.scheduled.values()] }),
    createChannel: async (c) => { log.channels.push(c.id); }, registerActionTypes: async ({ types }) => { log.types = types; }, addListener: async (n, f) => { log.listeners[n] = f; return { remove: async () => {} }; },
  };
  // The same doorway the real app uses: calls go through as text, listeners through callbacks.
  const svc = (window.__svc = { calls: [], on: false, press: null });
  const ForegroundService = { startForegroundService: async (o) => { svc.on = true; svc.calls.push(o); }, updateForegroundService: async (o) => { svc.calls.push(o); }, stopForegroundService: async () => { svc.on = false; }, addListener: async (n, f) => { svc.press = f; return 'y'; } };
  const guard = (window.__guard = { usage: false, overlay: false, opened: [], started: null, passes: [], strayed: null });
  const FocusGuard = { status: async () => ({ usage: guard.usage, overlay: guard.overlay, dnd: true }), open: async (o) => { guard.opened.push(o.which); }, apps: async () => ({ apps: [{ id: 'com.social', label: 'Social' }, { id: 'com.anki', label: 'Anki' }] }), start: async (o) => { guard.started = o; }, stop: async () => { guard.started = null; }, allow: async (o) => { guard.passes.push(o); }, addListener: async (n, f) => { if (n === 'strayed') guard.strayed = f; return 'z'; } };
  const voice = (window.__voice = { said: [], hushed: 0 });
  const Voice = { speak: async (o) => { voice.said.push(o); return { ok: true }; }, hush: async () => { voice.hushed++; } };
  const impl = { LocalNotifications, ForegroundService, FocusGuard, Voice, SyncFile: window.__files ?? {}, App: { addListener: async (n, f) => { (window.__app ??= {})[n] = f; return 'x'; }, minimizeApp: async () => {} } };
  window.androidBridge = {};
  window.Capacitor = {
    PluginHeaders: Object.entries(impl).map(([name, m]) => ({ name, methods: [...Object.keys(m).map((k) => ({ name: k, rtype: k === 'addListener' ? 'callback' : 'promise' })), { name: 'removeListener', rtype: 'promise' }] })),
    nativePromise: async (pl, m, o) => impl[pl][m](JSON.parse(JSON.stringify(o ?? {}))),
    nativeCallback: async (pl, m, o, cb) => { await impl[pl][m](o.eventName, cb); return 'cb1'; },
  };
};
const list = (p) => p.evaluate(() => [...window.__ln.scheduled.values()].map((n) => ({ id: n.id, title: n.title, at: n.at, type: n.extra.type, exact: n.isExactNotification, channel: n.channelId })));

await step('Android: schedules a week of reminders, all in the future, on real channels', async () => {
  const { c, p } = await open({}, fakePhone, true);
  await setup(p); await p.waitForTimeout(1600);
  const l = await list(p);
  assert.ok(l.length > 20, `only ${l.length} scheduled`);
  assert.ok(l.every((n) => n.at > Date.now()), 'one is in the past');
  assert.equal(new Set(l.map((n) => n.id)).size, l.length);
  const ch = await p.evaluate(() => window.__ln.channels);
  assert.ok(l.every((n) => ch.includes(n.channel)));
  for (const t of ['workout', 'water', 'food', 'breathe', 'weigh'].filter((t) => t !== 'weigh' || new Date().getDay() !== 1)) assert.ok(l.some((n) => n.type === t), `no ${t}`);

  // Rest timer: scheduled when a set is ticked, gone when skipped.
  await p.click('button:has-text("Start workout")');
  await p.getByRole('textbox', { name: 'Weight for set 1' }).fill('60');
  await p.getByRole('button', { name: 'Set 1 done' }).click(); await p.waitForTimeout(200);
  const rest = (await list(p)).find((n) => n.id === 1);
  assert.ok(rest && rest.channel === 'rest' && rest.at > Date.now() + 100_000);
  await p.waitForTimeout(1600);
  assert.ok((await list(p)).some((n) => n.id === 1), 're-planning wiped the rest timer');
  assert.ok((await list(p)).some((n) => n.type === 'unfinished'));
  await p.getByRole('timer').getByRole('button', { name: 'Skip' }).click(); await p.waitForTimeout(200);
  assert.ok(!(await list(p)).some((n) => n.id === 1));

  // Tapping "Add 250 ml" on a water reminder logs a drink.
  await p.evaluate(() => window.__ln.listeners.localNotificationActionPerformed({ actionId: 'water', notification: { title: 't', body: 'b', extra: { type: 'water', route: '/food' } } }));
  await p.goto(`${URL}#/food`); await p.waitForSelector('text=Remove the last one');
  // Snoozing brings it back in half an hour.
  await p.evaluate(() => window.__ln.listeners.localNotificationActionPerformed({ actionId: 'snooze', notification: { title: 'Zed', body: 'b', extra: { type: 'food', route: '/food' } } }));
  await p.waitForTimeout(300);
  const z = (await list(p)).find((n) => n.title === 'Zed');
  assert.ok(z && Math.abs(z.at - Date.now() - 30 * 60_000) < 5000);
  // Turning them off cancels everything.
  await p.goto(`${URL}#/reminders`); await p.getByRole('switch', { name: 'Reminders on this device' }).click(); await p.waitForTimeout(400);
  assert.equal((await list(p)).length, 0);
  await c.close();
});
await step('Android: never throws you into system settings when exact alarms are off', async () => {
  const { c, p } = await open({}, fakePhone, false);
  await setup(p); await p.waitForTimeout(1600);
  assert.ok((await list(p)).length > 20);
  assert.equal(await p.evaluate(() => window.__ln.exactAsked), 0);
  await p.goto(`${URL}#/reminders`); await p.waitForSelector('text=Allow exact timing');
  await c.close();
});

await step('Browser: a reminder arrives on time, once, with buttons', async () => {
  const { c, p } = await open({ permissions: ['notifications'] });
  await p.clock.install({ time: new Date('2026-12-23T16:59:30Z') });
  await setup(p); await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
  await p.clock.runFor(3000);
  const shown = () => p.evaluate(async () => (await (await navigator.serviceWorker.getRegistration()).getNotifications()).map((n) => ({ t: n.title, a: n.actions.length })));
  assert.equal((await shown()).length, 0);
  await p.clock.runFor(60_000); await p.waitForTimeout(400);
  const s = await shown();
  assert.deepEqual(s.map((x) => x.t), ['Full body A today']);
  assert.equal(s[0].a, 2);
  await c.close();
});

// Listens to what actually reaches the speakers.
const ears = () => {
  const real = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (to, ...a) { if (to === this.context.destination && this instanceof DynamicsCompressorNode && !window.__ear) { const e = (window.__ear = this.context.createAnalyser()); e.fftSize = 8192; real.call(this, e); } return real.call(this, to, ...a); };
  window.__loud = () => { if (!window.__ear) return 0; const b = new Float32Array(8192); window.__ear.getFloatTimeDomainData(b); return Math.sqrt(b.reduce((s, v) => s + v * v, 0) / b.length); };
};
const loud = (p) => p.evaluate(() => window.__loud());
await step('Sounds: every one plays, mixes, follows the volume and stops', async () => {
  const { c, p } = await open({}, ears); await setup(p, false); await p.goto(`${URL}#/sounds`);
  const names = await p.locator('main [role=switch]').evaluateAll((l) => l.map((x) => x.getAttribute('aria-label')));
  assert.equal(names.length, 32);
  await p.getByRole('switch', { name: 'Lo-fi', exact: true }).click(); // start from silence
  for (const n of names) {
    await p.getByRole('switch', { name: n, exact: true }).click(); await p.click('button:has-text("Play")');
    let l = 0; for (let i = 0; i < 60 && l < 0.0015; i++) { await p.waitForTimeout(200); l = Math.max(l, await loud(p)); }
    assert.ok(l > 0.0015, `${n} is silent`);
    await p.getByRole('switch', { name: n, exact: true }).click(); await p.waitForSelector('text=Ready to play');
  }
  await p.waitForTimeout(1700); assert.ok((await loud(p)) < 0.0005, 'still making sound after stopping');
  for (const v of ['Techno', 'Disco funk', 'Acoustic guitar']) { await p.getByRole('button', { name: v, exact: true }).click(); await p.waitForSelector(`h2:has-text("${v}")`); assert.equal(await p.locator('main [role=switch][aria-checked=true]').count(), 1, 'two pieces of music at once'); }
  await p.click('button:has-text("Pink noise")'); await p.waitForTimeout(2500); const full = await loud(p);
  await p.getByRole('slider', { name: 'Volume' }).fill('0.2'); await p.waitForTimeout(500); assert.ok((await loud(p)) < full * 0.35, 'volume does nothing');
  await p.goto(`${URL}#/food`); await p.waitForSelector('text=Pink noise playing'); await p.click('button:has-text("Stop")'); await p.waitForTimeout(1600); assert.ok((await loud(p)) < 0.0005);
  await c.close();
});
await step('Music: the focus pulse is really there, 16 times a second, and turns off', async () => {
  const { c, p } = await open({}, ears); await setup(p, false); await p.goto(`${URL}#/sounds`);
  // Records what's playing, keeps the middle of it, and measures how strongly its loudness beats at a given speed.
  const beat = () => p.evaluate(async () => {
    const e = window.__ear, x = e.context, hp = x.createBiquadFilter(), lp = x.createBiquadFilter(), a = x.createAnalyser(); hp.type = 'highpass'; hp.frequency.value = 250; lp.frequency.value = 900; a.fftSize = 32768; e.connect(hp).connect(lp).connect(a);
    let sum = {}; for (let k = 0; k < 6; k++) { await new Promise((r) => setTimeout(r, 750)); const b = new Float32Array(32768); a.getFloatTimeDomainData(b); const w = (i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / b.length); let tot = 0; for (let i = 0; i < b.length; i++) tot += b[i] ** 2 * w(i); for (const f of [16, 11.3, 21.7]) { let s = 0, q = 0; for (let i = 0; i < b.length; i++) { const v = b[i] ** 2 * w(i), t = (2 * Math.PI * f * i) / x.sampleRate; s += v * Math.sin(t); q += v * Math.cos(t); } sum[f] = (sum[f] ?? 0) + Math.hypot(s, q) / tot / 6; } }
    lp.disconnect(); return sum;
  });
  // The most sustained piece, so its own drums and plucks don't blur the reading.
  await p.click('button:has-text("Ambient")'); await p.waitForSelector('text=Playing'); await p.waitForTimeout(6000);
  await p.getByRole('radio', { name: 'High' }).click(); await p.waitForTimeout(900); const high = await beat();
  await p.getByRole('radio', { name: 'Low' }).click(); await p.waitForTimeout(900); const low = await beat();
  await p.getByRole('radio', { name: 'Off' }).click(); await p.waitForTimeout(900); const off = await beat();
  assert.ok(high[16] > 3 * Math.max(high[11.3], high[21.7]), `no clear beat: ${JSON.stringify(high)}`); console.log('     pulse strength: high', high[16].toFixed(2), 'low', low[16].toFixed(2), 'off', off[16].toFixed(2)); assert.ok(high[16] > low[16] * 1.8 && low[16] > off[16] * 2, `strength doesn't change: ${high[16]} ${low[16]} ${off[16]}`);
  await c.close();
});
await step('Study: runs a block and a break, parks thoughts, survives a reload, counts the time', async () => {
  const { c, p } = await open({ permissions: ['notifications'] }); await p.clock.install({ time: new Date('2026-12-23T10:00:00Z') });
  await setup(p); await p.goto(`${URL}#/study`);
  await p.getByLabel('What’s the one thing?').fill('Flashcards'); await p.click('button:has-text("15 min")'); await p.click('button:has-text("Start studying")');
  await p.waitForSelector('h1:has-text("Flashcards")'); await p.getByLabel('Park a thought').fill('Buy milk'); await p.click('button:has-text("Park it")');
  await p.clock.runFor(5 * 60_000); assert.match(await p.title(), /^(10:00|9:59) Flashcards/); await p.click('button:has-text("Pause")'); await p.clock.runFor(10 * 60_000); await p.waitForSelector('text=paused');
  await p.click('button:has-text("Carry on")'); await p.reload(); await p.waitForSelector('h1:has-text("Flashcards")');
  await p.goto(`${URL}#/food`); await p.waitForSelector('a:has-text("Flashcards")');
  await p.clock.runFor(10 * 60_000 + 1500); await p.goto(`${URL}#/study`); await p.waitForSelector('text=15 min done');
  await p.getByRole('radio', { name: 'Yes, done' }).click(); await p.click('text=Take a 3-minute break'); await p.waitForSelector('text=Step away'); await p.clock.runFor(181_000); await p.waitForSelector('text=Ready to go again?');
  await p.click('text=Finish for now'); await p.waitForSelector('text=over 1 block'); await p.waitForSelector('text=Buy milk');
  await c.close();
});
await step('Pomodoro: moves through every round by itself and logs each one', async () => {
  const { c, p } = await open({}, () => { Math.random = () => 0.3; }); // the same finds every time
  await p.clock.install({ time: new Date('2026-12-23T09:00:00Z') }); await setup(p, false); await p.goto(`${URL}#/study`);
  await p.getByRole('radio', { name: 'Pomodoro' }).click(); await p.waitForSelector('text=4 rounds of 25 minutes'); await p.waitForSelector('text=done by 11:10');
  await p.click('text=Change the numbers'); await p.getByLabel('Rounds').fill('2'); await p.getByLabel('Rounds').blur(); await p.click('button:has-text("Start studying")'); await p.waitForSelector('text=Round 1 of 2');
  await p.clock.runFor(25 * 60_000 + 500); await p.waitForSelector('text=Break after round 1'); await p.clock.runFor(5 * 60_000); await p.waitForSelector('text=Round 2 of 2');
  await p.clock.runFor(25 * 60_000); await p.waitForSelector('text=Long break'); await p.clock.runFor(15 * 60_000); await p.waitForSelector('text=The whole set, done'); await p.waitForSelector('text=50 min of studying over 2 rounds');
  await p.click('text=Finish for now'); await p.waitForSelector('text=over 2 blocks');
  await c.close();
});
await step('Android: study holds reminders, rings for every round, and keeps the app awake', async () => {
  const { c, p } = await open({}, fakePhone, true); await p.clock.install({ time: new Date('2026-12-23T12:30:00Z') });
  await setup(p); await p.clock.runFor(2000); await p.waitForTimeout(200);
  const rings = async () => (await list(p)).filter((n) => n.id >= 10 && n.id < 34).sort((a, b) => a.at - b.at), soon = async () => (await list(p)).filter((n) => n.type !== 'studyend' && n.at < new Date('2026-12-23T13:20:00Z').getTime());
  assert.ok((await soon()).length > 0, 'nothing to hold');
  await p.goto(`${URL}#/study`); await p.click('button:has-text("50 min")'); await p.click('button:has-text("Start studying")'); await p.clock.runFor(1500); await p.waitForTimeout(300);
  assert.equal((await soon()).length, 0, 'a reminder would interrupt');
  assert.equal((await rings()).length, 1); assert.ok(Math.abs((await rings())[0].at - new Date('2026-12-23T13:20:01Z').getTime()) < 5000);
  const s = await p.evaluate(() => ({ on: window.__svc.on, o: window.__svc.calls.at(-1) })); assert.ok(s.on); assert.equal(s.o.serviceType, 2); assert.equal(s.o.title, 'Studying with lo-fi');
  await p.clock.runFor(1000); await p.evaluate(() => window.__svc.press({ buttonId: 1 })); await p.clock.runFor(2500); await p.waitForTimeout(200);
  assert.equal(await p.evaluate(() => window.__svc.on), true, 'stopping the sound stopped the timer’s hold on the app'); assert.equal(await p.evaluate(() => window.__svc.calls.at(-1).title), 'Studying');
  await p.click('button:has-text("I’m done")'); await p.clock.runFor(2500); await p.waitForTimeout(300);
  assert.equal((await rings()).length, 0); assert.ok((await soon()).length > 0, 'reminders never came back'); assert.equal(await p.evaluate(() => window.__svc.on), false);
  await p.click('text=Finish for now'); await p.getByRole('radio', { name: 'Pomodoro' }).click(); await p.click('button:has-text("Start studying")'); await p.clock.runFor(1500); await p.waitForTimeout(300);
  assert.deepEqual((await rings()).map((n) => n.title), ['That’s your block done', 'Round 2 of 4', 'That’s your block done', 'Round 3 of 4', 'That’s your block done', 'Round 4 of 4', 'That’s your block done', 'That’s the whole set done']);
  await c.close();
});
await step('Android: deep focus asks for what it needs, hands over the timetable, and brings you back kindly', async () => {
  const { c, p } = await open({}, fakePhone, true); await p.clock.install({ time: new Date('2026-12-23T12:30:00Z') }); await setup(p); await p.goto(`${URL}#/study`);
  const g = () => p.evaluate(() => window.__guard);
  await p.getByRole('radio', { name: 'Deep focus' }).click(); await p.waitForSelector('text=Two switches to turn on first'); assert.ok(await p.locator('button:has-text("Start studying")').isVisible(), 'promises deep focus before it can do it');
  await p.locator('li:has-text("Usage access") button').click(); await p.locator('li:has-text("Display over") button').click(); assert.deepEqual((await g()).opened, ['usage', 'overlay']);
  await p.evaluate(() => { window.__guard.usage = window.__guard.overlay = true; document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForSelector('button:has-text("Start deep focus")');
  await p.click('button:has-text("Choose apps to approve")'); await p.getByRole('switch', { name: 'Anki' }).click(); await p.click('[aria-label="Close"]'); await p.waitForSelector('text=1 app approved');
  await p.getByRole('radio', { name: 'Pomodoro' }).click(); await p.click('button:has-text("Start deep focus")'); await p.waitForTimeout(300);
  const t0 = new Date('2026-12-23T12:30:00Z').getTime(), w = (await g()).started; assert.deepEqual(w.allowed, ['com.anki']); assert.deepEqual(w.windows.map((x) => x.map((t) => Math.round((t - t0) / 60_000))), [[0, 25], [30, 55], [60, 85], [90, 115]]);
  await p.goto(`${URL}#/food`); await p.evaluate(() => window.__guard.strayed({ id: 'com.social', label: 'Social' })); await p.waitForSelector('[role=alert]:has-text("Social isn’t on your list")');
  await p.click('button:has-text("2 minutes")'); assert.deepEqual((await g()).passes, [{ id: 'com.social', minutes: 2 }]);
  await p.click('button:has-text("Pause")'); await p.waitForTimeout(200); assert.equal((await g()).started, null, 'still holding while paused'); await p.click('button:has-text("Carry on")'); await p.waitForTimeout(200); assert.ok((await g()).started);
  await p.clock.runFor(2 * 60_000); await p.click('button:has-text("I’m done")'); await p.waitForTimeout(200); assert.equal((await g()).started, null); await p.waitForSelector('text=You drifted once and came back');
  await c.close();
});
await step('PC: deep focus is honest when the extension isn’t there', async () => {
  const { c, p } = await open({ viewport: { width: 1280, height: 900 }, isMobile: false }); await setup(p, false); await p.goto(`${URL}#/study`);
  await p.getByRole('radio', { name: 'Deep focus' }).click(); await p.waitForSelector('text=Or stay in the browser and add the extension'); await p.waitForSelector('text=Get it here'); await p.click('button:has-text("Start studying")'); await p.waitForSelector('text=One thing at a time'); assert.ok(!(await p.locator('text=Only your approved websites').count()));
  await c.close();
});
await step('Meditation: plays its own background sound, and stops with you', async () => {
  const { c, p } = await open({}, ears); await setup(p, false); await p.goto(`${URL}#/breathe/box`);
  await p.click('button:has-text("Waves")'); await p.click('button:has-text("Start")'); let l = 0; for (let i = 0; i < 30 && l < 0.003; i++) { await p.waitForTimeout(200); l = await loud(p); } assert.ok(l > 0.003);
  await p.goto(`${URL}#/food`); await p.waitForTimeout(2600); assert.ok((await loud(p)) < 0.0005, 'kept playing after leaving');
  await c.close();
});

await step('Workout: survives a reload, remembers it next time, forgives lazy mode', async () => {
  const { c, p } = await open();
  await setup(p, false);
  await p.getByLabel('Equipment').selectOption('lazy'); await p.click('button:has-text("Start workout")');
  await p.waitForSelector('text=0 of 10 sets done'); assert.equal(await p.locator('ol > li').count(), 5);
  await p.getByRole('button', { name: 'Set 1 done' }).click(); await p.waitForTimeout(200); await p.reload();
  await p.waitForSelector('text=1 of 10 sets done');
  await p.click('button:has-text("Finish")'); await p.click('text=Finish and save'); await p.waitForSelector('text=1 of 3 this week');
  await p.goto(`${URL}#/train/history`); await p.waitForSelector('text=15-minute session');
  await c.close();
});
await step('Dual station: aliases, limited kit, camera, rep position and workout technique', async () => {
  // Set up the receiving device first so its defaults are older than the saved kit.
  const B = await open(); await setup(B.p, false);
  const { c, p } = await open({ reducedMotion: 'reduce' });
  await p.goto(URL); await p.click('text=Set it up'); await p.click('role=button[name="Next"]');
  await p.getByRole('button', { name: 'Start from nothing' }).click();
  const find = p.getByPlaceholder('Find a piece of kit');
  await find.fill('pec fly rear delt');
  const station = p.getByRole('button', { name: /Pec fly . rear delt/i });
  await station.click();
  await find.fill('reverse butterfly');
  assert.equal(await station.getAttribute('aria-pressed'), 'true');
  for (let i = 0; i < 3; i++) await p.click('role=button[name="Next"]');
  await p.click('button:has-text("Not now")'); await p.waitForSelector('text=Coming up');
  await p.goto(URL + '#/train/exercises');
  await p.getByLabel('Filter by kit').selectOption('machine');
  const rows = p.locator('main .rows > button');
  await rows.first().waitFor(); assert.equal(await rows.count(), 2);
  for (const [query, id] of [['rear delt machine','revpec'],['pec fly','pecdeck']]) {
    await p.getByPlaceholder('Search exercises').fill(query); await rows.first().click();
    await p.waitForURL('**/#/ex/' + id);
    const slider = p.getByLabel('Move through one rep');
    await slider.fill('315');
    const pictures = new Set();
    for (const name of ['Front', 'Side', 'Above']) {
      await p.getByRole('radio', { name, exact: true }).click();
      const pic = p.locator('svg[role=img]').first();
      assert.ok((await pic.getAttribute('aria-label')).includes(name + ' view'));
      pictures.add(await pic.innerHTML());
      assert.equal(await slider.inputValue(), '315');
    }
    assert.equal(pictures.size, 3);
    if (id === 'revpec') await p.click('text=All exercises');
  }
  await p.getByRole('button', { name: 'Do it now' }).click();
  await p.click('text=Technique and mistakes');
  await p.locator('dialog[open]').getByRole('radio', { name: 'Above' }).click();
  await p.keyboard.press('Escape');
  await p.goto(URL + '#/settings');
  await p.getByRole('button', { name: /My gym.*1 of/ }).click();
  await p.getByRole('button', { name: 'Two-sided cable crossover' }).click();
  await p.keyboard.press('Escape');
  await p.goto(URL + '#/session');
  await p.getByRole('textbox', { name: 'Weight for set 1' }).fill('40');
  await p.click('main button:has-text("Swap")'); await p.click('text=It’s busy');
  await p.locator('dialog[open] .rows button').filter({ hasText: /^Cable fly/ }).first().click();
  const load = p.getByRole('textbox', { name: 'Weight for set 1' });
  assert.notEqual(await load.inputValue(), '40');
  await load.fill('15'); await p.getByRole('textbox', { name: 'Reps for set 1', exact: true }).fill('12');
  await p.getByRole('button', { name: 'Set 1 done' }).click();
  await p.getByRole('button', { name: 'Finish' }).click(); await p.click('text=Finish and save');
  await p.waitForSelector('text=What you trained');
  await p.goto(URL + '#/settings'); await p.click('text=Save a backup');
  const [download] = await Promise.all([p.waitForEvent('download'), p.click('text=Save without a password')]);
  // Read the emitted blob directly. The separate download tests cover persistence to disk.
  const backup = await p.evaluate(async (url) => (await fetch(url)).text(), download.url());
  await B.p.goto(URL + '#/settings');
  await B.p.setInputFiles('input[type=file]', { name: 'workout.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
  await B.p.waitForSelector('text=entries from the backup'); await B.p.reload();
  await B.p.getByRole('button', { name: /My gym.*2 of/ }).click();
  assert.equal(await B.p.getByRole('button', { name: /Pec fly . rear delt/i }).getAttribute('aria-pressed'), 'true');
  await B.p.keyboard.press('Escape'); await B.p.goto(URL + '#/train/history');
  await B.p.locator('summary').first().click();
  await B.p.waitForSelector('details[open] >> text=Cable fly');
  await B.p.waitForSelector('details[open] >> text=15 kg × 12');
  await c.close(); await B.c.close();
});
await step('Your gym: everything to start with, and taking kit off changes what you’re given', async () => {
  const { c, p } = await open();
  await p.goto(URL); await p.click('text=Set it up'); await p.waitForSelector('text=What brings you here?'); await p.click('role=button[name="Next"]'); await p.waitForSelector('text=What’s in your gym?');
  const count = () => p.locator('p', { hasText: 'gym exercises fit your kit' }).innerText();
  const all = await count(); assert.match(all, /^(\d+) of \1 /);
  await p.getByRole('button', { name: 'Barbell and plates' }).click(); assert.notEqual(await count(), all);
  await p.getByRole('button', { name: 'Start from nothing' }).click(); await p.getByRole('button', { name: 'Dumbbells', exact: true }).click(); await p.getByRole('button', { name: 'Flat bench' }).click();
  for (let i = 0; i < 3; i++) await p.click('role=button[name="Next"]');
  await p.click('button:has-text("Not now")'); await p.waitForSelector('text=Coming up'); await p.click('text=Review exercises');
  const names = await p.locator('ol li').allInnerTexts(); assert.ok(names.length >= 5); assert.ok(!names.some((n) => /Barbell|Cable|Machine|Seated leg|Leg press/.test(n)), names.join(', '));
  await c.close();
});
await step('Extra views: squats, presses and pulldowns preserve a scrubbed position and player height', async () => {
  const { c, p } = await open({ reducedMotion: 'reduce' });
  await setup(p, false);
  for (const [id, angle] of [['squat', 'Front'], ['dbbench', 'Head end'], ['pulldown', 'Rear']]) {
    await p.goto(URL + '#/ex/' + id);
    const slider = p.getByLabel('Move through one rep'), pic = p.locator('svg[role=img]').first();
    await slider.fill('460');
    const initial = await pic.innerHTML(), y = (await slider.boundingBox()).y;
    await p.getByRole('radio', { name: angle, exact: true }).click();
    assert.ok((await pic.getAttribute('aria-label')).includes(angle + ' view'));
    assert.notEqual(await pic.innerHTML(), initial);
    assert.equal((await slider.boundingBox()).y, y);
    await p.getByRole('radio', { name: 'Side', exact: true }).click();
    assert.equal(await pic.innerHTML(), initial);
    assert.equal(await slider.inputValue(), '460');
  }
  await c.close();
});
await step('Technique: the picture moves, pauses, and shows each mistake beside the right way', async () => {
  const { c, p } = await open();
  await setup(p, false); await p.click('button:has-text("Start workout")'); await p.click('text=Technique and mistakes');
  const d = p.locator('dialog[open]'), pic = () => d.locator('svg[role=img]').first().innerHTML();
  const a = await pic(); await p.waitForTimeout(500); assert.notEqual(await pic(), a, 'it moves');
  await d.getByRole('button', { name: 'Pause' }).click(); await p.waitForTimeout(100); const b = await pic(); await p.waitForTimeout(400); assert.equal(await pic(), b, 'it stops');
  // Drag to the bottom of the rep: it stays there and says so.
  await d.getByLabel('Move through one rep').fill('990'); assert.notEqual(await pic(), b, 'dragging moves it');
  assert.equal(await d.locator('svg[role=img]').count(), 1);
  await d.getByRole('button', { name: /Stopping halfway/ }).click(); await d.getByText('Do this', { exact: true }).waitFor(); await d.getByText('Not this', { exact: true }).waitFor();
  assert.equal(await d.locator('svg[role=img]').count(), 3); await d.getByText('The front of your thighs, just above your knees.').waitFor(); await d.getByText('Drive.').waitFor();
  await d.getByRole('button', { name: /Stopping halfway/ }).click(); assert.equal(await d.locator('svg[role=img]').count(), 1);
  await c.close();
});
await step('Every exercise has its own page: next, back to your place, a plan, and straight into a workout', async () => {
  const { c, p } = await open();
  await setup(p, false); await p.goto(`${URL}#/train/exercises`); await p.getByLabel('Muscle', { exact: true }).selectOption('chest');
  const rows = p.locator('main .rows > button'); const [a, b] = [await rows.nth(12).locator('.font-semibold').innerText(), await rows.nth(13).locator('.font-semibold').innerText()];
  await rows.nth(12).scrollIntoViewIfNeeded(); const y = await p.evaluate(() => scrollY); await rows.nth(12).click();
  await p.waitForSelector(`h1:has-text("${a}")`); await p.waitForSelector('text=13 of '); assert.equal(await p.evaluate(() => scrollY), 0);
  await p.getByRole('button', { name: `Next: ${b}` }).click(); await p.waitForSelector(`h1:has-text("${b}")`); await p.keyboard.press('ArrowLeft'); await p.waitForSelector(`h1:has-text("${a}")`);
  for (const t of ['How to do it', 'Common mistakes', 'Where you should feel it', 'Do this instead', 'Your settings']) await p.waitForSelector(`h2:has-text("${t}")`);
  // One press goes back to the list, where it was, however many you looked at.
  await p.click('text=All exercises'); await p.waitForSelector('input[type=search]'); assert.equal(await p.getByLabel('Muscle', { exact: true }).inputValue(), 'chest'); await p.waitForTimeout(100); assert.ok(Math.abs(await p.evaluate(() => scrollY) - y) < 90, 'back to the same place');
  await p.goto(`${URL}#/ex/kneepushup`); const ladder = p.locator('section', { hasText: 'Easier and harder' }).last().locator('li'); assert.deepEqual((await ladder.allInnerTexts()).map((x) => x.split('\n')[0]), ['Wall push-up', 'Incline push-up', 'Knee push-up', 'Push-up', 'Feet-raised push-up', 'Archer push-up']);
  await p.getByRole('button', { name: 'Add to plan' }).click(); await p.locator('dialog[open] .rows button').first().click(); await p.waitForSelector('text=Added to Full body A');
  await p.goto(`${URL}#/train/plan`); await p.waitForSelector('text=My full body'); await p.getByRole('button', { name: /Knee push-up/ }).click(); await p.waitForSelector('h1:has-text("Knee push-up")'); await p.waitForSelector('text=9 of 9');
  await p.getByRole('button', { name: 'Do it now' }).click(); await p.waitForSelector('text=0 of 3 sets done'); await p.waitForSelector('h1:has-text("Knee push-up")');
  await p.goto(`${URL}#/ex/plank`); await p.getByRole('button', { name: 'Add to workout' }).click(); await p.getByRole('button', { name: 'Back to your workout' }).click(); await p.waitForSelector('text=0 of 6 sets done');
  await p.goto(`${URL}#/ex/nothing`); await p.waitForSelector('text=That exercise isn’t here any more');
  await c.close();
});
await step('No kit: a full workout from any plan, with nothing to pick up', async () => {
  const { c, p } = await open();
  await setup(p, false); await p.getByLabel('Equipment').selectOption('none'); await p.click('text=Review exercises'); const names = (await p.locator('ol > li').allInnerTexts()).join(' '); assert.ok(!/Band|Barbell|Dumbbell|Machine|Cable/.test(names), names);
  await p.click('button:has-text("Start workout")'); await p.waitForSelector('text=At home, 0 min in'); assert.ok(await p.locator('ol > li').count() >= 5);
  await c.close();
});
await step('Stretching: built for where you’re tight, followed along, saved, and counted', async () => {
  const { c, p } = await open(); await p.clock.install({ time: new Date('2026-12-23T19:00:00Z') });
  await p.addInitScript(() => { window.__said = []; Object.defineProperty(window, 'speechSynthesis', { value: { cancel() {}, speak: (u) => window.__said.push(u.text) } }); });
  await setup(p, false); await p.goto(`${URL}#/train/stretch`); await p.getByRole('button', { name: 'Hamstrings' }).first().click(); await p.getByRole('button', { name: 'Calves and ankles' }).last().click(); await p.click('text=Build my routine');
  await p.getByRole('radio', { name: '5 min', exact: true }).click(); await p.click('text=Stretch now'); await p.waitForSelector('h1:has-text("Your tight spots")');
  const list = await p.locator('ol > li').allInnerTexts(); assert.ok(list.length >= 3 && list.some((x) => /Hamstring/.test(x)) && list.some((x) => /Calves/.test(x)), list.join('|'));
  await p.click('button:has-text("Start, ")'); await p.waitForSelector('text=Get into it'); await p.waitForSelector('text=Left side');
  await p.clock.runFor(9_000); await p.waitForSelector('text=Breathe in'); await p.clock.runFor(5_000); await p.waitForSelector('text=Breathe out');
  // Pausing holds the clock; carrying on picks it up where it was.
  await p.getByRole('button', { name: 'Pause' }).click(); const at = await p.locator('[role=timer]').innerText(); await p.clock.runFor(60_000); assert.equal(await p.locator('[role=timer]').innerText(), at); await p.getByRole('button', { name: 'Carry on' }).click();
  await p.clock.runFor(Number(at) * 1000 + 300); await p.waitForSelector('text=Swap sides'); await p.waitForSelector('text=Right side');
  await p.clock.runFor(8 * 60_000); await p.waitForSelector('text=What got it'); await p.getByRole('radio', { name: 'Looser' }).click();
  const said = await p.evaluate(() => window.__said); assert.match(said[0], /^First, .*left side first/); assert.ok(said.includes('Other side.')); assert.equal(said.filter((x) => x === 'Other side.').length, list.filter((x) => /each side/.test(x)).length);
  await p.click('text=More stretching'); await p.waitForSelector('text=felt looser'); assert.ok(Number(await p.getByRole('progressbar', { name: /Hamstrings/ }).getAttribute('aria-valuenow')) >= 1);
  await p.reload(); await p.waitForSelector('text=felt looser');
  // Skipping everything saves nothing.
  await p.goto(`${URL}#/flow/desk`); await p.click('button:has-text("Start, ")'); await p.click('button:has-text("Finish now")'); await p.waitForSelector('button:has-text("Start, ")');
  await c.close();
});
await step('Stretching: your own routine, one stretch’s page, the checks, and one after a workout', async () => {
  const { c, p } = await open();
  await setup(p, false); await p.goto(`${URL}#/train/stretch/routines`); await p.click('text=Hips and hamstrings'); await p.click('text=Edit your own copy'); await p.waitForSelector('h1:has-text("Your routine")');
  const n = await p.locator('main ul > li').count(); await p.getByRole('button', { name: 'Take out Lizard' }).click(); assert.equal(await p.locator('main ul > li').count(), n - 1);
  await p.getByRole('button', { name: 'Longer: Pigeon' }).click(); await p.waitForSelector('text=65 s'); await p.click('text=Add a stretch'); await p.getByPlaceholder('Search stretches').fill('neck'); await p.locator('dialog[open] .rows button').first().click(); await p.getByLabel('Name').fill('Sunday night');
  await p.click('button:has-text("Done")'); await p.waitForSelector('h1:has-text("Sunday night")'); await p.goto(`${URL}#/train/stretch/routines`); await p.waitForSelector('text=Sunday night');
  await p.goto(`${URL}#/train/stretch/all`); await p.getByLabel('Where').selectOption('glutes'); await p.locator('main .rows > button').first().click(); await p.waitForSelector('text=1 of '); for (const t of ['How to do it', 'Common mistakes', 'Too much, or not enough?']) await p.waitForSelector(`h2:has-text("${t}")`);
  await p.click('text=Add to routine'); await p.locator('dialog[open] button:has-text("Sunday night")').click(); await p.waitForSelector('text=Added to Sunday night'); await p.click('text=All stretches'); assert.equal(await p.getByLabel('Where').inputValue(), 'glutes');
  await p.goto(`${URL}#/train/stretch/checks`); await p.click('text=Measure it'); await p.getByLabel(/Gap to the floor/).fill('12'); await p.locator('dialog[open] button:has-text("Save")').click(); await p.waitForSelector('text=12 cm');
  await p.goto(`${URL}#/`); await p.click('button:has-text("Start workout")'); await p.getByRole('button', { name: 'Set 1 done' }).first().click().catch(() => {}); if (await p.locator('text=Add the weight first').count()) { await p.locator('input[aria-label="Weight for set 1"]').first().fill('40'); await p.getByRole('button', { name: 'Set 1 done' }).first().click(); }
  await p.click('button:has-text("Finish")'); await p.click('text=Finish and save'); await p.getByRole('button', { name: /Stretch what you trained/ }).click(); await p.waitForSelector('h1:has-text("After your workout")'); await p.waitForSelector('text=It won’t stop you being sore');
  await c.close();
});
await step('Android: reads aloud with the phone’s own voice, since its web view has none', async () => {
  const { c, p } = await open({}, fakePhone, true);
  await setup(p); await p.goto(`${URL}#/flow/desk`); await p.click('button:has-text("Start, ")'); await p.waitForFunction(() => window.__voice.said.length > 0); assert.match(await p.evaluate(() => window.__voice.said[0].text), /^First, Chin tuck/);
  await p.click('button:has-text("Finish now")'); await p.waitForFunction(() => window.__voice.hushed > 0);
  await p.waitForTimeout(1600); assert.ok((await list(p)).some((n) => n.type === 'stretch' && n.channel === 'training'));
  await c.close();
});
await step('Your own thing: named, muscles filled in, weight and distance, notes, and what it all trained', async () => {
  const { c, p } = await open(); await setup(p, false);
  for (const [n, id, min] of [['Quick', '1', 30], ['Long', '3', 80]]) { await p.getByLabel('Duration').selectOption(id); const t = Number((await p.locator('p:has-text(" minutes, ") b').first().innerText())); assert.ok(t <= min && (n === 'Quick' || t > 55), `${n} ${t}`); }
  await p.click('text=Review exercises'); await p.click('text=Make it my usual'); await p.reload(); assert.equal(await p.getByLabel('Duration').inputValue(), '3');
  await p.click('button:has-text("Something else")'); await p.click('text=Start with a blank workout');
  for (const [name, big] of [['Tyre flip', 'Glutes: main'], ['Sled drag', 'Hamstrings: main']]) { await p.locator('main button:has-text("Add an exercise")').click(); await p.getByPlaceholder('Search exercises').fill(name); await p.click(`button:has-text("Add “${name}” as your own")`); const f = p.locator('dialog[open]').last(); await f.getByRole('button', { name: big, exact: true }).waitFor(); if (name === 'Tyre flip') { await f.getByRole('button', { name: 'Traps', exact: true }).click(); await f.getByRole('button', { name: 'Traps: main', exact: true }).click(); await f.getByLabel('Anything else it hit').fill('Grip'); } await f.getByRole('button', { name: 'Add exercise' }).click(); await p.waitForSelector(`main >> text=${name}`); }
  await p.getByRole('textbox', { name: 'Weight for set 1' }).fill('120'); await p.getByRole('button', { name: 'Set 1 done' }).click(); await p.waitForSelector('text=/, and Grip/'); await p.click('main button:has-text("Add a note")'); await p.getByLabel('Note for today').fill('Wet grass');
  await p.locator('main button[aria-expanded=false]', { hasText: 'Sled drag' }).click(); await p.getByRole('textbox', { name: 'Weight for set 1' }).fill('60'); await p.getByRole('textbox', { name: 'Metres for set 1' }).fill('25'); await p.getByRole('button', { name: 'Set 1 done' }).click();
  await p.click('button:has-text("Finish")'); await p.click('text=Finish and save'); const did = p.locator('section', { hasText: 'What you trained' }); assert.match((await did.innerText()).replace(/\s+/g, ' '), /Glutes 1½.*Quads 1.*Traps ½/); await p.getByLabel('Notes').fill('Car park session');
  await p.goto(`${URL}#/train/history`); await p.locator('summary', { hasText: 'My workout' }).click(); for (const t of ['120 kg × 10', '60 kg for 25 m', 'Wet grass', 'Car park session']) await p.waitForSelector(`details[open] >> text=${t}`);
  // Getting a muscle wrong is fixable afterwards, and it changes the workout you've already done.
  await p.locator('details[open] button:has-text("Edit")').click(); await p.locator('main button:has-text("Change")').first().click(); const f = p.locator('dialog[open]').last(); await f.getByRole('button', { name: 'Chest', exact: true }).click(); await f.getByRole('button', { name: 'Save changes' }).click(); await p.waitForSelector('main >> text=/Works .*chest/i'); await p.click('text=Save workout');
  await p.goto(`${URL}#/train/cardio`); await p.click('button:has-text("Something else")'); await p.getByLabel('What was it?').fill('Aerial silks'); await p.getByRole('button', { name: 'Lats: main', exact: true }).waitFor(); await p.getByRole('textbox', { name: 'Minutes' }).fill('60'); await p.getByRole('button', { name: 'Save', exact: true }).click(); await p.goto(`${URL}#/train/recovery`); await p.getByRole('button', { name: /^Lats: Resting|^Lats: Nearly/ }).first().waitFor();
  await c.close();
});
await step('Your own thing: typing a name a key at a time, logging it twice, timing it, and changing what an exercise counts', async () => {
  const { c, p } = await open(); await setup(p, false); const main = () => p.locator('fieldset button.chip[aria-pressed=true]').count(), save = async () => { await p.getByRole('textbox', { name: 'Minutes' }).fill('30'); await p.getByRole('button', { name: 'Save', exact: true }).click(); await p.waitForTimeout(150); };
  await p.goto(`${URL}#/train/cardio`); await p.click('button:has-text("Something else")'); await p.getByLabel('What was it?').focus(); await p.keyboard.type('running club'); assert.equal(await p.getByLabel('What was it?').inputValue(), 'running club');
  await p.getByLabel('What was it?').fill('Aerial silks'); const n = await main(); assert.ok(n > 2); await save(); assert.equal(await main(), n, 'muscles stay for the next one');
  await p.goto(`${URL}#/`); await p.waitForSelector('text=to go this week'); await p.goto(`${URL}#/train/cardio`); await p.waitForSelector('text=Log some cardio'); assert.equal(await main(), n, 'and after coming back');
  await p.click('button:has-text("Time it instead")'); await p.click('role=group[name="What did you do?"] >> button:has-text("Walk")'); await p.click('button:has-text("Stop")'); assert.equal(await main(), n, 'and when timed');
  await p.click('button:has-text("Something else")'); await p.getByLabel('What was it?').fill('run'); await save(); await p.waitForSelector('role=button[name="Run"][pressed=true]');
  await p.goto(`${URL}#/`); await p.getByLabel('Duration').selectOption('3'); await p.click('text=Review exercises'); await p.click('text=Make it my usual'); await p.click('button:has-text("Something else")'); await p.click('text=Start with a blank workout'); await p.click('main button:has-text("Add an exercise")'); await p.getByPlaceholder('Search exercises').fill('Tyre flip'); await p.click('button:has-text("Add “Tyre flip” as your own")'); await p.locator('dialog[open]').last().getByRole('button', { name: 'Add exercise' }).click(); await p.getByRole('textbox', { name: 'Weight for set 1' }).fill('100'); await p.click('role=button[name="Set 1 done"]'); await p.click('button:has-text("Finish")'); await p.click('text=Finish and save'); await p.waitForSelector('text=What you trained');
  await p.goto(`${URL}#/`); assert.equal(await p.getByLabel('Duration').inputValue(), '3');
  await p.goto(`${URL}#/train/history`); await p.locator('summary').first().click(); await p.click('details[open] button:has-text("Edit")'); await p.locator('main button:has-text("Change")').first().click(); const f = p.locator('dialog[open]').last(); await f.getByRole('radio', { name: 'Metres' }).click(); await f.getByRole('button', { name: 'Save changes' }).click(); await p.waitForSelector('text=/Logged as 10 reps/'); await p.click('text=Save workout'); await p.locator('summary').first().click(); await p.waitForSelector('details[open] >> text=100 kg × 10');
  await c.close();
});
await step('Entries from a newer version on another device: every screen still opens', async () => {
  const { c, p } = await open(); await setup(p, false);
  await p.evaluate(async () => { const t = Date.now(), day = new Date(t - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10), rows = [
    { id: 's1', kind: 'session', updatedAt: t, data: { day, start: t - 4e6, end: t - 1e6, status: 'done', plan: 'later', planDay: 'zz', place: 'spaceship', energy: 7, lastTouch: t, slots: [{ slot: 'x', exercise: 'newthing', lo: 5, hi: 8, rest: 90, how: 'later', sets: [{ kg: 5, reps: 5, done: true }, { m: 5, done: true }, { done: true }, { band: { bands: ['ghost'] }, reps: 3, done: true }] }] } },
    { id: 'c1', kind: 'cardio', updatedAt: t, data: { day, start: t, what: 'Hoverboard', mins: 30, main: ['wings'], help: ['tail'] } }, { id: 'e1', kind: 'exercise', updatedAt: t, data: { name: 'Odd one', pattern: 'levitate', primary: ['wings'], secondary: [], kind: 'laser', needs: [['orb']], cues: [], own: true } },
    { id: 'a1', kind: 'session', updatedAt: t, data: { day, start: t, status: 'active', plan: 'later', planDay: 'y', place: 'spaceship', energy: 7, lastTouch: t, slots: [{ slot: 'e1', exercise: 'e1', lo: 5, hi: 8, rest: 90, sets: [{ reps: 5, done: false }] }] } }, { id: `checkin:${day}`, kind: 'checkin', updatedAt: t, data: { day, place: 'spaceship', energy: 7 } }, { id: 'n1', kind: 'later', updatedAt: t, data: {} }];
    await new Promise((ok) => { const r = indexedDB.open('wellness'); r.onsuccess = () => { const tx = r.result.transaction('records', 'readwrite'); rows.forEach((x) => tx.objectStore('records').put(x)); tx.oncomplete = () => { r.result.close(); ok(); }; }; }); });
  await p.reload(); await p.waitForSelector('text=sets done'); // an open workout is where the app opens
  await p.goto(`${URL}#/`); await p.waitForSelector('text=Your workout’s still open');
  for (const r of ['', 'session', 'train/plan', 'train/exercises', 'train/history', 'train/cardio', 'train/recovery', 'train/stretch', 'train/swaps', 'breathe', 'mind', 'mind/report', 'mind/programme', 'meditate', 'sleep', 'sleep/night', 'journal', 'routines', 'routine/revise', 'routine/none', 'review', 'study', 'study/plan', 'study/topics', 'sounds', 'build', 'food', 'progress', 'progress/lifting', 'progress/calories', 'rewards', 'reminders', 'settings', 'edit/s1', 'done/s1', 'ex/newthing', 'ex/e1', 'pose/none', 'plan/later']) { await p.goto(`${URL}#/${r}`); await p.waitForTimeout(120); await p.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true))); await p.waitForTimeout(40); const t = await p.evaluate(() => document.querySelector('main').innerText); assert.ok(t.trim().length > 20 && !/stopped working|undefined|NaN/.test(t), `#/${r}: ${t.slice(0, 200)}`); }
  await c.close();
});
await step('Flexibility: loosens one muscle four ways, rates it, learns, and runs a goal over weeks', async () => {
  const { c, p } = await open(); await setup(p, false); await p.clock.install();
  await p.goto(`${URL}#/train/stretch/muscles`); await p.getByRole('button', { name: 'Hamstrings, on the body' }).click(); await p.waitForSelector('h1:has-text("Loosen your hamstrings")');
  const names = () => p.locator('ol .font-semibold').allInnerTexts(); await p.getByRole('radio', { name: /^Normal/ }).click(); assert.equal((await names()).length, 5); assert.ok((await names()).includes('Push down your thighs'), 'no roller, so hands');
  await p.locator('button.chip:has-text("Foam roller")').click(); assert.ok((await names()).includes('Roll your hamstrings')); const was = (await names())[2]; await p.getByLabel(`Swap ${was}`).click(); assert.notEqual((await names())[2], was);
  await p.getByRole('radio', { name: /^Quick/ }).click(); assert.equal((await names()).length, 3); await p.getByRole('radio', { name: /^Normal/ }).click();
  await p.getByRole('slider').fill('8'); await p.click('button:has-text("Start, ")'); 
  let pushed = false; for (let i = 0; i < 200 && !(await p.locator('button:has-text("Back to your hamstrings")').count()); i++) { await p.clock.runFor(3000); if (await p.locator('text=Push gently').count()) pushed = true; } assert.ok(pushed, 'tells you when to push');
  await p.getByRole('slider').fill('3'); await p.waitForSelector('text=5 looser than when you started'); await p.click('button:has-text("Back to your hamstrings")'); await p.waitForSelector('text=8 to 3');
  await p.goto(`${URL}#/train/stretch/checks`); await p.getByLabel('Start Loosen up all over').click(); await p.waitForSelector('text=0 of 4 done this week'); await p.click('button:has-text("Next session")'); await p.getByRole('radio', { name: /^Quick/ }).click(); await p.click('button:has-text("Start, ")');
  for (let i = 0; i < 250 && !(await p.locator('text=/Session 1 of 24 done/').count()); i++) await p.clock.runFor(3000); await p.waitForSelector('text=/Session 1 of 24 done. 3 more this week/');
  await p.goto(`${URL}#/train/stretch/goals`); await p.waitForSelector('text=Today’s is done'); await p.waitForSelector('button:has-text("back, sides and stomach")'); await p.click('text=Time to measure: toe touch'); await p.waitForSelector('text=Measure yourself');
  await p.goto(`${URL}#/pose/hamstrap`); await p.waitForSelector('text=Go further: push, then relax'); await p.goto(`${URL}#/loosen/nothere`); await p.waitForSelector('text=That muscle isn’t here');
  await c.close();
});
await step('Flexible: a blank workout with your own exercise, changed as you go, then fixed afterwards', async () => {
  const { c, p } = await open();
  await setup(p, false);
  await p.click('button:has-text("Something else")'); await p.click('text=Start with a blank workout');
  await p.waitForSelector('text=Nothing in here yet'); await p.locator('main button:has-text("Add an exercise")').click();
  await p.click('dialog[open] >> text=Make your own'); const f = p.locator('dialog[open]').last();
  await f.getByLabel('Name').fill('Stone carry'); await f.getByRole('button', { name: 'Upper back: main', exact: true }).waitFor(); await f.getByRole('button', { name: 'Quads', exact: true }).click(); await f.getByRole('radio', { name: 'Reps' }).click(); await f.getByRole('button', { name: 'Add exercise' }).click();
  await p.waitForSelector('main >> text=Stone carry'); await p.getByRole('textbox', { name: 'Weight for set 1' }).fill('30'); await p.getByRole('button', { name: 'Set 1 done' }).click();
  await p.locator('main button:has-text("Add an exercise")').click(); await p.getByPlaceholder('Search exercises').fill('hack squat'); await p.locator('dialog[open] .rows > button').first().click(); await p.waitForTimeout(150);
  assert.equal(await p.locator('ol > li').count(), 2);
  await p.locator('main button[aria-expanded]', { hasText: 'Hack squat' }).click(); await p.click('main button:has-text("Change")'); await p.click('text=Do it sooner'); await p.waitForTimeout(100);
  assert.match(await p.locator('ol > li').first().innerText(), /Hack squat/);
  await p.reload(); await p.waitForSelector('main >> text=Stone carry'); // your own exercise survives a restart
  await p.click('button:has-text("Finish")'); await p.click('text=Finish and save'); await p.waitForSelector('text=1 of 3 this week');
  await p.goto(`${URL}#/train/history`); await p.locator('summary', { hasText: 'My workout' }).click(); await p.locator('details[open] button:has-text("Edit")').click();
  await p.getByLabel('Stone carry set 1 weight').fill('32.5'); await p.getByLabel('Name', { exact: true }).fill('Stones'); await p.locator('main button', { hasText: 'Save workout' }).click();
  await p.locator('summary', { hasText: 'Stones' }).click(); await p.waitForSelector('text=32.5 kg');
  // Kept as a day in a plan of your own, then changed there.
  await p.click('details[open] >> text=Save to a plan'); await p.goto(`${URL}#/train/plan`); await p.click('text=Change plan'); await p.locator('dialog[open]').getByRole('radio', { name: /My plan/ }).click(); await p.waitForTimeout(150);
  await p.click('button:has-text("Edit plan")'); await p.click('text=Add a day'); await p.locator('main button:has-text("Add an exercise")').last().click(); await p.getByPlaceholder('Search exercises').fill('plank'); await p.locator('dialog[open] .rows > button').first().click(); await p.keyboard.press('Escape');
  await p.locator('main ul li', { hasText: /plank/i }).waitFor();
  await p.reload(); await p.waitForSelector('text=Day 2');
  const kept = await p.locator('main ul li').allInnerTexts(); assert.ok(kept.some((t) => /plank/i.test(t)), `after a restart the plan had: ${kept.join(' | ')}`);
  await c.close();
});
await step('Nothing is lost if the app dies before a change finishes saving', async () => {
  const { c, p } = await open();
  await setup(p, false); await p.goto(`${URL}#/food`); await p.getByRole('textbox', { name: 'Calories' }).first().fill('1111'); await p.waitForTimeout(400);
  await p.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new DOMException('killed', 'AbortError'); }; }); // from here on, no write ever finishes
  await p.getByRole('textbox', { name: 'Calories' }).first().fill('2222'); await p.waitForTimeout(200);
  await p.reload(); await p.waitForSelector('text=Copy the two numbers');
  assert.equal(await p.getByRole('textbox', { name: 'Calories' }).first().inputValue(), '2222');
  await p.waitForTimeout(300); assert.equal(await p.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => k.includes('pending')))), '[]', 'and it’s tidied up once it’s safe');
  await p.reload(); await p.waitForSelector('text=Copy the two numbers'); assert.equal(await p.getByRole('textbox', { name: 'Calories' }).first().inputValue(), '2222');
  await c.close();
});
await step('Rewards: turning up counts, bags open, finds go on the bar, and it all survives a reload', async () => {
  const { c, p } = await open({}, () => { Math.random = () => 0.3; }); // the same finds every time
  await p.clock.install({ time: new Date('2026-12-23T09:00:00Z') }); await setup(p, false);
  await p.waitForSelector('text=Day 1'); await p.waitForSelector('text=Open your welcome bag'); await p.clock.runFor(4000);
  await p.click('text=Open your welcome bag'); await p.click('dialog >> text=Unzip it >> nth=-1'); await p.clock.runFor(900); await p.waitForSelector('text=/(Rare|Epic|Legendary), and new/');
  const name = await p.locator('dialog h2').textContent(); await p.click('text=/Put it on your bar|Use this bar/'); await p.click('text=Next bag (1 left)');
  await p.waitForSelector('dialog >> text=Morning bag'); await p.locator('dialog button:has-text("Unzip it")').click(); await p.clock.runFor(900); await p.waitForSelector('text=Next one in 2 h'); await p.click('dialog >> text=Done');
  await p.waitForSelector('text=/Next bag in (2 h|1 h 59)/'); await p.clock.runFor(9000); await p.click('button:has-text("250 ml")'); await p.waitForSelector('text=+2 chalk');
  await p.reload(); await p.goto(`${URL}#/rewards`); await p.waitForSelector(`button[aria-pressed=true][aria-label="${name}"]`); await p.waitForSelector('text=1 day in a row'); assert.equal(await p.locator('text=Open 1').count(), 0);
  // The next day, at midday: a longer run and a new bag. The day after that is missed, and a spare covers it.
  await p.clock.setSystemTime(new Date('2026-12-24T12:00:00Z')); await p.goto(`${URL}#/`); await p.reload(); await p.waitForSelector('text=Day 2 in a row'); await p.waitForSelector('text=Open your midday bag');
  await p.clock.setSystemTime(new Date('2026-12-26T23:00:00Z')); await p.reload(); await p.waitForSelector('text=A spare day covered you'); await p.waitForSelector('text=/Next bag in 6 h/');
  // Off means off.
  await p.goto(`${URL}#/settings`); await p.click('[role=switch][aria-label=Rewards]'); await p.goto(`${URL}#/`); await p.waitForSelector('text=Coming up'); assert.equal(await p.locator('text=in a row').count(), 0); assert.equal(await p.locator('[aria-label=Rewards]').count(), 0);
  await c.close();
});
await step('Rewards: a finished workout earns a bag, and nothing pops up in the middle of one', async () => {
  const { c, p } = await open(); await setup(p, false); await p.getByLabel('Equipment').selectOption('lazy'); await p.click('button:has-text("Start workout")');
  await p.locator('.tick').first().click(); await p.waitForTimeout(600); assert.equal(await p.locator('.cheer').count(), 0);
  await p.click('text=Finish'); await p.locator('dialog button:has-text("Finish"), dialog button:has-text("Save")').first().click({ timeout: 4000 }).catch(() => {}); await p.waitForSelector('text=How do you feel now?');
  await p.waitForSelector('text=/Open (\\d+ gym bags|your)/'); await p.waitForSelector('.cheer'); await c.close();
});
await step('Progress: says what’s going up and what’s stuck, and what you choose changes your next workout', async () => {
  const { c, p } = await open(); await p.goto(URL); await p.clock.setFixedTime(new Date('2026-12-23T12:00:00Z')); await p.reload(); await p.click('text=Look round with sample data'); await p.goto(`${URL}#/progress`); await p.click('nav >> text=Lifting');
  await p.waitForSelector('text=/regular lifts/'); await p.locator('li:has-text("Stalled") > button').first().click(); await p.waitForSelector('text=Next time:'); assert.ok(await p.locator('li:has-text("Stalled") ul li').count());
  await p.waitForSelector('text=Going up'); await p.click('role=radio[name="Sets"]'); await p.waitForSelector('text=/\\d+ sets?/');
  const [f] = await Promise.all([p.waitForEvent('download'), p.click('text=Save as a spreadsheet file')]); const csv = readFileSync(await f.path(), 'utf8'); assert.match(csv, /^\ufeffDate,Workout,Exercise/); assert.ok(csv.split('\n').length > 200);
  await p.click('role=radio[name="Lighter week"]'); await p.waitForSelector('text=This is a lighter week'); await p.goto(`${URL}#/`); await p.waitForSelector('text=/Lighter week until/'); await p.click('text=End it now'); await p.waitForTimeout(200); assert.equal(await p.locator('text=Time for a lighter week?').count(), 0);
  await p.goto(`${URL}#/progress/studying`); await p.waitForSelector('text=/blocks through to the end/'); await p.waitForSelector('text=/deep focus, and you drifted/'); await c.close();
});
await step('Studying: finished blocks lead to longer ones, and nothing tempts you out of one', async () => {
  const { c, p } = await open(); await setup(p, false); await p.waitForSelector('[aria-label=Rewards] >> text=/\\d/');
  await p.evaluate(async () => { const r = indexedDB.open('wellness'); await new Promise((f) => (r.onsuccess = f)); const t = r.result.transaction('records', 'readwrite'); for (let i = 1; i < 5; i++) { const d = new Date(Date.now() - i * 864e5); t.objectStore('records').put({ id: `x${i}`, kind: 'study', updatedAt: 1, data: { day: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, start: +d, secs: 1500, mins: 25 } }); } await new Promise((f) => (t.oncomplete = f)); });
  await p.goto(`${URL}#/progress/studying`); await p.reload(); await p.waitForSelector('text=Try 50 minutes'); await p.click('text=Set up 50 minutes'); await p.waitForSelector('button[aria-pressed=true]:has-text("50 min")');
  await p.click('button:has-text("Start studying")'); await p.waitForSelector('text=One thing at a time'); assert.equal(await p.locator('[aria-label=Rewards] >> text=/\\d/').count(), 0); assert.equal(await p.locator('.cheer').count(), 0); await c.close();
});
await step('Splits: pick push/pull/legs, see every muscle, and mix bands with your kit', async () => {
  const { c, p } = await open(); await setup(p, false); await p.goto(`${URL}#/train`); await p.click('text=Change plan'); await p.click('dialog >> role=radio[name="6"]'); await p.click('dialog >> role=radio[name=/^Push \\/ pull \\/ legs 3/]');
  for (const n of ['Push A', 'Pull A', 'Legs A', 'Push B', 'Pull B', 'Legs B']) await p.waitForSelector(`h3:has-text("${n}")`);
  await p.waitForSelector('text=What it trains'); for (const m of ['Traps', 'Inner thighs', 'Side abs', 'Forearms']) assert.ok(parseFloat(await p.locator(`li:has-text("${m}") .num`).last().textContent()) > 0, m);
  await p.getByLabel('See it with').selectOption('none'); await p.waitForSelector('text=Table row'); await p.getByLabel('See it with').selectOption('mix'); await p.waitForSelector('text=Dumbbell overhead press with a band');
  // Do the mixed one: a set has a weight and a band, and both are remembered.
  await p.goto(`${URL}#/`); await p.getByLabel('Equipment').selectOption('mix'); await p.click('text=Review exercises'); await p.waitForSelector('text=/My gym, with 4 bands/'); await p.click('button:has-text("Start workout")');
  await p.click('button[aria-expanded=false]:has-text("Dumbbell overhead press with a band")'); await p.waitForSelector('text=/^plus/'); await p.locator('[aria-label="Band for set 1: Red"]').click(); await p.click('dialog >> text="Black"');
  await p.locator('input[aria-label="Weight for set 1"]').fill('12'); await p.locator('input[aria-label="Reps for set 1"]').fill('10'); await p.click('[aria-label="Set 1 done"]');
  await p.click('text=Finish'); await p.click('dialog button:has-text("Finish and save")'); await p.goto(`${URL}#/train/history`); await p.click('summary'); await p.waitForSelector('text=12 kg + Black × 10'); await c.close();
});
await step('No kit: loads a rucksack, says how to make it hard, and knows what’s in the house', async () => {
  const { c, p } = await open(); await setup(p, false); await p.getByLabel('Equipment').selectOption('none'); await p.click('text=Review exercises'); await p.waitForSelector('text=/Your body, a rucksack/'); await p.waitForSelector('text=Table row');
  await p.click('button:has-text("Your body, a rucksack") >> text=Change'); await p.click('[role=switch][aria-label="Sturdy table"]'); await p.keyboard.press('Escape'); await p.waitForTimeout(150); assert.equal(await p.locator('ol >> text=Table row').count(), 0);
  await p.click('button:has-text("Start workout")'); await p.waitForSelector('text=Make it count.'); await p.waitForSelector('text=Rucksack squat'); await c.close();
});
await step('Not here: swapping something your gym lacks takes it off your kit', async () => {
  const { c, p } = await open();
  await setup(p, false); await p.goto(`${URL}#/build?m=quads`); await p.click('text=Pick muscles one by one').catch(() => {});
  await p.goto(`${URL}#/`); await p.click('button:has-text("Something else")'); await p.click('text=Start with a blank workout'); await p.locator('main button:has-text("Add an exercise")').click(); await p.getByPlaceholder('Search exercises').fill('hack squat'); await p.locator('dialog[open] .rows > button').first().click();
  await p.click('main button:has-text("Swap")'); await p.click('text=Not here'); await p.locator('dialog[open] .rows button').first().click(); await p.waitForSelector('text=hack squat is off your gym’s list');
  await p.goto(`${URL}#/settings`); const match = (await p.getByText(/^\d+ of \d+ kinds of kit/).first().innerText()).match(/(\d+) of (\d+)/);
  assert.ok(match); assert.equal(Number(match[1]), Number(match[2]) - 1);
  await c.close();
});
await step('Cardio, recovery and what you burn all add up from what’s logged', async () => {
  const { c, p } = await open();
  await setup(p, false); await p.goto(`${URL}#/train/cardio`);
  await p.getByRole('button', { name: 'Run', exact: true }).click(); await p.getByRole('textbox', { name: 'Minutes' }).fill('40'); await p.getByRole('textbox', { name: 'Distance (km)' }).fill('8'); await p.waitForSelector('text=5:00 per km'); await p.getByRole('radio', { name: 'Hard' }).click(); await p.locator('main').getByRole('button', { name: 'Save', exact: true }).click();
  await p.waitForSelector('text=80 of 150 active minutes');
  await p.goto(`${URL}#/train/recovery`); await p.getByRole('button', { name: 'Quads: Resting' }).first().click(); await p.click('button:has-text("Feels fine")'); await p.getByRole('button', { name: 'Quads: Ready' }).first().waitFor();
  await p.goto(`${URL}#/food`); await p.waitForSelector('text=Days with food logged');
  await p.goto(`${URL}#/settings`); await p.click('text=Look round with sample data'); await p.goto(`${URL}#/food`); await p.waitForSelector('text=give or take'); await p.click('button:has-text("Use this")'); await p.waitForSelector('text=That’s your target');
  await c.close();
});
await step('Upgrading: a phone with version 1.1 on it keeps its data and gets the new kit list', async () => {
  const { c, p } = await open();
  await p.goto(URL); await p.waitForSelector('text=Set it up');
  await p.evaluate(async () => {
    const old = { id: 'profile', kind: 'profile', updatedAt: 1, data: { name: '', plan: 'full3', trainDays: [1, 3, 5], bands: [], hasAnchor: false, gym: { equipment: ['dumbbells', 'bench', 'incline'], dbMin: 2, dbMax: 24, dbStep: 2, barKg: 20, plates: [20], machineStep: 5 }, swaps: {}, avoid: {}, fuelMode: 'total', waterTarget: 2000, setupDone: true } };
    const day = new Date().toISOString().slice(0, 10), s = { id: 's1', kind: 'session', updatedAt: 2, data: { day, start: Date.now() - 7e6, end: Date.now() - 5e6, status: 'done', plan: 'full3', planDay: 'a', place: 'gym', energy: 2, lastTouch: 1, slots: [{ slot: 'bench', exercise: 'dbbench', lo: 6, hi: 10, rest: 90, sets: [{ done: true, kg: 20, reps: 10 }] }] } };
    const db = await new Promise((ok) => { const r = indexedDB.open('wellness'); r.onsuccess = () => ok(r.result); }); const t = db.transaction('records', 'readwrite'); t.objectStore('records').put(old); t.objectStore('records').put(s); await new Promise((ok) => { t.oncomplete = ok; }); db.close();
  });
  await p.reload(); await p.waitForSelector('text=Coming up'); await p.goto(`${URL}#/train/history`); await p.locator('summary', { hasText: 'Full body A' }).click(); await p.waitForSelector('text=20 kg × 10');
  await p.goto(`${URL}#/settings`); await p.waitForSelector('text=kinds of kit'); await p.goto(`${URL}#/train/recovery`); await p.getByRole('button', { name: 'Chest: Resting' }).first().waitFor();
  await p.goto(`${URL}#/reminders`); assert.equal(await p.getByRole('radio', { name: /^Plenty/ }).getAttribute('aria-checked'), 'true', 'updating changed how many reminders they get');
  await c.close();
});
await step('Every screen fits a small phone and a large one, light and dark', async () => {
  for (const [width, colorScheme] of [[320, 'light'], [412, 'dark'], [768, 'light'], [1280, 'dark']]) {
    const { c, p } = await open({ viewport: { width, height: 800 }, colorScheme });
    await p.goto(URL); await p.click('text=Look round with sample data');
    for (const r of ['/', '/train', '/train/swaps', '/train/exercises', '/train/history', '/train/recovery', '/train/cardio', '/train/stretch', '/train/stretch/routines', '/train/stretch/all', '/train/stretch/checks', '/train/stretch/muscles', '/loosen/lowerback', '/ex/bss', '/ex/plank', '/pose/pigeon', '/flow/mine', '/flow/after', '/flow/sun', '/build', '/edit/new', '/mind', '/mind/report', '/mind/programme', '/breathe', '/breathe/box', '/breathe/storytrain', '/breathe/timer', '/meditate', '/sleep', '/sleep/night', '/journal', '/routines', '/routine/revise', '/scene/cafe', '/study', '/study/plan', '/study/topics', '/review', '/sounds', '/food', '/progress', '/progress/lifting', '/progress/calories', '/progress/studying', '/rewards', '/reminders', '/settings']) {
      await p.goto(`${URL}#${r}`); await p.waitForTimeout(60);
      const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(over <= 0, `${r} is ${over}px too wide at ${width}`);
    }
    await p.goto(`${URL}#/flow/hips`); await p.click('button:has-text("Start, ")'); await p.waitForTimeout(100); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `stretching too wide at ${width}`);
    await p.goto(`${URL}#/`); await p.click('button:has-text("Start workout")'); await p.waitForTimeout(100);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `workout too wide at ${width}`);
    await c.close();
  }
});

// ── Sync, against a stand-in for GitHub with real version checks.
const repo = { private: true, file: null, sha: 0, clash: 0, puts: 0 };
const github = async (c) => c.route('https://api.github.com/**', async (route) => {
  const q = route.request(), path = new globalThis.URL(q.url()).pathname, headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  const send = (status, json) => route.fulfill({ status, headers, json });
  if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
  if (path === '/repos/me/data') return send(200, { private: repo.private, permissions: { push: true } });
  if (q.method() === 'GET') return repo.file ? send(200, { sha: String(repo.sha), content: repo.file, size: 1 }) : send(404, {});
  const b = q.postDataJSON(); repo.puts++;
  if (repo.clash-- > 0) return send(409, {});
  if (repo.file && b.sha !== String(repo.sha)) return send(409, {});
  repo.file = b.content; repo.sha++; return send(200, {});
});
const c_offline = (x) => x.c.route('https://api.github.com/**', (r) => r.abort());
const connect = async (p) => { await p.goto(`${URL}#/settings`); await p.click('text=Use a private GitHub repository instead'); await p.getByLabel('Repository', { exact: true }).fill('me/data'); await p.getByLabel('Token', { exact: true }).fill('test-token'); await p.click('button:has-text("Connect")'); };
await step('Sync: refuses a public repository and uploads nothing', async () => {
  repo.private = false;
  const { c, p } = await open(); await github(c); await setup(p, false); await connect(p);
  await p.waitForSelector('text=is public, so anyone could read');
  assert.equal(repo.puts, 0); repo.private = true; await c.close();
});
await step('Sync: two devices end up with both sets of data, even when they clash', async () => {
  const A = await open(), B = await open(); await github(A.c); await github(B.c);
  await setup(A.p, false); await setup(B.p, false);
  await A.p.click('button:has-text("250 ml")'); await B.p.goto(`${URL}#/food`); await B.p.click('button:has-text("500 ml")');
  await connect(A.p); await A.p.waitForSelector('text=Last synced');
  repo.clash = 1; await connect(B.p); await B.p.waitForSelector('text=Last synced');
  await A.p.click('text=Sync now'); await A.p.waitForTimeout(800);
  for (const x of [A, B]) { await x.p.goto(`${URL}#/food`); await x.p.waitForSelector('text=750 of 2000 ml'); }
  // A deletion travels too, and doesn't come back.
  await A.p.click('text=Remove the last one'); await A.p.goto(`${URL}#/settings`); await A.p.click('text=Sync now'); await A.p.waitForTimeout(600);
  await B.p.goto(`${URL}#/settings`); await B.p.click('text=Sync now'); await B.p.waitForTimeout(600);
  await B.p.goto(`${URL}#/food`); assert.ok(!(await B.p.locator('main').innerText()).includes('750 of'));
  const puts = repo.puts; await B.p.goto(`${URL}#/settings`); await B.p.click('text=Sync now'); await B.p.waitForTimeout(500);
  assert.equal(repo.puts, puts, 'uploaded again with nothing new');
  const saved = Buffer.from(repo.file, 'base64').toString(); assert.ok(!saved.includes('test-token'), 'the token leaked into the sync file');
  await A.c.close(); await B.c.close();
});
// Google Drive, as each device sees it: a phone gets one file through Android's picker, a PC gets a real folder.
const drive = { file: null, fail: null, picked: null, writes: 0 };
const phoneDrive = () => {
  const no = (code) => Object.assign(new Error(code), { code });
  const go = (f) => async (o) => { const r = await f(o); if (r?.fail) throw no(r.fail); return r ?? {}; };
  window.__files = { pick: go((o) => window.__drive('pick', o)), read: go((o) => window.__drive('read', o)), write: go((o) => window.__drive('write', o)), forget: async () => ({}) };
};
const withDrive = async (c) => {
  await c.exposeFunction('__drive', (what, o) => {
    if (what === 'pick') { if (drive.picked === 'cancel') return { fail: 'CANCELLED' }; if (o.create) drive.file = ''; return { uri: drive.picked ?? 'content://com.google.android.apps.docs.storage/document/1', name: 'wellness-sync.json' }; }
    if (drive.fail) return { fail: drive.fail };
    if (what === 'read') return drive.file === null ? { fail: 'GONE' } : { text: drive.file };
    drive.file = o.text; drive.writes++; return {};
  });
  await c.addInitScript(phoneDrive); await c.addInitScript(fakePhone, true);
};
const pcFolder = () => { window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('My Drive', { create: true }); };
const pcFile = (p, name, text) => p.evaluate(async ([n, t]) => { const d = await window.showDirectoryPicker(), h = await d.getFileHandle(n, { create: true }); if (t !== undefined) { const w = await h.createWritable(); await w.write(t); await w.close(); } return (await h.getFile()).text(); }, [name, text]);
const NAME = 'wellness-sync.json';
await step('Google Drive: phone and PC share one file, whichever way round they start', async () => {
  Object.assign(drive, { file: null, fail: null, picked: null, writes: 0 });
  const A = await open(); await withDrive(A.c); await setup(A.p, false);
  await A.p.goto(`${URL}#/train/plan`); await A.p.getByRole('button', { name: /Change plan|Choose|Other plans|Switch/ }).first().click(); await A.p.getByRole('radio', { name: /^Push \/ pull \/ legs 3/ }).click(); await A.p.goto(`${URL}#/`); await A.p.click('button:has-text("250 ml")');
  // Backing out of the picker does nothing at all.
  drive.picked = 'cancel'; await A.p.goto(`${URL}#/settings`); await A.p.click('text=Make a sync file'); await A.p.waitForTimeout(200); await A.p.waitForSelector('text=Make a sync file'); assert.equal(drive.writes, 0);
  // Somebody else's file is refused and left exactly as it was.
  drive.picked = null; drive.file = '{"shopping":["eggs"]}'; await A.p.click('text=Use one I’ve already made'); await A.p.waitForSelector('text=That isn’t a Wellness sync file'); assert.equal(drive.file, '{"shopping":["eggs"]}');
  await A.p.click('text=Make a sync file'); await A.p.waitForSelector('text=Last synced today'); await A.p.waitForSelector('text=No other device has joined yet'); assert.equal(drive.writes, 1);

  // The PC was set up later, on its own, with a different plan. Joining keeps the phone's plan and both sets of entries.
  const B = await open({ viewport: { width: 1280, height: 860 }, isMobile: false, hasTouch: false }, pcFolder); await setup(B.p, false);
  await pcFile(B.p, NAME, drive.file); await B.p.goto(`${URL}#/settings`); await B.p.click('button:has-text("Choose the folder")'); await B.p.waitForSelector('text=Phone: today at');
  await B.p.goto(`${URL}#/train/plan`); await B.p.waitForSelector('text=Push / pull / legs');
  await B.p.goto(`${URL}#/food`); await B.p.click('button:has-text("500 ml")'); await B.p.goto(`${URL}#/settings`); await B.p.click('text=Sync now'); await B.p.waitForTimeout(500);
  drive.file = await pcFile(B.p, NAME); await A.p.click('text=Sync now'); await A.p.waitForSelector('text=PC: today at'); await A.p.goto(`${URL}#/food`); await A.p.waitForSelector('text=750 of 2000 ml');
  // Nothing new, nothing written.
  const n = drive.writes; await A.p.goto(`${URL}#/settings`); await A.p.click('text=Sync now'); await A.p.waitForTimeout(400); assert.equal(drive.writes, n);

  // Both change it while apart, and Drive keeps a second copy. Everything still ends up on both.
  await A.p.goto(`${URL}#/`); await A.p.click('button:has-text("250 ml")'); await A.p.goto(`${URL}#/settings`); await A.p.click('text=Sync now'); await A.p.waitForTimeout(400);
  await B.p.goto(`${URL}#/`); await B.p.click('button:has-text("250 ml")'); await pcFile(B.p, 'wellness-sync (1).json', drive.file); await pcFile(B.p, 'wellness-sync-old.json', 'half a fi');
  await B.p.goto(`${URL}#/settings`); await B.p.click('text=Sync now'); await B.p.waitForTimeout(600); await B.p.goto(`${URL}#/food`); await B.p.waitForSelector('text=1250 of 2000 ml');
  const [one, two] = [await pcFile(B.p, NAME), await pcFile(B.p, 'wellness-sync (1).json')]; assert.deepEqual(JSON.parse(one).records, JSON.parse(two).records); assert.equal(await pcFile(B.p, 'wellness-sync-old.json'), 'half a fi');
  drive.file = two; await A.p.click('text=Sync now'); await A.p.waitForTimeout(400); await A.p.goto(`${URL}#/food`); await A.p.waitForSelector('text=1250 of 2000 ml');

  // A brand new device: straight from the first screen, no setting up.
  const C = await open(); await withDrive(C.c); await C.p.goto(URL); await C.p.click('text=I already use it on another device'); assert.equal(await C.p.locator('text=Make a sync file').count(), 0);
  await C.p.click('text=Use one I’ve already made'); await C.p.waitForSelector('text=Coming up'); await C.p.goto(`${URL}#/food`); await C.p.waitForSelector('text=1250 of 2000 ml');
  await A.c.close(); await B.c.close(); await C.c.close();
});
await step('Google Drive: saves as you leave, recovers from a cut-off save, and says what’s wrong', async () => {
  Object.assign(drive, { file: null, fail: null, picked: null, writes: 0 });
  const { c, p } = await open(); await withDrive(c); await setup(p, false); await p.goto(`${URL}#/settings`); await p.click('text=Make a sync file'); await p.waitForSelector('text=Last synced today');
  const hide = (v) => p.evaluate((x) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => x }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  let n = drive.writes; await p.goto(`${URL}#/food`); await p.click('button:has-text("750 ml")'); await hide('hidden'); await p.waitForTimeout(400); assert.equal(drive.writes, n + 1); assert.ok(drive.file.includes('"water"'));
  await hide('hidden'); await p.waitForTimeout(200); assert.equal(drive.writes, n + 1, 'saved twice'); await hide('visible');
  // The phone's own signal does the same, whatever the page thinks.
  n = drive.writes; await p.click('button:has-text("250 ml")'); await p.evaluate(() => window.__app.pause({})); await p.waitForTimeout(400); assert.equal(drive.writes, n + 1);
  // A file someone else damaged is never overwritten.
  const good = drive.file; drive.file = good.slice(0, 80); await p.goto(`${URL}#/settings`); await p.click('text=Sync now'); await p.waitForSelector('[role=alert]:has-text("isn’t readable")'); assert.equal(drive.file, good.slice(0, 80));
  // One this phone was cut off saving is put right.
  await p.evaluate(() => localStorage.setItem('wellness.file.writing', 'true')); await p.click('text=Sync now'); await p.waitForSelector('[role=alert]', { state: 'detached' }); assert.ok(JSON.parse(drive.file).records.length > 1);
  drive.fail = 'NO_ACCESS'; await p.click('text=Sync now'); await p.waitForSelector('text=lost access to the sync file'); drive.fail = 'FAILED'; await p.click('text=Sync now'); await p.waitForSelector('text=The sync file isn’t answering'); drive.fail = null;
  await p.click('text=Stop using'); await p.waitForSelector('text=Make a sync file'); n = drive.writes; await p.goto(`${URL}#/`); await p.click('button:has-text("250 ml")'); await hide('hidden'); await p.waitForTimeout(300); assert.equal(drive.writes, n, 'still syncing after being told to stop');
  await hide('visible'); drive.picked = 'content://com.android.providers.downloads.documents/document/5'; await p.goto(`${URL}#/settings`); await p.click('text=Use one I’ve already made'); await p.waitForSelector('text=This file is on your phone, so nothing else can see it');
  await c.close();
});
await step('Backup: saves a file and reads it back on another device', async () => {
  const A = await open(); await setup(A.p, false); await A.p.goto(`${URL}#/food`); await A.p.click('button:has-text("750 ml")'); await A.p.goto(`${URL}#/settings`);
  await A.p.click('text=Save a backup'); const [d] = await Promise.all([A.p.waitForEvent('download'), A.p.click('text=Save without a password')]);
  const f = await d.path(); const B = await open(); await setup(B.p, false); await B.p.goto(`${URL}#/settings`);
  await B.p.setInputFiles('input[type=file]', { name: 'b.json', mimeType: 'application/json', buffer: (await import('node:fs')).readFileSync(f) });
  await B.p.waitForSelector('text=entries from the backup'); await B.p.goto(`${URL}#/food`); await B.p.waitForSelector('text=750 of 2000 ml');
  await B.p.goto(`${URL}#/settings`); await B.p.setInputFiles('input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"no":1}') }); await B.p.waitForSelector('text=isn’t a Wellness backup');
  await A.c.close(); await B.c.close();
});

// ── Version 1.10: the problems the audit found, and everything new in Mind.
await step('Today: Start is on the first screen, and what’s on it is up to you', async () => {
  const { c, p } = await open(); await setup(p, false);
  const box = await p.locator('button:has-text("Start workout")').boundingBox(); assert.ok(box.y + box.height < 700, `Start is ${Math.round(box.y)} px down`);
  assert.equal(await p.locator('ol > li').count(), 0); await p.click('text=Review exercises'); assert.ok(await p.locator('ol > li').count() >= 5);
  await p.click('text=Customise'); await p.getByLabel('Hide Your week').click(); await p.getByLabel('Show Mood and sleep').click(); for (let i = 0; i < 6; i++) await p.getByLabel('Move Mood and sleep up').click(); await p.keyboard.press('Escape');
  await p.reload(); await p.waitForSelector('text=Coming up'); assert.equal(await p.locator('h2:has-text("Your week")').count(), 0); assert.equal(await p.locator('main h2').first().innerText(), 'How are you feeling?');
  await c.close();
});
await step('It hurts: skipping comes first, and it never offers something harder', async () => {
  const { c, p } = await open(); await setup(p, false); await p.getByLabel('Equipment').selectOption('none'); await p.click('button:has-text("Something else")'); await p.click('text=Start with a blank workout'); await p.locator('main button:has-text("Add an exercise")').click(); await p.getByPlaceholder('Search exercises').fill('rucksack squat'); await p.locator('dialog[open] .rows > button').filter({ hasText: /^Rucksack squat/ }).click();
  await p.click('main button:has-text("Swap")'); const list = async () => (await p.locator('dialog[open] .rows button').allInnerTexts()).map((x) => x.split('\n')[0]); const busy = await list(); assert.ok(busy.some((x) => /Shrimp|Pistol/.test(x)), busy.join());
  await p.click('text=It hurts'); const hurts = await list(); assert.ok(!hurts.some((x) => /Shrimp|Pistol|Jump|lunge/i.test(x)), hurts.join()); assert.notDeepEqual(hurts, busy); await p.waitForSelector('text=see a GP or physio');
  await p.click('text=Skip it and move on'); await p.waitForSelector('text=/Skipped, and rucksack squat is out/i'); await p.goto(`${URL}#/settings`); await p.waitForSelector('text=Left out because it hurt'); await p.waitForSelector('text=Rucksack squat');
  await c.close();
});
await step('Food: changing how you log never hides what you’ve logged, and adding to a total adds to it', async () => {
  const { c, p } = await open(); await setup(p, false); await p.goto(`${URL}#/food`); await p.getByRole('textbox', { name: 'Calories' }).first().fill('2549'); await p.getByRole('textbox', { name: 'Protein' }).first().fill('161');
  await p.getByRole('radio', { name: 'Each food' }).click(); await p.waitForSelector('text=/2549 kcal, 161 g of protein/'); await p.waitForSelector('table >> text=2549');
  await p.getByLabel('Food', { exact: true }).fill('Toast'); await p.getByRole('textbox', { name: 'Calories' }).first().fill('200'); await p.click('button:has-text("Add food")'); await p.waitForSelector('table >> text=2749'); await p.waitForSelector('text=Rest of the day’s total');
  await p.getByRole('radio', { name: 'Day total' }).click(); await p.waitForSelector('table >> text=2749'); await p.waitForSelector('text=Added up from the 2 foods'); await p.getByRole('radio', { name: 'Each food' }).click(); await p.locator('[aria-label="Remove Toast"]').click(); await p.waitForSelector('table >> text=2549');
  await c.close();
});
await step('Food: a lower daily correction survives adding a snack, a restart and undoing a removal', async () => {
  const { c, p } = await open(); await setup(p, false); await p.goto(URL + '#/food');
  const values = async (kcal, protein) => {
    await p.getByRole('textbox', { name: 'Calories' }).first().fill(kcal);
    await p.getByRole('textbox', { name: 'Protein' }).first().fill(protein);
  };
  const meal = async (name, kcal, protein) => {
    await p.getByLabel('Food', { exact: true }).fill(name); await values(kcal, protein);
    await p.click('button:has-text("Add food")');
  };
  await p.getByRole('radio', { name: 'Each food' }).click(); await meal('Lunch', '1200', '60');
  await p.getByRole('radio', { name: 'Day total' }).click(); await values('1000', '45');
  await p.getByRole('radio', { name: 'Each food' }).click(); await meal('Toast', '100', '5');
  await p.reload(); await p.waitForSelector('table >> text=1100'); await p.waitForSelector('table >> text=50 g');
  await p.getByLabel('Remove Toast').click(); await p.waitForSelector('table >> text=1000');
  await p.click('[role=status] >> text=Undo'); await p.waitForSelector('table >> text=1100');
  await p.click('text=Use the foods instead'); await p.waitForSelector('table >> text=1300');
  await c.close();
});
await step('Repeating a workout uses the kit you’ve picked today', async () => {
  const { c, p } = await open(); await setup(p, false); await p.click('button:has-text("Start workout")'); await p.locator('input[aria-label="Weight for set 1"]').first().fill('40'); await p.getByRole('button', { name: 'Set 1 done' }).first().click(); await p.click('button:has-text("Finish")'); await p.click('text=Finish and save'); await p.waitForSelector('text=/this week/');
  await p.goto(`${URL}#/`); await p.getByLabel('Equipment').selectOption('body'); await p.click('button:has-text("Something else")'); await p.click('text=/^Repeat /'); await p.waitForSelector('text=Just my body, 0 min in'); await p.waitForSelector('text=1 swapped to fit your kit'); assert.ok(!/Barbell|Machine|Dumbbell|Cable|Rucksack|Chair/.test(await p.locator('ol > li').first().innerText())); await p.waitForSelector('text=0 of 3 sets done'); // the three that were planned, not the one that got done
  await c.close();
});
await step('Backup: locked with a password, and it doesn’t pretend to be a sync', async () => {
  repo.private = true; repo.file = null; const A = await open(); await github(A.c); await setup(A.p, false); await connect(A.p); await A.p.waitForSelector('text=Last synced'); await A.p.evaluate(() => localStorage.setItem('wellness.lastSync', String(Date.now() - 3 * 864e5))); await c_offline(A);
  await A.p.goto(`${URL}#/journal?new=free`); await A.p.locator('textarea').first().fill('The private thing'); await A.p.click('button:has-text("Save")'); await A.p.goto(`${URL}#/settings`); await A.p.reload(); await A.p.waitForSelector('text=You haven’t saved one yet'); const was = await A.p.locator('text=/^Last synced/').innerText();
  await A.p.click('button:has-text("Save a backup")'); await A.p.getByLabel('Password', { exact: true }).fill('correct horse'); await A.p.getByLabel('Same again').fill('correct horse'); const [d] = await Promise.all([A.p.waitForEvent('download'), A.p.click('text=Save it locked')]);
  await A.p.waitForSelector('text=Last saved today'); assert.equal(await A.p.locator('text=/^Last synced/').innerText(), was); assert.ok(!was.includes('today'), was); const text = readFileSync(await d.path(), 'utf8'); assert.ok(!/private thing|journal/.test(text)); assert.match(d.suggestedFilename(), /-locked\.json$/);
  const B = await open(); await setup(B.p, false); await B.p.goto(`${URL}#/settings`); const give = () => B.p.setInputFiles('input[type=file]', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(text) }); await give(); await B.p.getByLabel('Its password').fill('wrong horse'); await B.p.click('text=Open it'); await B.p.waitForSelector('text=That password didn’t open it');
  await give(); await B.p.getByLabel('Its password').fill('correct horse'); await B.p.click('text=Open it'); await B.p.waitForSelector('text=entries from the backup'); await B.p.goto(`${URL}#/journal`); await B.p.waitForSelector('text=The private thing');
  // Deleting it takes it out of the file too, not just off the screen; undoing brings it back.
  await B.p.getByLabel(/^Delete what you wrote/).click(); await B.p.click('text=Undo'); await B.p.waitForSelector('text=The private thing'); await B.p.getByLabel(/^Delete what you wrote/).click(); await B.p.goto(`${URL}#/settings`); await B.p.click('button:has-text("Save a backup")'); const [e] = await Promise.all([B.p.waitForEvent('download'), B.p.click('text=Save without a password')]); assert.ok(!readFileSync(await e.path(), 'utf8').includes('private thing'), 'a deleted entry is still readable in the backup');
  await A.c.close(); await B.c.close();
});
await step('Starting out: here to study, so it sets up studying and leaves training alone', async () => {
  const { c, p } = await open(); await p.goto(URL); await p.click('text=Set it up'); await p.getByRole('radio', { name: /Studying and focus/ }).click(); await p.click('role=button[name="Next"]'); for (const n of ['Biology', 'Maths']) { await p.getByLabel('Name of the subject').fill(n); await p.click('button:has-text("Add")'); } await p.getByRole('radio', { name: '50 min' }).click(); await p.click('role=button[name="Next"]'); await p.waitForSelector('text=Step 3 of 3'); await p.waitForSelector('text=When do you usually study?'); await p.click('button:has-text("Not now")');
  await p.waitForSelector('text=Coming up'); assert.equal(await p.locator('main h2').first().innerText(), 'Studying'); await p.goto(`${URL}#/reminders`); assert.equal(await p.getByRole('switch', { name: 'Training time' }).getAttribute('aria-checked'), 'false'); assert.equal(await p.getByRole('switch', { name: 'Study time' }).getAttribute('aria-checked'), 'true');
  await c.close();
});
await step('Studying: a subject, an exam, a timetable, recall that comes back, and what you left unfinished', async () => {
  const { c, p } = await open(); await p.clock.install({ time: new Date('2026-12-23T15:00:00Z') }); await setup(p, false); await p.goto(`${URL}#/study/plan`); await p.getByLabel('Name of the subject').fill('Biology'); await p.click('main form button:has-text("Add")'); await p.waitForSelector('button:has-text("Biology")');
  await p.locator('section:has(h2:has-text("Exams")) button:has-text("Add")').click(); await p.getByLabel('What is it?').fill('Paper 1'); await p.getByLabel('When?').fill('2027-01-20'); await p.getByLabel(/Topics to cover/).fill('Cell structure\nOsmosis'); await p.click('text=Add it'); await p.waitForSelector('text=Added, with 2 topics'); await p.waitForSelector('text=4 weeks'); for (const t of ['Learn it', 'Test yourself', 'Go over it']) await p.waitForSelector(`text=${t}`);
  await p.getByRole('switch', { name: 'Your timetable' }).click(); await p.waitForSelector('text=16:30'); assert.ok(await p.locator('text=Cell structure').count()); await p.click('main button:has-text("Biology") >> nth=0'); await p.getByLabel('Minutes a week').fill('100'); await p.keyboard.press('Escape'); await p.waitForSelector('text=0 min of 1 h 40 min this week');
  await p.goto(`${URL}#/study?slot=next`); assert.equal(await p.getByLabel('What’s the one thing?').inputValue(), 'Cell structure'); await p.click('button:has-text("15 min")'); await p.click('button:has-text("Start studying")'); await p.clock.runFor(15 * 60_000 + 1500); await p.waitForSelector('text=15 min done');
  await p.waitForSelector('text=Did lo-fi help you concentrate?'); await p.getByRole('radio', { name: 'It helped' }).click(); await p.click('text=Write down what you remember'); await p.locator('dialog[open] textarea').fill('Membrane, nucleus, mitochondria'); await p.click('dialog[open] >> text=Got most'); await p.waitForSelector('text=Cell structure comes back tomorrow'); await p.getByRole('radio', { name: 'Not yet' }).click(); await p.click('text=Finish for now');
  await p.waitForSelector('text=15 min of 1 h 40 min'); assert.equal(await p.locator('text=Pick up where you left off').count(), 0, 'today’s isn’t left over yet');
  await p.clock.setSystemTime(new Date('2026-12-24T15:00:00Z')); await p.goto(`${URL}#/study`); await p.reload(); await p.waitForSelector('text=Pick up where you left off'); await p.click('li >> text=Cell structure'); assert.equal(await p.getByLabel('What’s the one thing?').inputValue(), 'Cell structure'); await p.goto(`${URL}#/study/topics`); await p.waitForSelector('text=1 to go over'); await p.click('li >> text=Cell structure'); await p.click('text=See what you wrote last time'); await p.waitForSelector('text=Membrane, nucleus'); await p.click('dialog[open] >> text=Easy'); await p.waitForSelector('text=Nothing due today');
  await p.goto(`${URL}#/progress/studying`); await p.waitForSelector('text=1 day with some studying'); await p.waitForSelector('text=By subject'); await c.close();
});
await step('Breaks: something calmer comes on, and there’s a choice of what to do', async () => {
  const { c, p } = await open(); await p.clock.install({ time: new Date('2026-12-23T09:00:00Z') }); await setup(p, false); await p.goto(`${URL}#/study`); await p.getByRole('radio', { name: 'Pomodoro' }).click(); await p.getByRole('switch', { name: 'Something calmer in the breaks' }).click(); await p.click('button:has-text("Start studying")'); await p.clock.runFor(25 * 60_000 + 500); await p.waitForSelector('text=Break after round 1'); for (const t of ['Breathe', 'Stretch', 'Walk about', 'Do nothing']) await p.waitForSelector(`button:has-text("${t}")`);
  await p.goto(`${URL}#/food`); await p.waitForSelector('a:has-text("Break")'); await p.goto(`${URL}#/sounds`); await p.waitForSelector('h2:has-text("Stream and birds")'); await p.clock.runFor(5 * 60_000); await p.waitForSelector('h2:has-text("Lo-fi")'); await c.close();
});
const beeps = () => { window.__beeps = 0; window.__buzz = []; const s = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (...a) { window.__beeps++; return s.apply(this, a); }; Object.defineProperty(navigator, 'vibrate', { value: (x) => { window.__buzz.push(x); return true; } }); Object.defineProperty(window, 'speechSynthesis', { value: { cancel() {}, speak: (u) => (window.__said ??= []).push(u.text) } }); };
await step('Meditation: sleep ends in silence, vibration means no sound, and a black screen when your eyes are closed', async () => {
  const { c, p } = await open({}, beeps); await p.clock.install({ time: new Date('2026-12-23T22:00:00Z') }); await setup(p, false); const count = () => p.evaluate(() => [window.__beeps, window.__buzz.length]);
  await p.goto(`${URL}#/breathe/sleep`); await p.getByRole('button', { name: '5 min', exact: true }).click(); await p.click('button:has-text("Start")'); await p.clock.runFor(1000); const a = await count(); await p.clock.runFor(5 * 60_000 + 500); await p.waitForSelector('text=Tap to see the screen'); await p.clock.runFor(3000); assert.deepEqual(await count(), a, 'something rang, buzzed or chimed at the end of a sleep session'); await p.click('text=Tap to see the screen'); await p.waitForSelector('text=5:00 done');
  await p.goto(`${URL}#/breathe/box`); await p.getByRole('radio', { name: 'Buzz' }).click(); await p.getByRole('switch', { name: 'Eyes closed' }).click(); await p.getByRole('button', { name: '1 min', exact: true }).click(); const b = await count(); await p.click('button:has-text("Start")'); await p.waitForSelector('text=Tap to see the screen'); await p.clock.runFor(9000); const m = await count(); assert.equal(m[0], b[0], 'made a sound'); assert.ok(m[1] > b[1], 'didn’t buzz'); assert.equal(await p.evaluate(() => (window.__said ?? []).length), 0, 'spoke'); await p.click('text=Tap to see the screen'); await p.click('text=End here');
  await p.goto(`${URL}#/breathe/timer`); await p.getByRole('radio', { name: 'Bells' }).click(); await p.getByRole('radio', { name: '1 min', exact: true }).click(); await p.getByRole('button', { name: '3 min', exact: true }).click(); const t = (await count())[0]; await p.click('button:has-text("Start")'); await p.clock.runFor(3 * 60_000 + 500); await p.waitForSelector('text=3:00 done'); assert.equal((await count())[0] - t >= 12, true, 'start, two on the way, and the end'); await c.close();
});
await step('Meditation: a pattern of your own, and a programme that counts days', async () => {
  const { c, p } = await open(); await p.clock.install({ time: new Date('2026-12-23T09:00:00Z') }); await setup(p, false); await p.goto(`${URL}#/breathe`); await p.click('text=Make a pattern'); await p.getByLabel('Name').fill('Bus breathing'); await p.getByLabel('More: Breathe out').click(); await p.waitForSelector('text=/breaths a minute/'); await p.click('text=Save and try it'); await p.waitForSelector('h1:has-text("Bus breathing")'); await p.waitForSelector('text=In 4, out 6.5');
  await p.goto(`${URL}#/mind/programme`); await p.click('button:has-text("Start this one") >> nth=0'); await p.click('button.btn-go:has-text("Start")'); await p.waitForSelector('h1:has-text("Follow the breath")'); await p.click('button:has-text("Start")'); await p.clock.runFor(3 * 60_000 + 500); await p.waitForSelector('text=3:00 done'); await p.click('button:has-text("Done")'); await p.waitForSelector('text=/1 of 7 done. Today’s is done/'); await p.clock.setSystemTime(new Date('2026-12-24T09:00:00Z')); await p.goto(`${URL}#/mind`); await p.reload(); await p.waitForSelector('text=Day 2 of 7'); await c.close();
});
await step('Mind: a check-in changes the suggestion, a night’s sleep adds up, and it all reaches the report', async () => {
  const { c, p } = await open(); await p.clock.install({ time: new Date('2026-12-23T14:00:00Z') }); await setup(p, false); await p.goto(`${URL}#/mind`); await p.waitForSelector('text=Find your focus'); await p.getByRole('radio', { name: 'Rough' }).click(); await p.waitForSelector('text=Come back to the room'); await p.waitForSelector('text=116 123'); await p.getByRole('radio', { name: 'Great' }).click(); await p.waitForSelector('text=Make the most of it'); assert.equal(await p.locator('text=116 123').count(), 0); await p.waitForSelector('text=1/7');
  await p.click('nav[aria-label=Mind] >> text=Sleep'); await p.getByLabel('Asleep at about').fill('23:30'); await p.getByLabel('Woke up at').fill('07:15'); await p.getByRole('radio', { name: 'Good' }).click(); await p.click('button:has-text("Save")'); await p.waitForSelector('text=7 h 45 min'); await p.getByRole('switch', { name: 'Use a sleep schedule' }).click(); await p.getByLabel('Bedtime', { exact: true }).fill('00:15');
  await p.goto(`${URL}#/journal?new=intention`); await p.locator('textarea').first().fill('Finish the essay'); await p.click('button:has-text("Save")'); await p.goto(`${URL}#/mind`); await p.getByRole('switch', { name: 'Done it' }).click(); await p.goto(`${URL}#/mind/report`); await p.waitForSelector('text=/averaged 5 out of 5/'); await p.goto(`${URL}#/review`); await p.waitForSelector('text=7 h 45 min a night, over 1');
  await c.close();
});
await step('Sounds: name a mix, set music and sounds apart, and fill the screen with a place', async () => {
  const { c, p } = await open({}, ears); await setup(p, false); await p.goto(`${URL}#/sounds`); await p.click('button:has-text("Pink noise")'); await p.waitForTimeout(2500); const full = await loud(p); assert.ok(full > 0.002); await p.click('text=Separate levels'); await p.getByLabel('Music level').fill('0.05'); await p.waitForTimeout(400); assert.ok((await loud(p)) > full * 0.6, 'the music level changed a sound'); await p.getByLabel('Sounds level').fill('0.05'); await p.waitForTimeout(600); assert.ok((await loud(p)) < full * 0.2, 'the sounds level does nothing'); await p.getByLabel('Sounds level').fill('1');
  await p.getByRole('switch', { name: 'Rain', exact: true }).click(); await p.click('text=Save this mix'); await p.getByLabel('Name this mix').fill('Sunday'); await p.keyboard.press('Enter'); await p.waitForSelector('h2:has-text("Sunday")'); await p.reload(); await p.goto(`${URL}#/study`); await p.click('button:has-text("Sunday")');
  await p.goto(`${URL}#/scene/storm`); await p.click('button:has-text("Play")'); let l = 0; for (let i = 0; i < 40 && l < 0.002; i++) { await p.waitForTimeout(250); l = await loud(p); } assert.ok(l > 0.002, 'the storm is silent'); await p.waitForTimeout(5600); assert.ok(Number(await p.locator('h1').locator('xpath=ancestor::div[contains(@class,"absolute")]').evaluate((e) => getComputedStyle(e).opacity)) < 0.1, 'the controls never leave'); await p.mouse.move(100, 100); await p.getByRole('button', { name: 'Stop' }).click(); await p.getByLabel('Close').click(); await p.waitForSelector('text=Sound while you study'); await c.close();
});
await step('Night: dims, plays, fades, and wakes you up slowly', async () => {
  const { c, p } = await open({}, ears); await p.clock.install({ time: new Date('2026-12-23T23:00:00Z') }); await setup(p, false); await p.goto(`${URL}#/sleep/night`); assert.equal(await p.evaluate(() => document.documentElement.dataset.night), '1'); await p.click('button:has-text("Play")'); await p.waitForSelector('button:has-text("Stop")'); await p.clock.runFor(10_000); await p.getByLabel('Wake-up sounds by', { exact: true }).fill('07:00'); await p.getByRole('switch', { name: 'Wake-up sounds' }).click();
  await p.clock.runFor(46 * 60_000); await p.waitForSelector('button:has-text("Play")'); await p.reload(); await p.waitForSelector('[role=switch][aria-label="Wake-up sounds"][aria-checked=true]'); await p.clock.setSystemTime(new Date('2026-12-24T06:49:00Z')); await p.clock.runFor(30_000); await p.goto(`${URL}#/food`); assert.equal(await p.evaluate(() => document.documentElement.dataset.night), undefined); assert.equal(await p.locator('text=Birdsong playing').count(), 0); await p.clock.runFor(70_000); await p.waitForSelector('text=Birdsong playing'); await p.click('button:has-text("Stop")'); await p.goto(`${URL}#/sleep/night`); await p.waitForSelector('[role=switch][aria-label="Wake-up sounds"][aria-checked=false]'); await c.close();
});
await step('Routines: one press runs the lot, logs it all, and one of your own can remind you', async () => {
  const { c, p } = await open(); await p.clock.install({ time: new Date('2026-12-23T15:00:00Z') }); await setup(p, false); await p.goto(`${URL}#/study`); await p.click('button:has-text("Start studying")'); await p.click('button:has-text("I’m done")'); await p.goto(`${URL}#/routine/revise`); await p.waitForSelector('text=60 minutes'); await p.click('button:has-text("Start")'); /* a block that’s over doesn’t get in the way */ await p.waitForSelector('text=Revision, 1 of 5'); await p.clock.runFor(2 * 60_000 + 11_500); await p.waitForSelector('text=Revision, 2 of 5'); await p.waitForSelector('h1:has-text("Deep focus")');
  await p.clock.runFor(25 * 60_000 + 1000); await p.waitForSelector('h1:has-text("Movement break")'); await p.clock.runFor(5 * 60_000 + 1000); await p.waitForSelector('text=Close your notes'); await p.click('button:has-text("I’m done")'); await p.waitForSelector('h1:has-text("Finish and reflect")'); await p.locator('textarea').fill('Enzymes stuck. Start with osmosis.'); await p.click('text=Save and carry on'); await p.waitForSelector('text=That’s the lot');
  await p.goto(`${URL}#/journal`); await p.waitForSelector('text=Enzymes stuck'); await p.goto(`${URL}#/study`); await p.waitForSelector('text=over 1 block'); await p.goto(`${URL}#/routine/revise`); await p.click('text=Make your own copy'); await p.waitForSelector('h1:has-text("Your routine")'); await p.getByLabel('Name', { exact: true }).fill('Mine'); await p.getByLabel('Take out Movement break').click(); await p.getByRole('switch', { name: 'Remind me to do it' }).click(); await p.getByLabel('Remind me at').fill('17:30'); await p.click('button:has-text("Done")'); await p.waitForSelector('text=55 minutes'); await p.waitForSelector('text=Reminds you at 17:30'); await p.goto(`${URL}#/reminders`); await p.waitForSelector('text=Mine'); await c.close();
});
await step('Android: reminders say nothing private, can wait or be skipped, and leave every round of studying alone', async () => {
  const { c, p } = await open({}, fakePhone, true); await p.clock.install({ time: new Date('2026-12-23T12:00:00Z') }); await setup(p); await p.goto(`${URL}#/reminders`); await p.getByRole('radio', { name: 'Balanced' }).click(); await p.goto(`${URL}#/study/plan`); await p.getByLabel('Name of the subject').fill('Therapy notes'); await p.click('main form button:has-text("Add")'); await p.getByRole('switch', { name: 'Your timetable' }).click(); await p.clock.runFor(2000); await p.waitForTimeout(300);
  const all = () => p.evaluate(() => [...window.__ln.scheduled.values()].map((n) => ({ title: n.title, body: n.body, at: n.at, type: n.extra.type, channel: n.channelId }))), one = (l, t) => l.find((n) => n.type === t); let l = await all(); assert.ok(one(l, 'studyprep'), 'no timetable reminder'); assert.equal(one(l, 'studyprep').channel, 'mind'); assert.ok(!JSON.stringify(l).includes('Therapy'), 'the lock screen would say what you’re studying');
  assert.ok(l.filter((n) => new Date(n.at).getUTCDate() === 24).length <= 13); const types = await p.evaluate(() => window.__ln.types); assert.ok(types.every((t) => t.actions.length <= 3)); assert.deepEqual(types.find((t) => t.id === 'breathe').actions.map((a) => a.title), ['10 minutes later', 'Tonight', 'Skip today']);
  await p.goto(`${URL}#/reminders`); await p.getByRole('switch', { name: 'Show details in notifications' }).click(); await p.clock.runFor(2000); await p.waitForTimeout(300); assert.ok(JSON.stringify(await all()).includes('Therapy'));
  const press = (actionId, type) => p.evaluate(([a, t]) => window.__ln.listeners.localNotificationActionPerformed({ actionId: a, notification: { title: 'Zed', body: 'b', extra: { type: t, route: '/study' } } }), [actionId, type]); await press('later', 'study'); await p.clock.runFor(500); await p.waitForTimeout(300); const z = (await all()).find((n) => n.title === 'Zed'), now = await p.evaluate(() => Date.now()); assert.ok(Math.abs(z.at - now - 600_000) < 5000); await press('tonight', 'study'); await p.clock.runFor(500); await p.waitForTimeout(300); assert.equal(new Date((await all()).find((n) => n.title === 'Zed').at).getUTCHours(), 20);
  const today = (l) => l.filter((n) => new Date(n.at).getUTCDate() === 23); const t = today(await all()).find((n) => n.type === 'evening' || n.type === 'food'); assert.ok(t); await press('skip', t.type); await p.clock.runFor(500); await p.waitForTimeout(300); assert.ok(!today(await all()).some((n) => n.type === t.type)); assert.ok((await all()).some((n) => n.type === t.type), 'tomorrow’s went too');
  await p.goto(`${URL}#/study`); await p.getByRole('radio', { name: 'Pomodoro' }).click(); await p.click('button:has-text("Start studying")'); await p.clock.runFor(1500); await p.waitForTimeout(300); const t0 = await p.evaluate(() => JSON.parse(localStorage.getItem('wellness.study')).since), mine = (await all()).filter((n) => !['studyend', 'custom'].includes(n.type) && n.title !== 'Zed'); for (const [a, b] of [[0, 25], [30, 55], [60, 85], [90, 115]]) assert.ok(!mine.some((n) => n.at >= t0 + a * 60_000 && n.at < t0 + b * 60_000), `something rings between ${a} and ${b} minutes`); await c.close();
});
await step('Deep focus: a subject can have a list of its own, and what pulls you away stays on the phone', async () => {
  const { c, p } = await open({}, fakePhone, true); await setup(p, false); await p.goto(`${URL}#/study`); await p.click('text=Add a subject'); await p.getByLabel('Name of the subject').fill('Art'); await p.keyboard.press('Enter'); await p.evaluate(() => { window.__guard.usage = window.__guard.overlay = true; document.dispatchEvent(new Event('visibilitychange')); }); await p.getByRole('radio', { name: 'Deep focus' }).click(); await p.getByRole('switch', { name: 'A separate list for Art' }).click(); await p.click('button:has-text("Choose apps to approve")'); await p.getByRole('switch', { name: 'Social' }).click(); await p.click('[aria-label="Close"]'); await p.getByRole('switch', { name: 'Count what pulls me away' }).click();
  await p.click('button:has-text("Start deep focus")'); await p.waitForTimeout(300); assert.deepEqual(await p.evaluate(() => window.__guard.started.allowed), ['com.social']); await p.evaluate(() => window.__guard.strayed({ id: 'com.anki', label: 'Anki' })); await p.click('text=Back to it'); await p.click('button:has-text("I’m done")'); await p.click('text=Finish for now'); await p.click('button.chip:has-text("Art")'); await p.waitForSelector('text=1 time'); await p.click('button.chip:has-text("Art")'); await p.click('button:has-text("Start deep focus")'); await p.waitForTimeout(300); assert.deepEqual(await p.evaluate(() => window.__guard.started.allowed), [], 'the usual list picked up Art’s'); await c.close();
});
await step('Back to your workout: a bar on every screen, straight in when the app reopens, and a quiet notification on Android', async () => {
  const { c, p } = await open({}, fakePhone, true); await p.clock.install({ time: new Date('2026-12-23T17:00:00Z') }); await setup(p); await p.click('button:has-text("Start workout")'); await p.waitForSelector('text=sets done'); assert.equal(await p.locator('text=Back to workout').count(), 0, 'the bar is on the workout itself');
  for (const r of ['', 'food', 'train/exercises', 'mind', 'progress', 'settings']) { await p.goto(`${URL}#/${r}`); await p.waitForSelector('a:has-text("Back to workout")'); }
  await p.click('a:has-text("Back to workout")'); await p.waitForSelector('text=sets done');
  // Resting: the timer takes you back instead, so there's only ever one bar.
  await p.getByRole('textbox', { name: 'Weight for set 1' }).fill('60'); await p.getByRole('button', { name: 'Set 1 done' }).click(); await p.goto(`${URL}#/food`); await p.waitForSelector('text=Food and water'); await p.waitForSelector('text=Back to workout'); assert.equal(await p.locator('text=Back to workout').count(), 1); await p.getByRole('timer').locator('a').click(); await p.waitForSelector('text=/1 of \\d+ sets done/');
  const look = (v) => p.evaluate((v) => { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v), note = () => p.evaluate(() => window.__ln.scheduled.get(4));
  await look('hidden'); await p.waitForTimeout(200); const n = await note(); assert.match(n.body, /^1 of \d+ sets done/); assert.equal(n.channelId, 'workout'); assert.equal(n.schedule, undefined); await look('visible'); await p.waitForTimeout(200); assert.equal(await note(), undefined);
  await p.goto(`${URL}#/food`); await p.evaluate(() => window.__ln.listeners.localNotificationActionPerformed({ actionId: 'tap', notification: { title: 't', body: 'b', extra: { type: 'workout', route: '/session' } } })); await p.waitForSelector('text=sets done');
  // The phone closed it. An hour later it opens on the workout; the next day it opens on Today, with the workout still offered.
  const again = async () => { await p.goto('about:blank'); await p.goto(URL); }; await again(); await p.waitForSelector('text=sets done'); await p.clock.setSystemTime(new Date('2026-12-24T09:00:00Z')); await again(); await p.waitForSelector('text=Your workout’s still open');
  await p.click('a:has-text("Back to workout")'); await p.getByRole('button', { name: 'Finish' }).click(); await p.click('text=Finish and save'); await p.goto(`${URL}#/food`); await p.waitForSelector('text=Food and water'); assert.equal(await p.locator('text=Back to workout').count(), 0); await look('hidden'); await p.waitForTimeout(200); assert.equal(await note(), undefined, 'a notification with nothing running'); await c.close();
});
await step('Swapping: every same-muscle exercise, one of your own, and gone for good if you don’t like it', async () => {
  const { c, p } = await open(); await p.clock.install({ time: new Date('2026-12-23T17:00:00Z') }); await setup(p, false); await p.click('button:has-text("Start workout")'); const first = () => p.locator('ol > li .h-sec').first().innerText(), was = await first(), d = p.locator('dialog[open]');
  await p.click('main button:has-text("Swap")'); await d.getByText(/that work your/).waitFor(); assert.equal(await d.locator('.rows button').count(), 6); await d.getByText('Show more').click(); assert.equal(await d.locator('.rows button').count(), 18);
  await d.getByText('Choose my own').click(); assert.equal(await d.getByLabel('Muscle').inputValue(), 'quads'); await d.getByLabel('Search exercises').fill('Zercher cave squat'); await d.getByText(/as your own/).click(); await p.locator('dialog[open]').last().getByRole('button', { name: 'Add exercise' }).click(); await p.waitForFunction(() => document.querySelector('ol > li .h-sec').textContent === 'Zercher cave squat');
  await p.click('main button:has-text("Swap")'); await d.getByText('Don’t like it').click(); const to = (await d.locator('.rows button').first().innerText()).split('\n')[0]; await d.locator('.rows button').first().click(); assert.equal(await first(), to);
  await p.goto(`${URL}#/settings`); await p.waitForSelector('h2:has-text("Never suggested")'); await p.waitForSelector('text=Zercher cave squat'); await p.goto(`${URL}#/session`); await p.getByRole('button', { name: 'Finish' }).click(); await p.click('button:has-text("Delete this workout")'); await p.click('text=Review exercises'); assert.equal(await p.locator('ol li .font-semibold').first().innerText(), to, 'the plan went back to the old one'); assert.notEqual(to, was); await c.close();
});
await step('Different exercises: before you start, part-way through, and back again', async () => {
  const { c, p } = await open(); await p.clock.install({ time: new Date('2026-12-23T17:00:00Z') }); await setup(p, false); const names = () => p.locator('ol li').evaluateAll((l) => l.map((x) => (x.querySelector('.h-sec') ?? x.querySelector('.font-semibold')).textContent)); await p.click('text=Review exercises'); const plan = await names();
  await p.click('text=Give me different exercises'); const a = await names(); assert.ok(a.every((x, i) => x !== plan[i])); await p.click('text=Try another version'); const b = await names(); assert.ok(b.every((x, i) => x !== a[i])); await p.click('[role=status] >> text=Undo'); assert.deepEqual(await names(), a); await p.reload(); await p.click('text=Review exercises'); assert.deepEqual(await names(), a, 'forgot it');
  await p.getByLabel(`Swap ${a[1]}`).click(); const to = (await p.locator('dialog[open] .rows button').first().innerText()).split('\n')[0]; await p.locator('dialog[open] .rows button').first().click(); const mine = a.map((x, i) => (i === 1 ? to : x)); assert.deepEqual(await names(), mine);
  await p.getByLabel(`Swap ${a[0]}`).click(); await p.locator('dialog[open]').getByText('From now on').click(); const top = (await p.locator('dialog[open] .rows button').first().innerText()).split('\n')[0]; await p.locator('dialog[open] .rows button').first().click(); assert.deepEqual(await names(), mine.map((x, i) => (i ? x : top)), 'keeping one lost the rest');
  await p.click('text=Go back to the plan’s'); assert.deepEqual(await names(), plan.map((x, i) => (i ? x : top))); await p.click('[role=status] >> text=Undo'); await p.click('button:has-text("Start workout")'); await p.waitForSelector('text=sets done'); assert.deepEqual(await names(), mine.map((x, i) => (i ? x : top)));
  await p.getByRole('textbox', { name: /for set 1$/ }).first().fill('40'); await p.getByRole('button', { name: 'Set 1 done' }).click(); await p.click('text=Change the ones I haven’t started'); const now = await names(); assert.equal(now[0], top, 'changed one you’d started'); assert.ok(now.slice(1).every((x, i) => x !== mine[i + 1])); await p.click('[role=status] >> text=Undo'); assert.deepEqual((await names()).slice(1), mine.slice(1)); await p.waitForSelector('text=/^.*1 of \\d+ sets done/'); await c.close();
});
await step('Calories: by meal, then trends over weeks and years that you can point at', async () => {
  const { c, p } = await open(); await p.clock.install({ time: new Date('2026-12-23T19:00:00Z') }); await setup(p, false); await p.goto(`${URL}#/progress/calories`); await p.click('text=Log some food'); await p.getByRole('radio', { name: 'Each food' }).click(); assert.equal(await p.getByRole('radio', { name: 'Dinner' }).getAttribute('aria-checked'), 'true');
  await p.getByLabel('Food', { exact: true }).fill('Curry'); await p.getByRole('textbox', { name: 'Calories' }).first().fill('800'); await p.click('button:has-text("Add food")'); await p.waitForSelector('h3:has-text("Dinner")'); await p.click('text=Stats and trends'); await p.waitForSelector('text=There isn’t a full day logged'); await p.waitForSelector('text=Today, so far');
  await p.goto(`${URL}#/settings`); await p.click('text=Look round with sample data'); await p.goto(`${URL}#/progress/calories`); await p.waitForSelector('text=/You averaged [\\d,]+ kcal a day/'); const read = () => p.locator('figure').first().locator('[aria-live]').innerText(), one = await read(); const box = await p.locator('figure [role=img]').first().boundingBox(); await p.mouse.move(box.x + box.width * 0.3, box.y + 40); assert.notEqual(await read(), one);
  for (const x of ['3 months', '6 months', 'Year']) { await p.getByRole('radio', { name: x }).click(); await p.waitForSelector('text=/You averaged/'); const t = await p.locator('main').innerText(); assert.ok(!/NaN|undefined|Infinity/.test(t), x); } await p.reload(); assert.equal(await p.getByRole('radio', { name: 'Year' }).getAttribute('aria-checked'), 'true');
  const [f] = await Promise.all([p.waitForEvent('download'), p.click('text=Save as a spreadsheet file')]); const rows = readFileSync(await f.path(), 'utf8').split('\r\n'); assert.ok(rows.length > 250); assert.ok(rows.every((r) => r.split(',').length === 6)); await c.close();
});
assert.deepEqual(errors, []);
await browser.close(); stop(); console.log('All good'); process.exit(0);
