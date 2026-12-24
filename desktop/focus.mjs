// Deep focus on a PC: asks the helper what's in front once a second, and brings Wellness back if it isn't approved.
// Nothing is recorded or sent anywhere, and the helper only runs while a block does (or while you're choosing programs).
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Watch } from './rules.mjs';

export class Focus {
  watch = new Watch(); proc = null; waiting = []; turned = null; timer = null;
  constructor(helper, { show, handle, tell }) { this.helper = helper; this.show = show; this.handle = handle; this.tell = tell; }
  get ready() { return existsSync(this.helper); }
  run() {
    if (this.proc) return this.proc;
    const p = (this.proc = spawn(this.helper, [String(process.pid)], { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true }));
    p.on('error', () => this.gone(p)); p.on('exit', () => this.gone(p)); p.stdin.on('error', () => {});
    createInterface({ input: p.stdout }).on('line', (l) => { let m; try { m = JSON.parse(l); } catch { return; } if (m.apps) this.waiting.splice(0).forEach((f) => f(m.apps)); else if (m.front) this.front(m.front); });
    return p;
  }
  gone(p) {
    if (this.proc !== p) return;
    this.proc = null; this.waiting.splice(0).forEach((f) => f([]));
    if (this.watch.hold) setTimeout(() => this.arm(), 2000); // it shouldn't stop on its own, so start it again
  }
  say(...words) { this.run().stdin.write(`${words.join(' ')}\n`); }
  close() { const p = this.proc; this.proc = null; p?.stdin.end(); }
  /** Watches only while a block is on, not through breaks. */
  arm() {
    clearTimeout(this.timer);
    const now = Date.now(), w = this.watch;
    if (w.over(now)) { w.set(null); if (!this.waiting.length) this.close(); return; }
    this.say(w.active(now) ? 'watch' : 'idle');
    this.timer = setTimeout(() => this.arm(), Math.min(60_000, Math.max(250, Math.min(...w.hold.windows.flat().filter((t) => t > now)) - now + 50)));
  }
  front(f) {
    const s = this.watch.see(f, Date.now(), process.env.SystemRoot);
    if (!s) return;
    this.turned = { id: s.id, hwnd: f.hwnd };
    if (s.kind === 'app') this.say('min', f.hwnd); // a page stays put, so the approved tabs beside it aren't hidden
    this.show(); this.say('front', this.handle());
    this.tell(s);
  }
  start(hold) { this.watch.set(hold); this.arm(); }
  stop() { this.watch.set(null); this.arm(); }
  /** Two more minutes: opens it again, and puts back the window that was in front. */
  allow(id, minutes) { this.watch.allow(id, minutes, Date.now()); if (this.turned?.id === id) this.say('restore', this.turned.hwnd); }
  apps() { return new Promise((done) => { const t = setTimeout(() => done([]), 15_000); this.waiting.push((a) => { clearTimeout(t); done(a); if (!this.watch.hold && !this.waiting.length) setTimeout(() => { if (!this.watch.hold && !this.waiting.length) this.close(); }, 500); }); this.say('apps'); }); }
}
