const $ = (id) => document.getElementById(id);
chrome.runtime.sendMessage({ type: 'state' }).then((s) => {
  if (!s?.on) return;
  $('t').textContent = 'Deep focus is on'; $('p').textContent = `Until ${new Date(s.ends).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}. Your study timer keeps going either way.`; $('end').hidden = false;
});
$('end').onclick = async () => { await chrome.runtime.sendMessage({ type: 'end' }); window.close(); };
