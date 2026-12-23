// What you see instead of a site that isn't on your list. Used on its own page (blocked.html) and laid over pages that were already open.
(() => {
  if (window.__wellnessCover) return;
  const own = location.protocol === 'chrome-extension:', target = own ? location.hash.slice(1) : location.href;
  let host = ''; try { const u = new URL(target); if (/^https?:$/.test(u.protocol)) host = u.hostname; } catch { /* nothing to show */ }
  const el = document.createElement('div'), root = el.attachShadow({ mode: 'closed' });
  const css = new CSSStyleSheet();
  css.replaceSync(`:host{all:initial!important;position:fixed!important;inset:0!important;z-index:2147483647!important;display:block!important}
  *{box-sizing:border-box;font-family:Archivo,"Segoe UI",system-ui,sans-serif}
  main{height:100%;display:grid;place-content:center;justify-items:center;gap:14px;padding:24px;background:#23282c;color:#e9edef;text-align:center;overflow:auto}
  svg{width:min(320px,70vw)} h1{font-size:30px;line-height:1.1;margin:6px 0 0;font-weight:800;overflow-wrap:anywhere} p{margin:0;color:#b4bec4;font-size:17px;line-height:1.45;max-width:44ch}
  b{color:#e9edef} .row{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:10px}
  button{font:600 16px Archivo,"Segoe UI",system-ui,sans-serif;min-height:48px;padding:0 20px;border-radius:8px;border:1.5px solid #8a959c;background:transparent;color:#e9edef;cursor:pointer}
  button.go{background:#f2b807;border-color:#f2b807;color:#23282c} button:focus-visible{outline:3px solid #f2b807;outline-offset:3px}`);
  root.adoptedStyleSheets = [css];
  const make = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
  const main = document.createElement('main'), left = make('p', ''), title = make('h1', host ? `${host.replace(/^www\./, '')} can wait` : 'This can wait');
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 360 112'); svg.setAttribute('aria-hidden', 'true');
  for (const [x, y, w, h, f] of [[6, 50, 348, 12, '#C3CBD0'], [94, 8, 20, 96, '#C8322B'], [246, 8, 20, 96, '#C8322B'], [72, 16, 18, 80, '#1F55C4'], [270, 16, 18, 80, '#1F55C4'], [118, 44, 6, 24, '#E9EDEF'], [236, 44, 6, 24, '#E9EDEF']]) { const r = document.createElementNS(ns, 'rect'); for (const [k, v] of Object.entries({ x, y, width: w, height: h, fill: f, rx: 3 })) r.setAttribute(k, v); svg.append(r); }
  const row = make('div', '', 'row'), back = make('button', own ? 'Close this tab' : 'Back to studying', 'go'), pass = make('button', 'Let me in for 2 minutes');
  // A page that was already open might have something half-written in it, so leave it be.
  back.onclick = () => chrome.runtime.sendMessage({ type: own ? 'close' : 'home' });
  pass.onclick = async () => { await chrome.runtime.sendMessage({ type: 'pass', host }); if (own) location.replace(target); else lift(); };
  row.append(back, ...(host ? [pass] : [])); main.append(svg, title, left, row); root.append(main);
  let timer; const paused = [];
  function lift() { clearInterval(timer); el.remove(); document.documentElement.style.overflow = was; paused.forEach((m) => m.play?.().catch(() => {})); window.__wellnessCover = false; chrome.runtime.onMessage.removeListener(hear); if (own && host) location.replace(target); }
  const hear = (m) => { if (m.type === 'lift') lift(); };
  chrome.runtime.onMessage.addListener(hear);
  const was = document.documentElement.style.overflow;
  async function look(first) {
    const s = await chrome.runtime.sendMessage({ type: 'state', seen: first && own ? host : undefined }).catch(() => null);
    if (!s?.on) return lift();
    const m = Math.max(1, Math.ceil((s.ends - Date.now()) / 60_000));
    left.replaceChildren('You’re studying', ...(s.title && s.title !== 'Studying' ? [': ', make('b', s.title)] : []), `. ${m} minute${m === 1 ? '' : 's'} to go.`);
  }
  window.__wellnessCover = true;
  document.documentElement.append(el); document.documentElement.style.overflow = 'hidden';
  if (!own) document.querySelectorAll('video,audio').forEach((m) => { if (!m.paused) { m.pause(); paused.push(m); } });
  look(true); timer = setInterval(look, 5000); back.focus();
})();
