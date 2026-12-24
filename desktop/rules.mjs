// What deep focus lets through on a PC. No Windows calls in here, so it can all be tested anywhere.

/** These are judged by the website they're showing, not as a program. */
export const BROWSERS = ['chrome.exe', 'msedge.exe', 'firefox.exe', 'brave.exe', 'opera.exe', 'vivaldi.exe', 'arc.exe', 'zen.exe', 'librewolf.exe', 'waterfox.exe', 'chromium.exe'];
/** Handy while studying, and nobody lost an afternoon to them. Everything under C:\Windows is open too. */
const TOOLS = ['calculatorapp.exe', 'calculator.exe', 'snippingtool.exe', 'screenclippinghost.exe', 'notepad.exe'];
/** Approved sites that need you to sign in still work. */
const SIGN_IN = ['accounts.google.com', 'login.microsoftonline.com', 'login.live.com', 'appleid.apple.com'];
const under = (host, site) => host === site || host.endsWith(`.${site}`);

/** The website in an address bar, or null when it isn't showing one (a new tab, settings, a file). */
export function hostIn(address) {
  const t = String(address ?? '').trim();
  if (!t || /\s/.test(t) || (/^[a-z][a-z0-9+.-]*:/i.test(t) && !/^https?:\/\//i.test(t) && !/^[a-z0-9.-]+:\d+(\/|$)/i.test(t))) return null;
  try { const h = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`).hostname.toLowerCase().replace(/^www\./, ''); return h.includes('.') && !/^127\./.test(h) ? h : null; } catch { return null; }
}
/** What's in front and shouldn't be, or null. `front` comes from the helper: { exe, path, name, address, ours }. */
export function judge(front, hold, root = 'C:\\Windows') {
  if (!front?.exe || front.ours) return null;
  const exe = front.exe.toLowerCase();
  if (BROWSERS.includes(exe)) {
    const host = hostIn(front.address);
    return !host || [...hold.sites, ...SIGN_IN].some((s) => under(host, s)) ? null : { kind: 'site', id: host, label: host };
  }
  if (!front.path || front.path.toLowerCase().startsWith(`${root.toLowerCase()}\\`) || TOOLS.includes(exe) || hold.allowed.includes(exe)) return null;
  return { kind: 'app', id: exe, label: front.name || front.exe.replace(/\.exe$/i, '') };
}

const SETTLE = 1200, CLOSE_IT = 7000;
/** Remembers passes and grace, and says when to step in. */
export class Watch {
  hold = null; passes = new Map(); grace = new Map(); turned = new Set(); on = null;
  set(hold) { this.hold = hold; this.on = null; if (!hold) { this.passes.clear(); this.grace.clear(); this.turned.clear(); } }
  active(now) { return !!this.hold?.windows.some(([a, b]) => now >= a - 1000 && now < b); }
  over(now) { return !this.hold || this.hold.windows.every(([, b]) => now >= b); }
  allow(id, minutes, now) { this.passes.set(id, now + minutes * 60_000); }
  passed(s, now) { return [...this.passes].some(([id, until]) => until > now && (s.kind === 'site' ? under(s.id, id) : s.id === id)); }
  /** Call about once a second. Returns what to turn away, or null. */
  see(front, now, root) {
    const s = this.active(now) ? judge(front, this.hold, root) : null;
    if (!s || this.passed(s, now)) { this.on = null; return null; }
    if (this.on?.id !== s.id) this.on = { id: s.id, at: now };
    if (s.kind === 'site') {
      // Back in the browser after being turned away: there's a few seconds to close that tab or pick another.
      if (this.turned.delete(s.id)) this.grace.set(s.id, now + CLOSE_IT);
      // A page that's only passing through (a redirect, a tab on the way to another) is left alone.
      if (now - this.on.at < SETTLE || (this.grace.get(s.id) ?? 0) > now) return null;
      this.turned.add(s.id);
    }
    this.on = null;
    return s;
  }
}
