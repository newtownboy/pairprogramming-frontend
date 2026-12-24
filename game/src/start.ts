// 섬 모델과 게임을 읽는 동안 기다리는 글을 보여 주고, 읽지 못하거나 오래 걸리면 다시 할 길을 준다.
const wait = document.getElementById('wait')!
function offer(text: string) {
  const again = document.createElement('button')
  again.textContent = '다시 하기'
  again.onclick = () => location.reload()
  wait.replaceChildren(text, again)
}
const slow = setTimeout(() => offer('섬을 불러오는 데 오래 걸리고 있어요. 진행은 그대로 있어요. 조금 더 기다리거나 다시 해 주세요.'), 10000)
import('./main.ts').then(() => wait.remove(), (error) => {
  console.error(error)
  wait.className = 'failed'
  offer('섬을 불러오지 못했어요. 진행은 그대로 있어요. 인터넷 연결을 보고 다시 해 주세요.')
}).finally(() => clearTimeout(slow))
