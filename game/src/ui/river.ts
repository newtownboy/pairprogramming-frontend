import { h, replay, say } from './dom.ts'
import { icon, toriFace, type IconName } from './icons.ts'

export type RiverValue = {
  name: string
  /** 표 위에 적는 말. 없으면 누가 타는지 적는다. */
  title?: string
  /** 토리가 아니면 그 친구의 얼굴 */
  face?: IconName
  /** sea[물길][칸]의 조개 수. 0이면 없음 */
  sea: number[][]
  /** 뗏목이 있는 칸. 떠나기 전이면 -1 */
  x: number
  y: number
  /** 지나온 칸의 물길. 칸 순서대로 */
  path: number[]
  got: number
  /** 이만큼 건지면 잘 탄 것 */
  need: number
  done?: boolean
  /** 견주어 볼 길. 지나온 칸의 색과 헷갈리지 않게 마름모와 점선으로 그린다. */
  other?: number[] | null
}

/** 칸의 아래쪽을 지나고 칸 사이에서만 꺾여서 조개 수를 가리지 않는다. */
function drawOther(lanes: number[], rows: number) {
  const at = lanes.map((lane, x) => [x + 0.5, lane + 0.84])
  const line = `<polyline points="${at.map(([x, y]) => `${x - 0.5},${y} ${x + 0.5},${y}`).join(' ')}"/>`
  const marks = at.map(([x, y]) => `<path d="M${x} ${y - 0.13}l.13 .13l-.13 .13l-.13 -.13z"/>`).join('')
  return `<svg viewBox="0 0 ${lanes.length} ${rows}"><g class="river-other-edge">${line}</g>${line}${marks}</svg>`
}

/** 해류를 타는 동안 보이는 물길. river()가 주는 표와 같은 모양이라, 코드의 [y][x]를 눈으로 짚어 볼 수 있습니다. */
export function createRiver() {
  const title = h('b'), total = h('strong'), goal = h('span', { class: 'river-need' })
  const cells = h('div', { class: 'river-cells', 'aria-hidden': 'true' }), raft = h('div', { class: 'river-raft' }), line = h('div', { class: 'river-other', 'aria-hidden': 'true', hidden: true })
  const el = h('section', { class: 'river', 'aria-label': '해류', hidden: true }, h('div', { class: 'river-head' }, title, icon('shell', 20), total, goal), h('div', { class: 'river-water' }, cells, line, raft))
  let drawn = '', who = '', shown = 0
  return {
    el,
    set(value: RiverValue | null) {
      const was = Boolean(el.hidden)
      el.hidden = !value
      if (!value) return
      const { name, title: words, face, sea, x, y, path, got, need, done, other } = value
      say(title, words ?? (done ? `${name}가 부두로 돌아왔어요` : `${name}가 해류를 타요`))
      say(total, got.toLocaleString('ko-KR'))
      say(goal, `/ ${need}`)
      el.classList.toggle('is-good', got >= need)
      const key = JSON.stringify(sea)
      // 같은 물길을 다시 타면 지나온 자리를 지운다.
      if (key !== drawn || path.length < shown) {
        drawn = key
        el.style.setProperty('--columns', String(sea[0].length))
        cells.replaceChildren(...sea.flat().map((shells) => h('i', { class: shells > 20 ? 'is-big' : shells ? 'is-small' : '' }, shells || null)))
      }
      shown = path.length
      path.forEach((lane, i) => cells.children[lane * sea[0].length + i]?.classList.add(sea[lane][i] ? 'is-got' : 'is-past'))
      line.hidden = !other
      if (other) line.innerHTML = drawOther(other, sea.length)
      if (who !== name) { who = name; raft.replaceChildren(face ? icon(face, 26) : toriFace('happy', 26)) }
      // 새로 탈 때는 앞의 자리에서 미끄러져 오지 않게 한다.
      raft.classList.toggle('is-still', was || x < 1)
      raft.style.setProperty('--x', String(x))
      raft.style.setProperty('--y', String(y))
      if (was) replay(el, 'arrive')
    }
  }
}
