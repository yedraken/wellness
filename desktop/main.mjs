// Wellness as an ordinary Windows program. It carries its own copy of everything, so it needs no browser and no internet.
// The screens are the same as the web and phone versions; this file adds what a web page can't do: reminders with the
// window closed, a sync folder it can open by itself, a timer that floats on top, and deep focus across programs.
import { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, Notification, powerMonitor, protocol, safeStorage, screen, session, shell, Tray } from 'electron';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Focus } from './focus.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), WEB = app.isPackaged ? join(HERE, 'web') : join(HERE, '..', 'dist');
const HOME = 'app://wellness/index.html', ID = 'io.github.yedraken.wellness';
const icon = (n) => join(HERE, n);
app.setName('Wellness'); app.setAppUserModelId(ID);
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

if (!app.requestSingleInstanceLock()) app.quit();
else {
  let win = null, tray = null, quitting = false;

  // ── What the program itself remembers. Your training is kept by the pages, in the same folder.
  const FILE = join(app.getPath('userData'), 'desktop.json');
  let kept = { keep: true, told: false, folder: null, secret: null, bounds: null, big: false };
  try { kept = { ...kept, ...JSON.parse(readFileSync(FILE, 'utf8')) }; } catch { /* first run */ }
  const keep = (x) => { kept = { ...kept, ...x }; try { mkdirSync(dirname(FILE), { recursive: true }); writeFileSync(FILE, JSON.stringify(kept)); } catch (e) { console.warn('settings not saved', e); } };

  const send = (name, d) => { if (win && !win.isDestroyed()) win.webContents.send(name, d); };
  const look = () => ({ shown: !!win && win.isVisible() && !win.isMinimized(), focused: !!win && (win.isFocused() || BrowserWindow.getFocusedWindow() !== null && win.isVisible()) });
  const show = () => { if (!win) return make(); if (win.isMinimized()) win.restore(); win.show(); win.focus(); };

  function make(hidden = false) {
    const b = kept.bounds, seen = b && screen.getAllDisplays().some(({ workArea: a }) => b.x < a.x + a.width - 80 && b.x + b.width > a.x + 80 && b.y >= a.y - 10 && b.y < a.y + a.height - 80);
    win = new BrowserWindow({ width: 1240, height: 860, ...(seen ? b : {}), minWidth: 380, minHeight: 520, show: false, icon: icon('icon.png'), backgroundColor: '#23282C', title: 'Wellness',
      // Timers and reminders have to keep time while the window's closed or behind something.
      webPreferences: { preload: join(HERE, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false } });
    win.setMenuBarVisibility(false);
    if (kept.big) win.maximize();
    win.once('ready-to-show', () => { if (!hidden) win.show(); });
    for (const e of ['show', 'hide', 'minimize', 'restore', 'focus', 'blur']) win.on(e, () => setImmediate(() => send('look', look())));
    win.on('close', (e) => {
      keep({ bounds: win.getNormalBounds(), big: win.isMaximized() });
      if (quitting || !kept.keep) return;
      e.preventDefault(); win.hide();
      if (!kept.told) { keep({ told: true }); notify({ title: 'Wellness is still running', body: 'So your reminders and sounds carry on. Quit it from its icon by the clock.', type: 'custom', route: '/reminders', key: 'running' }); }
    });
    win.on('closed', () => { win = null; if (!quitting) app.quit(); });
    win.on('page-title-updated', (_e, t) => tray?.setToolTip(t));
    win.webContents.on('render-process-gone', (_e, d) => { if (d.reason !== 'clean-exit') win?.reload(); });
    win.webContents.setWindowOpenHandler(({ url, frameName }) => {
      if (frameName === 'study-timer' && (!url || url === 'about:blank')) return { action: 'allow', overrideBrowserWindowOptions: { width: 300, height: 400, minWidth: 200, minHeight: 260, alwaysOnTop: true, minimizable: false, maximizable: false, fullscreenable: false, autoHideMenuBar: true, title: 'Study timer', icon: icon('icon.png'), backgroundColor: '#23282C', webPreferences: { preload: undefined, backgroundThrottling: false } } };
      outside(url); return { action: 'deny' };
    });
    win.webContents.on('did-create-window', (w) => { w.setAlwaysOnTop(true, 'floating'); w.setMenuBarVisibility(false); });
    void win.loadURL(HOME);
  }
  /** Links open in whatever browser you use. */
  const outside = (url) => { try { if (new URL(url).protocol === 'https:') void shell.openExternal(url); } catch { /* not a link */ } };
  app.on('web-contents-created', (_e, c) => { c.on('will-navigate', (e) => { if (!e.url.startsWith('app://wellness/')) { e.preventDefault(); outside(e.url); } }); c.on('will-attach-webview', (e) => e.preventDefault()); });

  // ── The pages, from inside the program
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webm': 'audio/webm', '.json': 'application/json' };
  const RULES = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self' https://api.github.com; base-uri 'self'; form-action 'none'; frame-ancestors 'none'";
  async function page(req) {
    const u = new URL(req.url), path = normalize(join(WEB, decodeURIComponent(u.pathname)));
    if (u.host !== 'wellness' || !path.startsWith(WEB + sep)) return new Response(null, { status: 404 });
    try { return new Response(await readFile(path), { headers: { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'content-security-policy': RULES, 'x-content-type-options': 'nosniff', 'cache-control': 'no-cache' } }); } catch { return new Response(null, { status: 404 }); }
  }

  // ── Reminders. The pages decide what and when; Windows shows them.
  const live = new Map(); // kept hold of, or their buttons stop working
  function notify(n) {
    if (!Notification.isSupported()) return false;
    const acts = (n.actions ?? []).slice(0, 4), x = new Notification({ title: String(n.title), body: String(n.body), icon: process.platform === 'win32' ? undefined : icon('icon.png'), actions: acts.map((a) => ({ type: 'button', text: String(a.title) })) });
    const data = { type: n.type, route: n.route, title: n.title, body: n.body }, done = (action) => { live.delete(n.key); if (!['snooze', 'water', 'later', 'tonight', 'skip'].includes(action)) show(); send('notify', { action, data }); };
    x.on('click', () => done('')); x.on('action', (e, i) => done(acts[e.actionIndex ?? i]?.id ?? ''));
    live.get(n.key)?.x.close(); live.delete(n.key);
    const it = { x, data, actions: acts, done, shown: false }; live.set(n.key, it);
    x.on('show', () => { it.shown = true; }); x.on('failed', (_e, why) => console.warn('notification failed', why));
    if (live.size > 40) live.delete(live.keys().next().value);
    x.show(); return true;
  }
  app.live = live;

  // ── The sync folder. Only files called wellness-sync are ever opened, and only in the folder you chose.
  const OURS = /^wellness-sync[^\\/:]*\.json$/i;
  const focus = new Focus(app.isPackaged ? join(process.resourcesPath, 'wellness-watch.exe') : process.env.WELLNESS_HELPER ?? join(HERE, 'build', 'wellness-watch.exe'),
    { show, handle: () => { const h = win.getNativeWindowHandle(); return h.length === 8 ? h.readBigUInt64LE() : h.readUInt32LE(); }, tell: (s) => send('focus:stray', s) });
  const login = () => process.platform === 'win32' && app.getLoginItemSettings({ args: ['--hidden'] }).launchItems.some((i) => i.name === 'Wellness' && i.enabled); // off if you've stopped it in Task Manager, too
  const doors = {
    look, notify,
    settings: () => ({ keep: kept.keep, login: login() }),
    'settings:set': (x) => {
      if (typeof x?.keep === 'boolean') keep({ keep: x.keep });
      if (typeof x?.login === 'boolean' && process.platform === 'win32') app.setLoginItemSettings({ openAtLogin: x.login, name: 'Wellness', args: ['--hidden'] });
      return { keep: kept.keep, login: login() };
    },
    'folder:pick': async () => {
      const r = await dialog.showOpenDialog(win, { title: 'Choose your sync folder', buttonLabel: 'Use this folder', properties: ['openDirectory', 'createDirectory'] });
      if (r.canceled || !r.filePaths[0]) return null;
      keep({ folder: r.filePaths[0] }); return basename(r.filePaths[0]) || r.filePaths[0];
    },
    'folder:read': async () => {
      if (!kept.folder || !existsSync(kept.folder)) return null;
      const names = (await readdir(kept.folder, { withFileTypes: true })).filter((f) => f.isFile() && OURS.test(f.name)).map((f) => f.name);
      return Promise.all(names.map(async (name) => ({ name, text: await readFile(join(kept.folder, name), 'utf8') })));
    },
    // Written over the same file, not swapped for a new one: Google Drive would give a new file a new identity, and the phone would lose it.
    'folder:write': async (name, text) => { if (!kept.folder || !OURS.test(String(name)) || typeof text !== 'string') throw new Error('not a sync file'); await writeFile(join(kept.folder, name), text, 'utf8'); },
    'folder:forget': () => keep({ folder: null }),
    'secret:get': () => { try { return kept.secret ? safeStorage.decryptString(Buffer.from(kept.secret, 'base64')) : null; } catch { return null; } },
    'secret:set': (t) => { if (t && !safeStorage.isEncryptionAvailable()) throw new Error('no safe storage'); keep({ secret: t ? safeStorage.encryptString(String(t)).toString('base64') : null }); },
    'focus:ready': () => focus.ready,
    'focus:apps': () => (focus.ready ? focus.apps() : []),
    'focus:start': (h) => {
      if (!focus.ready) return;
      const words = (a) => (Array.isArray(a) ? a : []).slice(0, 300).map((x) => String(x).toLowerCase());
      focus.start({ windows: (h.windows ?? []).filter((w) => Number.isFinite(w[0]) && Number.isFinite(w[1])).slice(0, 24), allowed: words(h.allowed), sites: words(h.sites) });
    },
    'focus:stop': () => focus.stop(),
    'focus:allow': (id, minutes) => focus.allow(String(id), Math.min(30, Number(minutes) || 2)),
  };
  for (const [name, f] of Object.entries(doors)) ipcMain.handle(name, (e, ...a) => { if (e.senderFrame !== win?.webContents.mainFrame || !e.senderFrame.url.startsWith('app://wellness/')) throw new Error('no'); return f(...a); });

  app.on('second-instance', () => show());
  app.on('activate', () => show());
  app.on('before-quit', () => { quitting = true; });
  app.on('will-quit', () => focus.close());
  app.on('window-all-closed', () => app.quit());

  void app.whenReady().then(() => {
    protocol.handle('app', page);
    session.defaultSession.setSpellCheckerEnabled(false); // or it fetches dictionaries from Google
    const ok = ['notifications', 'screen-wake-lock', 'clipboard-sanitized-write', 'fullscreen'];
    session.defaultSession.setPermissionRequestHandler((_c, p, done) => done(ok.includes(p)));
    session.defaultSession.setPermissionCheckHandler((_c, p) => ok.includes(p));
    // Hidden, but its shortcuts work: Ctrl and + or - for size, F11 for full screen.
    Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: 'View', submenu: [{ role: 'zoomIn' }, { role: 'zoomIn', accelerator: 'CommandOrControl+=' }, { role: 'zoomOut' }, { role: 'resetZoom' }, { role: 'togglefullscreen' }, { role: 'reload' }] }, { role: 'editMenu' }]));
    make(process.argv.includes('--hidden'));
    try {
      tray = new Tray(nativeImage.createFromPath(icon('tray.png'))); tray.setToolTip('Wellness');
      tray.setContextMenu(Menu.buildFromTemplate([{ label: 'Open Wellness', click: show }, { label: 'Study', click: () => { show(); send('notify', { action: '', data: { route: '/study' } }); } }, { type: 'separator' }, { label: 'Quit', click: () => app.quit() }]));
      tray.on('click', show);
    } catch (e) { console.warn('no tray here', e); }
    powerMonitor.on('resume', () => send('wake')); powerMonitor.on('unlock-screen', () => send('wake'));
  });
}
