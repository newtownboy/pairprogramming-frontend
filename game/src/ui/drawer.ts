import { h } from './dom.ts'
import { icon } from './icons.ts'

/** 코드 칸 아래에 붙는 서랍. 섬을 가리지 않고, 코드를 보면서 읽을 수 있고, Esc로 닫으면 열기 전 자리로 돌아갑니다. */
export function createDrawer(kind: string, label: string, onClose?: () => void) {
  const body = h('div', { class: 'drawer-body' })
  const title = h('h2', { tabindex: '-1' }, label)
  const head = h('div', { class: 'drawer-head' }, title, h('button', { class: 'tool', type: 'button', 'aria-label': `${label} 닫기`, title: '닫기 (Esc)', onclick: () => close() }, icon('close', 20)))
  const el = h('aside', { class: `${kind} drawer panel`, 'aria-label': label, hidden: true }, head, body)
  let from: HTMLElement | null = null

  function open() {
    if (!el.hidden) return
    from = document.activeElement as HTMLElement | null
    el.dispatchEvent(new CustomEvent('drawer-open', { bubbles: true }))
    el.hidden = false
    title.focus({ preventScroll: true })
  }
  function close(giveFocusBack = true) {
    if (el.hidden) return
    const inside = el.contains(document.activeElement)
    el.hidden = true
    if (giveFocusBack && inside) from?.focus()
    onClose?.()
  }
  el.addEventListener('keydown', (e) => e.key === 'Escape' && close())
  // 다른 서랍이 열리면 자리를 비켜 줍니다.
  document.addEventListener('drawer-open', (e) => e.target !== el && close(false))
  return { el, body, title, head, open, close, toggle: () => (el.hidden ? open() : close()) }
}
