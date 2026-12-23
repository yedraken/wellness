// Opens the built app in a real browser: a whole workout, reminders on "Android" and in a browser, and sync.
// Run with `npm run build && npm run e2e`. Android's plugins and GitHub's server are stand-ins here.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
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
  for (let i = 0; i < 3; i++) await p.click('button:has-text("Next")');
  await p.click(remind ? 'button:has-text("Turn on reminders")' : 'button:has-text("Not now"), button:has-text("Finish")');
  await p.waitForSelector('text=Coming up');
};
const step = async (name, f) => { await f(); console.log('ok  ', name); };

// ── Android: the real app code, with recording stand-ins for the phone's plugins.
const fakePhone = (exact) => {
  const log = (window.__ln = { scheduled: new Map(), calls: [], channels: [], types: [], listeners: {}, exactAsked: 0 });
  const LocalNotifications = {
    checkPermissions: async () => ({ display: sessionStorage.ok ? 'granted' : 'prompt' }), requestPermissions: async () => { sessionStorage.ok = 1; return { display: 'granted' }; },
    checkExactNotificationSetting: async () => ({ exact_alarm: exact ? 'granted' : 'denied' }), changeExactNotificationSetting: async () => ({ exact_alarm: 'granted' }),
    schedule: async ({ notifications }) => { for (const n of notifications) { if (n.isExactNotification !== false && !exact) log.exactAsked++; log.scheduled.set(n.id, { ...n, at: new Date(n.schedule.at).getTime() }); } log.calls.push('schedule'); return { notifications }; },
    cancel: async ({ notifications }) => { notifications.forEach((n) => log.scheduled.delete(n.id)); }, getPending: async () => ({ notifications: [...log.scheduled.values()] }),
    createChannel: async (c) => { log.channels.push(c.id); }, registerActionTypes: async ({ types }) => { log.types = types; }, addListener: async (n, f) => { log.listeners[n] = f; return { remove: async () => {} }; },
  };
  // The same doorway the real app uses: calls go through as text, listeners through callbacks.
  const svc = (window.__svc = { calls: [], on: false, press: null });
  const ForegroundService = { startForegroundService: async (o) => { svc.on = true; svc.calls.push(o); }, updateForegroundService: async (o) => { svc.calls.push(o); }, stopForegroundService: async () => { svc.on = false; }, addListener: async (n, f) => { svc.press = f; return 'y'; } };
  const guard = (window.__guard = { usage: false, overlay: false, opened: [], started: null, passes: [], strayed: null });
  const FocusGuard = { status: async () => ({ usage: guard.usage, overlay: guard.overlay, dnd: true }), open: async (o) => { guard.opened.push(o.which); }, apps: async () => ({ apps: [{ id: 'com.social', label: 'Social' }, { id: 'com.anki', label: 'Anki' }] }), start: async (o) => { guard.started = o; }, stop: async () => { guard.started = null; }, allow: async (o) => { guard.passes.push(o); }, addListener: async (n, f) => { if (n === 'strayed') guard.strayed = f; return 'z'; } };
  const impl = { LocalNotifications, ForegroundService, FocusGuard, App: { addListener: async () => 'x', minimizeApp: async () => {} } };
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
  for (const t of ['workout', 'water', 'food', 'breathe', 'weigh']) assert.ok(l.some((n) => n.type === t), `no ${t}`);

  // Rest timer: scheduled when a set is ticked, gone when skipped.
  await p.click('button:has-text("Start Full body")');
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
  assert.equal(names.length, 23);
  await p.getByRole('switch', { name: 'Ambient', exact: true }).click(); // start from silence
  for (const n of names) {
    await p.getByRole('switch', { name: n, exact: true }).click(); await p.click('button:has-text("Play")');
    let l = 0; for (let i = 0; i < 60 && l < 0.0015; i++) { await p.waitForTimeout(200); l = Math.max(l, await loud(p)); }
    assert.ok(l > 0.0015, `${n} is silent`);
    await p.getByRole('switch', { name: n, exact: true }).click(); await p.waitForSelector('text=Ready to play');
  }
  await p.waitForTimeout(1700); assert.ok((await loud(p)) < 0.0005, 'still making sound after stopping');
  for (const v of ['Techno', 'Upbeat', 'Mellow guitar']) { await p.getByRole('button', { name: v, exact: true }).click(); await p.waitForSelector(`h2:has-text("${v}")`); assert.equal(await p.locator('main [role=switch][aria-checked=true]').count(), 1, 'two pieces of music at once'); }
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
  await p.click('button:has-text("Ambient")'); await p.waitForSelector('text=Playing'); await p.waitForTimeout(3500);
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
  const { c, p } = await open(); await p.clock.install({ time: new Date('2026-12-23T09:00:00Z') }); await setup(p, false); await p.goto(`${URL}#/study`);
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
  const s = await p.evaluate(() => ({ on: window.__svc.on, o: window.__svc.calls.at(-1) })); assert.ok(s.on); assert.equal(s.o.serviceType, 2); assert.equal(s.o.title, 'Studying with ambient');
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
  await p.getByRole('radio', { name: 'Deep focus' }).click(); await p.waitForSelector('text=Add the browser extension first'); await p.click('button:has-text("Start studying")'); await p.waitForSelector('text=One thing at a time'); assert.ok(!(await p.locator('text=Only your approved websites').count()));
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
  await p.getByRole('radio', { name: 'Lazy' }).click(); await p.click('button:has-text("Start Full body")');
  await p.waitForSelector('text=0 of 10 sets done'); assert.equal(await p.locator('ol > li').count(), 5);
  await p.getByRole('button', { name: 'Set 1 done' }).click(); await p.waitForTimeout(200); await p.reload();
  await p.waitForSelector('text=1 of 10 sets done');
  await p.click('button:has-text("Finish")'); await p.click('text=Finish and save'); await p.waitForSelector('text=1 of 3 this week');
  await p.goto(`${URL}#/train/history`); await p.waitForSelector('text=lazy');
  await c.close();
});
await step('Your gym: everything to start with, and taking kit off changes what you’re given', async () => {
  const { c, p } = await open();
  await p.goto(URL); await p.click('text=Set it up'); await p.waitForSelector('text=What’s in your gym?');
  const count = () => p.locator('p', { hasText: 'gym exercises fit your kit' }).innerText();
  const all = await count(); assert.match(all, /^(\d+) of \1 /);
  await p.getByRole('button', { name: 'Barbell and plates' }).click(); assert.notEqual(await count(), all);
  await p.getByRole('button', { name: 'Start from nothing' }).click(); await p.getByRole('button', { name: 'Dumbbells', exact: true }).click(); await p.getByRole('button', { name: 'Flat bench' }).click();
  for (let i = 0; i < 3; i++) await p.click('button:has-text("Next")');
  await p.click('button:has-text("Not now")'); await p.waitForSelector('text=Coming up');
  const names = await p.locator('ol li').allInnerTexts(); assert.ok(names.length >= 5); assert.ok(!names.some((n) => /Barbell|Cable|Machine|Seated leg|Leg press/.test(n)), names.join(', '));
  await c.close();
});
await step('Technique: the picture moves, pauses, and shows each mistake beside the right way', async () => {
  const { c, p } = await open();
  await setup(p, false); await p.click('button:has-text("Start Full body")'); await p.click('text=Technique and mistakes');
  const d = p.locator('dialog[open]'), pic = () => d.locator('svg[role=img]').first().innerHTML();
  const a = await pic(); await p.waitForTimeout(500); assert.notEqual(await pic(), a, 'it moves');
  await d.getByRole('button', { name: 'Pause' }).click(); await p.waitForTimeout(100); const b = await pic(); await p.waitForTimeout(400); assert.equal(await pic(), b, 'it stops');
  await d.getByRole('button', { name: /Stopping halfway/ }).click(); await d.getByText('Do this', { exact: true }).waitFor(); await d.getByText('Not this', { exact: true }).waitFor();
  assert.equal(await d.locator('svg[role=img]').count(), 2); await d.getByText('The front of your thighs, just above your knees. It’s lit up yellow').waitFor();
  await d.getByRole('button', { name: 'Back to the right way' }).click(); assert.equal(await d.locator('svg[role=img]').count(), 1);
  await c.close();
});
await step('Flexible: a blank workout with your own exercise, changed as you go, then fixed afterwards', async () => {
  const { c, p } = await open();
  await setup(p, false);
  await p.click('button:has-text("Do something else")'); await p.click('text=Start with a blank workout');
  await p.waitForSelector('text=Nothing in here yet'); await p.locator('main button:has-text("Add an exercise")').click();
  await p.click('dialog[open] >> text=Make your own'); const f = p.locator('dialog[open]').last();
  await f.getByLabel('Name').fill('Stone carry'); await f.getByRole('button', { name: 'Glutes', exact: true }).click(); await f.getByLabel('What you lift').selectOption('dumbbell'); await f.getByRole('button', { name: 'Add exercise' }).click();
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
await step('Not here: swapping something your gym lacks takes it off your kit', async () => {
  const { c, p } = await open();
  await setup(p, false); await p.goto(`${URL}#/build?m=quads`); await p.click('text=Pick muscles one by one').catch(() => {});
  await p.goto(`${URL}#/`); await p.click('button:has-text("Do something else")'); await p.click('text=Start with a blank workout'); await p.locator('main button:has-text("Add an exercise")').click(); await p.getByPlaceholder('Search exercises').fill('hack squat'); await p.locator('dialog[open] .rows > button').first().click();
  await p.click('main button:has-text("Swap")'); await p.click('text=Not here'); await p.locator('dialog[open] .rows button').first().click(); await p.waitForSelector('text=hack squat is off your gym’s list');
  await p.goto(`${URL}#/settings`); await p.waitForSelector('text=73 of 74 kinds of kit');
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
  await c.close();
});
await step('Every screen fits a small phone and a large one, light and dark', async () => {
  for (const [width, colorScheme] of [[320, 'light'], [412, 'dark'], [768, 'light'], [1280, 'dark']]) {
    const { c, p } = await open({ viewport: { width, height: 800 }, colorScheme });
    await p.goto(URL); await p.click('text=Look round with sample data');
    for (const r of ['/', '/train', '/train/swaps', '/train/exercises', '/train/history', '/train/recovery', '/train/cardio', '/build', '/edit/new', '/breathe', '/breathe/box', '/study', '/sounds', '/food', '/progress', '/reminders', '/settings']) {
      await p.goto(`${URL}#${r}`); await p.waitForTimeout(60);
      const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(over <= 0, `${r} is ${over}px too wide at ${width}`);
    }
    await p.goto(`${URL}#/`); await p.click('button:has-text("Start Full body")'); await p.waitForTimeout(100);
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
const connect = async (p) => { await p.goto(`${URL}#/settings`); await p.click('text=Use a private GitHub repository'); await p.getByLabel('Repository', { exact: true }).fill('me/data'); await p.getByLabel('Token', { exact: true }).fill('test-token'); await p.click('button:has-text("Connect")'); };
await step('Sync: refuses a public repository and uploads nothing', async () => {
  repo.private = false;
  const { c, p } = await open(); await github(c); await setup(p, false); await connect(p);
  await p.waitForSelector('text=is public, so anyone could read');
  assert.equal(repo.puts, 0); repo.private = true; await c.close();
});
await step('Sync: two devices end up with both sets of data, even when they clash', async () => {
  const A = await open(), B = await open(); await github(A.c); await github(B.c);
  await setup(A.p, false); await setup(B.p, false);
  await A.p.click('button:has-text("250 ml")'); await B.p.click('button:has-text("500 ml")');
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
await step('Backup: saves a file and reads it back on another device', async () => {
  const A = await open(); await setup(A.p, false); await A.p.click('button:has-text("750 ml")'); await A.p.goto(`${URL}#/settings`);
  const [d] = await Promise.all([A.p.waitForEvent('download'), A.p.click('text=Save a backup')]);
  const f = await d.path(); const B = await open(); await setup(B.p, false); await B.p.goto(`${URL}#/settings`);
  await B.p.setInputFiles('input[type=file]', { name: 'b.json', mimeType: 'application/json', buffer: (await import('node:fs')).readFileSync(f) });
  await B.p.waitForSelector('text=entries from the backup'); await B.p.goto(`${URL}#/food`); await B.p.waitForSelector('text=750 of 2000 ml');
  await B.p.goto(`${URL}#/settings`); await B.p.setInputFiles('input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"no":1}') }); await B.p.waitForSelector('text=isn’t a Wellness backup');
  await A.c.close(); await B.c.close();
});
assert.deepEqual(errors, []);
await browser.close(); stop(); console.log('All good'); process.exit(0);
