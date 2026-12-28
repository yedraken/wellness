// Notification taps and buttons in the browser version. Loaded by the generated service worker.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const action = event.action || '';
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (open.length) {
      open[0].postMessage({ from: 'notify', action, data });
      if (!['snooze', 'water', 'later', 'tonight', 'skip'].includes(action)) await open[0].focus();
      return;
    }
    const url = new URL('./', self.registration.scope);
    url.searchParams.set('n', JSON.stringify(data));
    if (action) url.searchParams.set('a', action);
    await self.clients.openWindow(url.href);
  })());
});
