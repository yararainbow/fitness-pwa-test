const cacheName = 'fitness-trial-' + self.registration.scope + '-v1';
const paths = ['./','./index.html','./manifest.json','./app.js','./icon192.png','./icon512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(cacheName).then(c => c.addAll(paths.map(p => new Request(p,{cache:'reload'}))))));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for(const key of await caches.keys()) if (key.startsWith('fitness-trial-' + self.registration.scope + '-') && key !== cacheName) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if(e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(cacheName).then(async c => (await c.match(e.request.mode === 'navigate' ? './index.html' : e.request)) || fetch(e.request)));
});
