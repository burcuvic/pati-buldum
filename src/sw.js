// Pati Buldum service worker: yalnızca anlık bildirimleri gösterir ve dokununca uygulamayı açar.
// Önbellekleme yapmaz; uygulama her zaman güncel sürümden yüklenir.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data && event.data.text() }; }
  const title = data.title || 'Pati Buldum';
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || 'Yeni bir görme bildirimi var.',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: 'pawlo-' + (data.petId || 'bildirim'),
    renotify: true,
    data: { petId: data.petId || '' },
  }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const petId = event.notification.data && event.notification.data.petId;
  const url = new URL(petId ? './?pet=' + encodeURIComponent(petId) : './', self.registration.scope).href;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) { c.navigate(url); return c.focus(); } }
    return self.clients.openWindow(url);
  })());
});
