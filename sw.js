// Katalog-App · sw.js · Stand 21.12.2026 (Offline-Speicher, Build 20261221-1140)
const V = 'katalog-20261221-1140';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'd.bin?v=20261221-1140'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('katalog-') && k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (u.pathname.endsWith('/version.json')) return; // Versions-Abfrage immer direkt, nie speichern
  if (/\.(bin|txt)$/.test(u.pathname)) {
    // Bilder und Daten: einmal geladen, danach aus dem Speicher (auch offline)
    e.respondWith(caches.open(V).then(async c => {
      const hit = await c.match(r);
      if (hit) return hit;
      const res = await fetch(r);
      if (res.ok) e.waitUntil(c.put(r, res.clone()));
      return res;
    }));
    return;
  }
  // App selbst: immer die neueste Fassung, ohne Netz die gespeicherte
  const fresh = r.mode === 'navigate' ? new Request(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(r, { cache: 'no-cache' });
  e.respondWith(fetch(fresh).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('index.html'))));
});

// Mitteilungen
self.addEventListener('message', e => { if (e.data === 'push?' && e.source) e.source.postMessage('push:1'); });
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json() } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.t || 'Katalog', { body: d.b || '', tag: d.tag || undefined, icon: 'icon-180.png' }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { for (const c of cs) if ('focus' in c) return c.focus(); return self.clients.openWindow('./') }));
});
