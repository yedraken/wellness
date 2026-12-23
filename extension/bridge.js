// Runs only on the Wellness page itself. Passes messages between the page and the extension.
(() => {
  if (globalThis.__wellnessBridge?.()) return; // already here and still connected
  globalThis.__wellnessBridge = () => !!chrome.runtime?.id;
  const toPage = (m) => window.postMessage({ from: 'wellness-focus', ...m }, location.origin);
  const hello = () => toPage({ type: 'hello', version: chrome.runtime.getManifest().version });
  window.addEventListener('message', (e) => {
    if (e.source !== window || e.origin !== location.origin || e.data?.to !== 'wellness-focus' || !chrome.runtime?.id) return;
    const { type, windows, title, sites } = e.data;
    if (type === 'ping') return hello();
    if (type === 'start' || type === 'stop') chrome.runtime.sendMessage({ type, windows, title, sites }).catch(() => {});
  });
  chrome.runtime.onMessage.addListener((m) => { if (m.type === 'strayed' || m.type === 'stopped') toPage(m); });
  hello();
})();
