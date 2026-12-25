/**
 * 문제를 보고 있는 시간을 every마다 알린다. 화면이 가려진 동안은 세지 않는다.
 * ms: 앞서 알린 뒤 지난 시간, idle: 마지막으로 누르거나 움직인 뒤 지난 시간
 */
export function watch(tell: (ms: number, idle: number) => void, every = 5000) {
  let last = performance.now(), touched = last
  const over = new AbortController()
  const touch = () => { touched = performance.now() }
  for (const kind of ['keydown', 'pointerdown', 'pointermove', 'wheel', 'scroll']) document.addEventListener(kind, touch, { capture: true, passive: true, signal: over.signal })
  const look = () => {
    const now = performance.now()
    if (!document.hidden) tell(Math.round(now - last), now - touched)
    last = now
  }
  document.addEventListener('visibilitychange', () => { last = performance.now() }, { signal: over.signal })
  const timer = setInterval(look, every)
  return { look, stop() { clearInterval(timer); over.abort() } }
}
