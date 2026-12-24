import { loadPyodide } from 'pyodide'

/** Worker 안에서 파이썬을 켠다. 플레이어 코드가 바깥 기능에 닿지 못하게 빈 js를 준다. */
export async function startPython() {
  const python = await loadPyodide({
    indexURL: new URL(`${import.meta.env.BASE_URL}pyodide/`, pageUrl()).href,
    env: { PYTHONHASHSEED: '0', HOME: '/home/pyodide' },
    jsglobals: Object.create(null) as object
  })
  // 파이썬에서 어떻게든 Worker의 기능에 닿더라도 저장소나 네트워크는 쓸 수 없게 한다.
  for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'WebTransport', 'indexedDB', 'caches', 'importScripts', 'Worker', 'BroadcastChannel']) {
    Object.defineProperty(self, name, { value: undefined, configurable: false, writable: false })
  }
  return python
}

// 빌드하면 Worker 파일이 assets 폴더로 들어가서 한 단계 위가 페이지 주소다.
function pageUrl() {
  return new URL(import.meta.env.DEV ? '/' : '../', self.location.href)
}
