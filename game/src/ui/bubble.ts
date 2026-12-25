import { h, replay, rich } from './dom.ts'
import { toriFace, type ToriMood } from './icons.ts'

/** 토리 얼굴의 가운데(px), 얼굴에서 옆으로 띄울 거리, 넘으면 안 되는 오른쪽 끝, 머리 위로 올릴 때 넘으면 안 되는 위쪽 끝. */
export type Spot = { x: number; y: number; gap?: number; limit?: number; top?: number }

/** 토리 말풍선. 자리를 주면 얼굴을 가리지 않게 그 옆에, 안 주면 화면 아래 정해진 자리에 얼굴과 함께 나옵니다. */
export function createBubble() {
  const face = h('span', { class: 'bubble-face' })
  const text = h('p')
  const el = h('div', { class: 'bubble', role: 'status', hidden: true }, face, text)
  let timer = 0
  return {
    el,
    say(words: string, options: { mood?: ToriMood; at?: Spot; /** 0이면 사라지지 않음 */ seconds?: number } = {}) {
      clearTimeout(timer)
      const { mood = 'calm', at, seconds = Math.max(4, words.length * 0.12) } = options
      face.replaceChildren(toriFace(mood, 56))
      text.replaceChildren(rich(words))
      el.classList.toggle('is-pinned', !!at)
      el.hidden = false
      this.move(at)
      replay(el, 'arrive')
      if (seconds) timer = window.setTimeout(() => (el.hidden = true), seconds * 1000)
    },
    /** 토리가 움직이면 화면 좌표(px)를 다시 알려 줍니다. */
    move(at?: Spot) {
      if (!at) return void (el.style.translate = '')
      const { x, y, gap = 0, limit = innerWidth, top = 0 } = at, long = el.offsetWidth, away = gap + 14
      // 오른쪽에 자리가 없으면 왼쪽으로, 휴대폰처럼 양쪽 다 좁으면 머리 위로 올립니다.
      const tight = x + away + long > limit - 8, left = tight && x - away - long > 8, above = tight && !left
      // 머리 위에 자리가 없으면(펼친 목표가 있으면) 발아래에 둡니다. 자리는 말풍선의 아래쪽 끝입니다.
      const over = y - gap * 1.6, low = over - el.offsetHeight < top ? y + gap * 1.6 + el.offsetHeight : over
      el.classList.toggle('is-above', above)
      el.classList.toggle('is-left', left)
      el.style.translate = `${Math.round(left ? x - away : Math.max(8, Math.min(x + away, limit - 8 - long)))}px ${Math.round(above ? low : y)}px`
    },
    hide() {
      clearTimeout(timer)
      el.hidden = true
    }
  }
}
