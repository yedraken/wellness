// Holds back websites that aren't on your list while a Wellness deep focus block is running.
// Nothing is recorded or sent anywhere: the only thing kept is the current block, and it's cleared when the block ends.

// Always open, so approved sites that need you to sign in still work.
const SIGN_IN = ['accounts.google.com', 'login.microsoftonline.com', 'login.live.com', 'appleid.apple.com'];
const APP = /^(https:\/\/yedraken\.github\.io\/wellness\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/)/;
const RULE = 1;

const load = async () => (await chrome.storage.local.get('hold')).hold ?? null;
const save = (hold) => (hold ? chrome.storage.local.set({ hold }) : chrome.storage.local.remove('hold'));
const hostOf = (url) => { try { const u = new URL(url); return /^https?:$/.test(u.protocol) ? u.hostname : null; } catch { return null; } };
const under = (host, site) => host === site || host.endsWith(`.${site}`);
const open = (h, now = Date.now()) => [...h.sites, ...SIGN_IN, h.home, ...Object.entries(h.passes).filter(([, until]) => until > now).map(([s]) => s)];
const holding = (h, now = Date.now()) => !!h && h.windows.some(([a, b]) => now >= a - 1000 && now < b);

/** Brings the browser's rules, timers and open tabs into line with the current block. */
async function sync() {
  let h = await load();
  const now = Date.now();
  if (h && h.windows.every(([, b]) => now >= b)) { h = null; await save(null); }
  const on = holding(h, now);
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [RULE],
    addRules: on ? [{ id: RULE, priority: 1, action: { type: 'redirect', redirect: { regexSubstitution: `${chrome.runtime.getURL('blocked.html')}#\\0` } }, condition: { regexFilter: '^https?://.*', excludedRequestDomains: open(h, now), resourceTypes: ['main_frame'] } }] : [],
  });
  // Wake up for the next thing that changes: a window opening or closing, or a pass running out.
  const times = h ? [...h.windows.flat(), ...Object.values(h.passes)].filter((t) => t > now) : [];
  if (times.length) chrome.alarms.create('next', { when: Math.min(...times) + 50 }); else chrome.alarms.clear('next');
  chrome.action.setBadgeText({ text: on ? 'on' : '' }); chrome.action.setBadgeBackgroundColor({ color: '#F2B807' });
  if (on) for (const t of await chrome.tabs.query({ active: true })) await check(t);
  else for (const t of await chrome.tabs.query({})) chrome.tabs.sendMessage(t.id, { type: 'lift' }).catch(() => {});
}
/** A page that was already open gets covered, not closed, so nothing you'd typed is lost. */
async function check(tab) {
  const h = await load();
  if (!holding(h) || !tab.id) return;
  const host = hostOf(tab.url ?? tab.pendingUrl ?? '');
  if (!host) return;
  if (open(h).some((s) => under(host, s))) { chrome.tabs.sendMessage(tab.id, { type: 'lift' }).catch(() => {}); return; }
  try { await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['cover.js'] }); } catch { return; } // the browser protects some pages, like its own store
  await strayed(host);
}
const told = new Map();
async function strayed(host) {
  if (Date.now() - (told.get(host) ?? 0) < 20_000) return; // one visit, one nudge
  told.set(host, Date.now());
  tellApp({ type: 'strayed', host: host.replace(/^www\./, '') });
}
async function tellApp(m) { for (const t of await chrome.tabs.query({})) if (APP.test(t.url ?? '')) chrome.tabs.sendMessage(t.id, m).catch(() => {}); }

chrome.runtime.onMessage.addListener((m, sender, reply) => {
  (async () => {
    if (m.type === 'start' || m.type === 'stop') {
      if (!APP.test(sender.url ?? '')) return; // only the Wellness page can start or stop a block
      if (m.type === 'stop') await save(null);
      else {
        const old = await load(), windows = (m.windows ?? []).filter((w) => Number.isFinite(w[0]) && Number.isFinite(w[1])).slice(0, 24);
        await save({ windows, title: String(m.title ?? '').slice(0, 120), home: new URL(sender.url).hostname, sites: (m.sites ?? []).map(String).filter((s) => /^[a-z0-9.-]+$/.test(s)).slice(0, 200), passes: old?.passes ?? {} });
      }
      await sync();
    } else if (m.type === 'state') {
      const h = await load(), now = Date.now(), w = h?.windows.find(([a, b]) => now >= a - 1000 && now < b);
      if (m.seen) await strayed(m.seen);
      reply({ on: !!w, title: h?.title ?? '', ends: w?.[1] ?? null });
    } else if (m.type === 'pass') {
      const h = await load(); if (!h || !/^[a-z0-9.-]+$/.test(m.host ?? '')) return reply({});
      h.passes[m.host.replace(/^www\./, '')] = Date.now() + 2 * 60_000; await save(h); await sync(); reply({ ok: true });
    } else if (m.type === 'close') { if (sender.tab?.id) chrome.tabs.remove(sender.tab.id); }
    else if (m.type === 'home') { const t = (await chrome.tabs.query({})).find((x) => APP.test(x.url ?? '')); if (t) { await chrome.tabs.update(t.id, { active: true }); await chrome.windows.update(t.windowId, { focused: true }); } }
    else if (m.type === 'end') { await save(null); await sync(); await tellApp({ type: 'stopped' }); reply({ ok: true }); }
  })();
  return m.type === 'state' || m.type === 'pass' || m.type === 'end';
});
chrome.tabs.onActivated.addListener(async ({ tabId }) => { const t = await chrome.tabs.get(tabId).catch(() => null); if (t) check(t); });
chrome.tabs.onUpdated.addListener((_id, change, tab) => { if (tab.active && (change.url || change.status === 'complete')) check(tab); });
chrome.windows.onFocusChanged.addListener(async (id) => { if (id > 0) for (const t of await chrome.tabs.query({ active: true, windowId: id })) check(t); });
chrome.alarms.onAlarm.addListener(sync);
chrome.runtime.onStartup.addListener(sync);
chrome.runtime.onInstalled.addListener(async () => { await sync(); for (const t of await chrome.tabs.query({})) if (APP.test(t.url ?? '')) chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['bridge.js'] }).catch(() => {}); });
