// 섬 모델과 게임을 읽는 동안 기다리는 글을 보여 주고, 읽지 못하거나 오래 걸리면 다시 할 길을 준다.
const wait = document.getElementById('wait')!
function offer(text: string) {
  const again = document.createElement('button')
  again.textContent = '다시 하기'
  again.onclick = () => location.reload()
  wait.replaceChildren(text, again)
}
const slow = setTimeout(() => offer('섬을 불러오는 데 오래 걸리고 있어요. 진행은 그대로 있어요. 조금 더 기다리거나 다시 해 주세요.'), 10000)
const TRIES = 'toris-island-tries'
/** 게임 파일을 받다 끊기면 쪽을 다시 연다. 이미 받은 것은 브라우저가 기억한다. 두 번까지만 한다. */
function reopen(error: unknown) {
  try {
    const tries = Number(sessionStorage.getItem(TRIES))
    sessionStorage.setItem(TRIES, String(tries + 1))
    if (tries < 2 && /import|preload/i.test(String(error))) return Boolean(setTimeout(() => location.reload(), 500 + tries * 1000))
    sessionStorage.removeItem(TRIES)
  } catch { /* 셀 수 없으면 다시 열지 않는다 */ }
  return false
}
// .then을 바로 이으면 Vite가 통째로 감싸서, 스타일 파일을 못 받은 것이 아래로 오지 않는다.
const game = () => import('./main.ts')
game().then(() => { wait.remove(); try { sessionStorage.removeItem(TRIES) } catch { /* 저장소를 못 쓴다 */ } }, (error) => {
  console.error(error)
  if (reopen(error)) return
  wait.className = 'failed'
  offer('섬을 불러오지 못했어요. 진행은 그대로 있어요. 인터넷 연결을 보고 다시 해 주세요.')
}).finally(() => clearTimeout(slow))
