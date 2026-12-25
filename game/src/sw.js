// 처음 한 번 모두 담아 두고, 그 뒤로는 담아 둔 것을 쓴다. 새로 만들면 이름이 바뀌어 다시 담는다.
const NAME = '__NAME__'
const FILES = __FILES__

// 이름에 내용 표시가 없는 파일은 브라우저가 기억하는 옛것일 수 있어 서버에 새것인지 묻는다.
const fresh = (file) => (file.startsWith('assets/') ? file : new Request(file, { cache: 'no-cache' }))

/** 하나가 잠깐 안 받아졌다고 나머지까지 버리지 않게, 짧게 쉬며 두 번 더 받는다. */
async function put(cache, file, rests = [500, 2000]) {
  try { await cache.add(fresh(file)) } catch (error) {
    if (!rests.length) throw error
    await new Promise((done) => setTimeout(done, rests[0]))
    await put(cache, file, rests.slice(1))
  }
}

const canPause = 'Suspending' in WebAssembly
const fill = () => caches.open(NAME).then((cache) => Promise.all(FILES.map((file) => put(cache, file))))
// JSPI가 없으면 쪽을 한 번 다시 열어야 해서 먼저 켜고, 담는 것은 쪽이 다시 열린 뒤에 한다.
self.addEventListener('install', (event) => event.waitUntil((canPause ? fill() : Promise.resolve()).then(() => self.skipWaiting())))
self.addEventListener('message', (event) => {
  if (event.data === 'fill') event.waitUntil(caches.open(NAME).then((cache) => cache.keys()).then((kept) => kept.length < FILES.length && fill()))
})
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('island-') && name !== NAME) await caches.delete(name)
  await self.clients.claim()
})()))
// JSPI가 없는 브라우저는 이 머리말이 있어야 파이썬을 명령마다 멈출 수 있다. JSPI가 있으면 받은 그대로 준다.
const marked = canPause ? (answer) => answer : (answer) => {
  if (!answer || answer.type === 'opaque' || answer.type === 'error' || !answer.status) return answer
  const headers = new Headers(answer.headers)
  headers.set('Cross-Origin-Opener-Policy', 'same-origin')
  headers.set('Cross-Origin-Embedder-Policy', 'require-corp')
  return new Response([204, 205, 304].includes(answer.status) ? null : answer.body, { status: answer.status, statusText: answer.statusText, headers })
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return
  // 페이지는 새것을 먼저 찾고, 없으면 담아 둔 것을 쓴다.
  // 서버가 Vary: Origin을 붙여도 담아 둔 것을 찾게 한다.
  if (event.request.mode === 'navigate') event.respondWith(fetch(event.request, { cache: 'no-cache' }).catch(() => caches.match('./', { cacheName: NAME, ignoreVary: true })).then(marked))
  else event.respondWith(caches.match(event.request, { cacheName: NAME, ignoreVary: true }).then((found) => found ?? fetch(event.request)).then(marked))
})
