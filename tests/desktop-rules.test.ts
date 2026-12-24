import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JavaScript, shared with the Windows app
import { hostIn, judge, Watch } from '../desktop/rules.mjs';

const T = 1_800_000_000_000, hold = { windows: [[T, T + 25 * 60_000], [T + 30 * 60_000, T + 55 * 60_000]], allowed: ['winword.exe'], sites: ['wikipedia.org', 'bbc.co.uk'] };
const app = (exe: string, path = `D:\\Games\\${exe}`) => ({ exe, path, name: exe.replace('.exe', ''), address: '', ours: false });
const web = (address: string, exe = 'firefox.exe') => ({ exe, path: `C:\\Program Files\\${exe}`, name: 'Browser', address, ours: false });

describe('what deep focus lets through on a PC', () => {
  it('reads the site from an address bar, however the browser writes it', () => {
    expect(hostIn('https://www.youtube.com/watch?v=1')).toBe('youtube.com');
    expect(hostIn('en.wikipedia.org/wiki/Bench_press')).toBe('en.wikipedia.org');
    expect(hostIn('example.com:8080/x')).toBe('example.com');
    for (const x of ['', null, 'about:blank', 'chrome://settings', 'edge://newtab', 'file:///C:/notes.pdf', 'how to squat', 'view-source:https://a.com', 'localhost:5173', '127.0.0.1:80/a']) expect(hostIn(x)).toBeNull();
  });
  it('judges programs by what you approved, and never Windows itself or Wellness', () => {
    expect(judge(app('Steam.exe'), hold)).toMatchObject({ kind: 'app', id: 'steam.exe', label: 'Steam' });
    expect(judge(app('WINWORD.EXE'), hold)).toBeNull();
    expect(judge({ ...app('Wellness.exe'), ours: true }, hold)).toBeNull();
    for (const p of ['C:\\Windows\\explorer.exe', 'c:\\windows\\System32\\Taskmgr.exe', 'C:\\Windows\\ImmersiveControlPanel\\SystemSettings.exe']) expect(judge(app(p.split('\\').pop()!, p), hold)).toBeNull();
    expect(judge(app('CalculatorApp.exe', 'C:\\Program Files\\WindowsApps\\x\\CalculatorApp.exe'), hold)).toBeNull();
    expect(judge(app('fake.exe', 'C:\\WindowsFake\\fake.exe'), hold)).not.toBeNull(); // only the real folder counts
    expect(judge({ exe: '', path: '', name: '', address: '', ours: false }, hold)).toBeNull(); // Windows wouldn't say what it is
  });
  it('judges a browser by its site, not as a program', () => {
    expect(judge(web('youtube.com/feed'), hold)).toMatchObject({ kind: 'site', id: 'youtube.com' });
    for (const a of ['https://en.wikipedia.org/x', 'news.bbc.co.uk', 'accounts.google.com/signin', '', 'chrome://newtab']) expect(judge(web(a), hold)).toBeNull();
    expect(judge(web('notwikipedia.org'), hold)).not.toBeNull();
  });
});
describe('when it steps in', () => {
  const go = () => { const w = new Watch(); w.set(hold); return w; };
  it('turns a program away at once, every time', () => {
    const w = go();
    expect(w.see(app('Steam.exe'), T + 1000)).not.toBeNull();
    expect(w.see(app('Steam.exe'), T + 3000)).not.toBeNull();
  });
  it('leaves breaks and finished blocks alone', () => {
    const w = go();
    expect(w.see(app('Steam.exe'), T + 27 * 60_000)).toBeNull();
    expect(w.see(app('Steam.exe'), T + 31 * 60_000)).not.toBeNull();
    expect(w.over(T + 40 * 60_000)).toBe(false); expect(w.over(T + 56 * 60_000)).toBe(true);
    w.set(null); expect(w.see(app('Steam.exe'), T + 1000)).toBeNull();
  });
  it('lets a page that’s only passing through go by, then gives time to close the tab', () => {
    const w = go(); let t = T + 1000;
    expect(w.see(web('youtube.com'), t)).toBeNull();
    expect(w.see(web('bbc.co.uk'), (t += 1000))).toBeNull();
    expect(w.see(web('youtube.com'), (t += 1000))).toBeNull();
    expect(w.see(web('youtube.com'), (t += 1300))).toMatchObject({ id: 'youtube.com' });
    expect(w.see({ ...app('Wellness.exe'), ours: true }, (t += 60_000))).toBeNull(); // however long you think about it
    for (let i = 0; i < 6; i++) expect(w.see(web('youtube.com'), (t += 1000))).toBeNull();
    expect(w.see(web('youtube.com'), (t += 3000))).not.toBeNull();
  });
  it('honours two minutes, for that one thing only', () => {
    const w = go();
    w.allow('steam.exe', 2, T + 1000); w.allow('youtube.com', 2, T + 1000);
    expect(w.see(app('Steam.exe'), T + 60_000)).toBeNull();
    expect(w.see(app('Discord.exe'), T + 60_000)).not.toBeNull();
    w.see(web('m.youtube.com'), T + 60_000); expect(w.see(web('m.youtube.com'), T + 62_000)).toBeNull();
    expect(w.see(app('Steam.exe'), T + 122_000)).not.toBeNull();
  });
});
