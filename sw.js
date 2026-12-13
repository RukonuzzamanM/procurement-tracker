// Procurement Tracker service worker: network-first (নতুন কোড আগে), নেট না থাকলে শেষবারের কপি
const CACHE = 'pt-shell-v1';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;   // Firebase/Google অনুরোধ ছোঁয়া হয় না
  e.respondWith(fetch(r, {cache: 'no-cache'}).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(ch => ch.put(r, c)); } return res; }).catch(() => caches.match(r).then(m => m || caches.match('index.html'))));
});
