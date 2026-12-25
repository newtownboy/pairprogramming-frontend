import { canPause } from '../engine/python-player.ts'

const TRIED = 'toris-island-isolated'

/** 새 서비스 워커가 켜질 때까지 기다린다. */
const active = (worker: ServiceWorker) => new Promise<void>((done, fail) => {
  const look = () => { if (worker.state === 'activated') done(); else if (worker.state === 'redundant') fail(new Error('서비스 워커를 켜지 못함')) }
  worker.addEventListener('statechange', look)
  look()
})

/**
 * JSPI가 없는 브라우저는 페이지가 COOP, COEP 머리말과 함께 와야 섬을 돌릴 수 있다.
 * 정적 호스팅은 머리말을 붙여 주지 않아, 서비스 워커가 붙이게 하고 쪽을 한 번 다시 연다.
 * JSPI가 있으면 아무 일도 하지 않는다.
 */
export async function isolate() {
  if (canPause()) return
  try {
    if (crossOriginIsolated) {
      sessionStorage.removeItem(TRIED)
      // 이제 서버와 끊겨도 켜지도록 나머지를 담는다. 섬이 켜지는 것을 늦추지 않게 기다리지 않는다.
      void navigator.serviceWorker.ready.then(({ active }) => active?.postMessage('fill'))
      return
    }
    // 다시 열어도 안 됐으면 되풀이하지 않는다.
    if (!import.meta.env.PROD || sessionStorage.getItem(TRIED)) return
    const found = await navigator.serviceWorker.register('./sw.js')
    await found.update()
    const coming = found.installing ?? found.waiting
    if (coming) await active(coming)
    sessionStorage.setItem(TRIED, '1')
    location.reload()
    await new Promise(() => {})
  } catch { /* 섬을 켤 수 없다고 엔진이 알려 준다 */ }
}
