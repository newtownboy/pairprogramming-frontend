import { h, replay, rich, say } from './dom.ts'
import { icon, toriFace } from './icons.ts'

export type GoalValue = {
  title: string
  detail?: string
  /** 작은 창에서도 처음부터 설명을 펼쳐 둡니다. 접는 것은 그대로 됩니다. */
  open?: boolean
  /** 0~1. 셀 수 있는 목표일 때만 */
  progress?: { now: number; need: number; unit?: string }
  /** 연 힌트들. 앞에서부터 1단계 */
  hints?: string[]
  /** 더 열 힌트가 있을 때만 단추를 보입니다. */
  moreHints?: boolean
  /** 막힌 것 같을 때 토리가 거는 말. steps는 지금까지 연 도움말, more면 더 열 것이 있습니다. */
  tip?: { say: string; steps: string[]; more: boolean }
}

export function createGoal(on: { hint?: () => void; tip?: () => void } = {}) {
  const title = h('h2', { tabindex: -1 })
  const detail = h('p', { class: 'goal-detail' })
  const meter = h('div', { class: 'meter', role: 'progressbar', 'aria-label': '목표까지' }, h('i'))
  const left = h('span', { class: 'goal-count' })
  const hints = h('ol', { class: 'hints', 'aria-live': 'polite' })
  const more = h('button', { class: 'btn btn-quiet small', type: 'button', title: '힌트', onclick: () => (open(true), on.hint?.()) }, icon('hint', 18), h('span', {}, '힌트'))
  // 작은 창에서는 제목 한 줄만 두고, 설명과 힌트는 이 단추로 펼칩니다.
  const unfold = h('button', { class: 'tool goal-more', type: 'button', onclick: () => open(!el.classList.contains('is-open')) }, h('i', { class: 'chevron', 'aria-hidden': 'true' }))
  function open(next: boolean) {
    el.classList.toggle('is-open', next)
    unfold.setAttribute('aria-expanded', String(next))
    unfold.title = next ? '목표 접기' : '목표 자세히'
    unfold.setAttribute('aria-label', unfold.title)
  }
  const words = h('p')
  const steps = h('ol', { class: 'hints', 'aria-live': 'polite' })
  const ask = h('button', { class: 'btn btn-dark small', type: 'button', onclick: () => on.tip?.() })
  const tip = h('div', { class: 'tip', hidden: true, tabindex: -1 }, h('div', { class: 'tip-face' }, toriFace('puzzled', 36)), words, steps, ask)
  let tipped = ''
  const el = h('section', { class: 'goal panel', 'aria-label': '다음 목표' }, h('div', { class: 'goal-head' }, icon('flag', 18), title, left, more, unfold), h('div', { class: 'goal-body' }, detail, meter, hints, tip))
  open(false)
  let shown = ''
  let was = ''

  return {
    el,
    set(value: GoalValue) {
      if (was !== value.title) {
        if (was) replay(el, 'arrive')
        open(Boolean(value.open))
      }
      was = value.title
      say(title, value.title)
      detail.replaceChildren(rich(value.detail ?? ''))
      detail.hidden = !value.detail
      const p = value.progress
      meter.hidden = left.hidden = !p
      if (p) {
        const now = Math.min(p.now, p.need)
        meter.setAttribute('aria-valuenow', String(Math.round((now / p.need) * 100)))
        ;(meter.firstChild as HTMLElement).style.width = `${(now / p.need) * 100}%`
        say(left, `${Math.floor(now).toLocaleString('ko-KR')} / ${p.need.toLocaleString('ko-KR')}${p.unit ?? ''}`)
      }
      const list = value.hints ?? []
      if (list.join('\n') !== shown) {
        shown = list.join('\n')
        hints.replaceChildren(...list.map((text) => h('li', {}, rich(text))))
      }
      hints.hidden = !list.length
      more.hidden = !value.moreHints
      say(more.lastChild as Element, list.length ? '다음 힌트' : '힌트')
      const next = JSON.stringify(value.tip ?? null)
      if (next === tipped) return
      const last = tipped && tipped !== 'null' ? (JSON.parse(tipped) as NonNullable<GoalValue['tip']>) : null
      tipped = next
      const hadFocus = document.activeElement === ask
      tip.hidden = !value.tip
      if (value.tip) {
        if (last?.say !== value.tip.say) {
          words.replaceChildren(rich(value.tip.say))
          replay(tip, 'arrive')
          open(true)
        }
        steps.replaceChildren(...value.tip.steps.map((text) => h('li', {}, rich(text))))
        steps.hidden = !value.tip.steps.length
        ask.hidden = !value.tip.more
        say(ask, value.tip.steps.length ? '더 물어보기' : '토리에게 물어보기')
        steps.lastElementChild?.scrollIntoView({ block: 'nearest' })
      }
      // 마지막 도움말을 열면 단추가 사라지므로, 초점을 잃지 않게 옮깁니다.
      if (hadFocus && ask.hidden) (value.tip ? tip : title).focus()
    }
  }
}
