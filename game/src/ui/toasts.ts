import { h, rich } from './dom.ts'
import { icon, type IconName } from './icons.ts'

/** 잠깐 보이고 사라지는 알림. 한꺼번에 3개까지만 쌓습니다. */
export function createToasts() {
  const el = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' })
  return {
    el,
    show(text: string, options: { icon?: IconName; kind?: 'plain' | 'good' | 'record' | 'bad'; seconds?: number; /** 누르면 알림도 사라집니다. */ action?: { name: string; act: () => void } } = {}) {
      const { kind = 'plain', action, seconds = action ? 12 : 4 } = options
      const picture = options.icon ?? (kind === 'record' ? 'flag' : kind === 'bad' ? 'alert' : null)
      const button = action && h('button', { class: 'btn small', type: 'button', onclick: () => (toast.remove(), action.act()) }, action.name)
      const toast: HTMLElement = h('p', { class: `toast is-${kind}` }, kind === 'record' && h('i', { class: 'bunting', 'aria-hidden': 'true' }), picture && icon(picture, 24), h('span', {}, rich(text.replace(/분당 [\d,]+( → [\d,]+)?/g, (numbers) => numbers.replaceAll(' ', '\u00a0')))), button)
      el.append(toast)
      while (el.children.length > 3) el.firstChild!.remove()
      setTimeout(() => {
        toast.classList.add('leave')
        setTimeout(() => toast.remove(), 160)
      }, seconds * 1000)
    }
  }
}
