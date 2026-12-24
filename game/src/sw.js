// 처음 한 번 모두 담아 두고, 그 뒤로는 담아 둔 것을 쓴다. 새로 만들면 이름이 바뀌어 다시 담는다.
const NAME = '__NAME__'
const FILES = __FILES__

// 이름에 내용 표시가 없는 파일은 브라우저가 기억하는 옛것일 수 있어 서버에 새것인지 묻는다.
const fresh = (file) => (file.startsWith('assets/') ? file : new Request(file, { cache: 'no-cache' }))

self.addEventListener('install', (event) => event.waitUntil(caches.open(NAME).then((cache) => cache.addAll(FILES.map(fresh))).then(() => self.skipWaiting())))
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('island-') && name !== NAME) await caches.delete(name)
  await self.clients.claim()
})()))
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return
  // 페이지는 새것을 먼저 찾고, 없으면 담아 둔 것을 쓴다.
  if (event.request.mode === 'navigate') event.respondWith(fetch(event.request, { cache: 'no-cache' }).catch(() => caches.match('./', { cacheName: NAME })))
  else event.respondWith(caches.match(event.request, { cacheName: NAME }).then((found) => found ?? fetch(event.request)))
})
