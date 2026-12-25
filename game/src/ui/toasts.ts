import { h, rich } from './dom.ts'
import { icon, type IconName } from './icons.ts'

type Options = { icon?: IconName; kind?: 'plain' | 'good' | 'record' | 'bad'; seconds?: number; /** 누르면 알림도 사라집니다. */ action?: { name: string; act: () => void } }

/** 잠깐 보이고 사라지는 알림. 한꺼번에 3개까지만 쌓고, 단추가 있는 것은 앞의 것이 사라진 뒤에 차례로 냅니다. */
export function createToasts() {
  const el = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' })
  /** 단추가 있는 알림. 맨 앞이 지금 보이는 것입니다. */
  const line: { text: string; options: Options }[] = []
  const next = () => { line.shift(); if (line.length) draw(line[0].text, line[0].options, next) }

  function draw(text: string, options: Options, gone = () => {}) {
    const { kind = 'plain', action, seconds = action ? 12 : 4 } = options
    const picture = options.icon ?? (kind === 'record' ? 'flag' : kind === 'bad' ? 'alert' : null)
    let left = false
    const leave = () => { if (left) return; left = true; toast.remove(); clearTimeout(timer); gone() }
    const button = action && h('button', { class: 'btn small', type: 'button', onclick: () => (leave(), action.act()) }, action.name)
    const toast: HTMLElement = h('p', { class: `toast is-${kind}` }, kind === 'record' && h('i', { class: 'bunting', 'aria-hidden': 'true' }), picture && icon(picture, 24), h('span', {}, rich(text.replace(/분당 [\d,]+( → [\d,]+)?/g, (numbers) => numbers.replaceAll(' ', '\u00a0')))), button)
    el.append(toast)
    // 단추가 있는 것은 누를 때까지 남겨 두고 다른 것부터 치웁니다.
    while (el.children.length > 3) ([...el.children].find((each) => each !== toast && !each.querySelector('button')) ?? el.firstElementChild!).remove()
    const timer = setTimeout(() => {
      toast.classList.add('leave')
      setTimeout(leave, 160)
    }, seconds * 1000)
  }

  return {
    el,
    show(text: string, options: Options = {}) {
      // 문제가 생겼다는 알림은 기다리지 않습니다.
      if (!options.action || options.kind === 'bad') return draw(text, options)
      if (line.push({ text, options }) === 1) draw(text, options, next)
    }
  }
}
