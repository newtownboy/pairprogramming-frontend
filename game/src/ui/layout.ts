import { h } from './dom.ts'

export type Clear = { left: number; top: number; right: number; bottom: number }
type Box = { left: number; top: number; right: number; bottom: number }

/** ui.css의 @media와 같은 조건입니다. 바꾸면 두 곳을 함께 바꿉니다. */
const STACK = matchMedia('(max-width: 560px), (max-width: 760px) and (min-height: 561px)')
const LOW = matchMedia('(min-width: 561px) and (max-height: 560px)')

/** 부품들 사이에서 섬(가로가 1.2배 넓은 타원)이 가장 크게 들어갈 자리. 조금 나은 자리로는 옮기지 않습니다. */
function widest(w: number, high: number, parts: Box[], before: { x: number; y: number } | null) {
  const wide = 1.2, edge = 14
  const room = (x: number, y: number) => {
    let size = Math.min((x - edge) / wide, (w - edge - x) / wide, y - edge, high - edge - y)
    for (const part of parts) size = Math.min(size, Math.hypot(Math.max(part.left - x, x - part.right, 0) / wide, Math.max(part.top - y, y - part.bottom, 0)))
    return size
  }
  let best = before ? { ...before, size: room(before.x, before.y) * 1.12 } : { x: w / 2, y: high / 2, size: 0 }
  for (let y = 100; y < high - 60; y += 24) for (let x = 100; x < w - 60; x += 24) {
    const size = room(x, y)
    if (size > best.size) best = { x, y, size }
  }
  const size = Math.max(110, room(best.x, best.y))
  return { x: best.x, y: best.y, clear: { left: best.x - size * wide, top: best.y - size, right: w - best.x - size * wide, bottom: high - best.y - size } }
}

/** 부품을 섬 위에 놓고, 섬이 보일 빈자리를 알려 줍니다. */
export function createLayout(parts: { hud: HTMLElement; goal: HTMLElement; shop: HTMLElement; code: HTMLElement; guide: HTMLElement; letter: HTMLElement; envelope: HTMLElement; bubble: HTMLElement; welcome: HTMLElement; settings: HTMLElement; toasts: HTMLElement; river?: HTMLElement }) {
  const left = h('div', { class: 'left' }, h('div', { class: 'left-top' }, parts.hud, parts.goal, parts.envelope), h('div', { class: 'left-bottom' }, parts.bubble, parts.river ?? '', parts.shop))
  const desk = h('div', { class: 'desk' }, parts.code, parts.guide, parts.letter)
  const el = h('div', { class: 'ui' }, left, desk, parts.toasts, parts.welcome, parts.settings)
  const listeners = new Set<(clear: Clear) => void>()
  let was = ''
  let spot: { x: number; y: number } | null = null
  let from = ''
  let tried = ''
  let last: Clear | null = null

  function measure(): Clear {
    const w = innerWidth, high = innerHeight
    if (!parts.welcome.hidden && parts.welcome.classList.contains('is-start')) return { left: w > 760 ? w * 0.3 : 0, top: w > 760 ? 0 : high * 0.35, right: 0, bottom: 0 }
    const box = (part: HTMLElement) => (part.hidden ? null : part.getBoundingClientRect())
    const code = box(parts.code)
    const top = box(parts.hud)?.bottom ?? 0
    const shop = box(parts.shop)?.top ?? high
    // 낮은 창은 코드가 오른쪽 절반에 서고, 섬은 왼쪽 위아래 부품 사이에 놓입니다. 펼친 공방과 목표는 섬 위를 덮습니다.
    if (LOW.matches) return { left: 0, top: Math.min(Math.max(top, box(parts.goal)?.bottom ?? 0), 104), right: code && !parts.code.classList.contains('is-folded') ? w - code.left : 0, bottom: parts.shop.hidden ? 0 : 48 }
    // 휴대폰은 자리가 좁아 목표의 첫 줄까지만 비웁니다.
    if (STACK.matches) return { left: 0, top: Math.max(top, Math.min(box(parts.goal)?.bottom ?? 0, top + 56)), right: 0, bottom: high - Math.min(shop, code?.top ?? high) }
    const drawer = box(parts.guide) ?? box(parts.letter)
    const edge = Math.min(code && !parts.code.classList.contains('is-folded') ? code.left : w, drawer?.left ?? w)
    // 비교 줄이 뜨거나 글이 한 줄 늘 때마다 섬이 들썩이지 않게 48px씩만 바꾸고, 힌트를 다 펼쳐도 섬이 찌그러지지 않게 높이의 1/4에서 멈춥니다.
    const low = Math.max(top, box(parts.goal)?.bottom ?? 0)
    const room = Math.min(Math.max(92, 92 + Math.ceil((low - 100) / 48) * 48), Math.max(140, high / 4))
    return { left: 0, top: room, right: w - edge, bottom: shop < high ? 196 : 0 }
  }
  /** 넓은 창에서는 코드 칸 아래처럼 빈 곳까지 써서 섬을 크게 놓습니다. */
  function settle(clear: Clear): Clear {
    if (STACK.matches || LOW.matches || parts.welcome.classList.contains('is-start') && !parts.welcome.hidden) return clear
    const size = `${innerWidth} ${innerHeight}`
    // 해류를 타는 동안 업그레이드 카드가 접혔다 펴져도 섬은 제자리에 둡니다.
    if (parts.river && !parts.river.hidden && last && size === from) return last
    const boxes: Box[] = []
    // 글이 한 줄 늘 때마다 섬이 움직이지 않게 48px씩만 바꾸고, 힌트를 다 펼쳐도 높이의 1/4까지만 비킵니다.
    const add = (part: HTMLElement, most = innerHeight) => {
      const { left, top, right, bottom } = part.getBoundingClientRect()
      if (!part.hidden && right > left) boxes.push({ left: Math.floor(left / 24) * 24, top: Math.floor(top), right: Math.ceil(right / 24) * 24, bottom: Math.min(top + Math.ceil((bottom - top) / 48) * 48, top + most) })
    }
    for (const part of [parts.code, parts.guide, parts.letter, parts.shop, parts.hud]) add(part)
    add(parts.goal, Math.max(120, innerHeight / 4))
    if (size !== from) spot = null
    from = size
    const drawn = JSON.stringify([size, boxes])
    if (drawn === tried && last) return last
    tried = drawn
    const found = widest(innerWidth, innerHeight, boxes, spot)
    spot = found
    return (last = found.clear)
  }
  /** 바뀐 것만 그 값을 쓰는 부품에 적습니다. 위에서 적으면 아래의 모든 부품을 다시 계산합니다. */
  const wrote: Record<string, number> = {}
  function write(name: string, value: number, ...targets: HTMLElement[]) {
    if (wrote[name] === value) return
    wrote[name] = value
    for (const target of targets) target.style.setProperty(name, `${value}px`)
  }
  function tell() {
    // 알림은 급한 주문 단추까지 피해서 그 아래에 뜹니다.
    const below = Math.max(...[parts.hud, parts.goal, parts.envelope].map((part) => part.getBoundingClientRect().bottom)), bar = parts.code.offsetHeight
    write('--bar', bar, left)
    const clear = measure()
    const place = settle(clear)
    write('--below', below, parts.toasts)
    const key = JSON.stringify([clear, place])
    if (key === was) return
    was = key
    write('--clear-right', clear.right, left, parts.toasts)
    for (const listener of listeners) listener(place)
  }
  const sizes = new ResizeObserver(tell)
  for (const part of [el, parts.hud, parts.goal, parts.envelope, parts.shop, parts.code, parts.guide, parts.letter, parts.welcome]) sizes.observe(part)
  let waiting = 0
  const seen = new MutationObserver(() => { waiting ||= requestAnimationFrame(() => { waiting = 0; tell() }) })
  for (const part of [parts.welcome, parts.envelope, parts.shop, parts.code, parts.guide, parts.letter]) seen.observe(part, { attributes: true, attributeFilter: ['hidden', 'class'] })
  addEventListener('resize', tell)

  return {
    el,
    /** 바뀔 때마다 네 방향의 여백(px)을 줍니다. 등록하면 바로 한 번 부릅니다. */
    onClear(listener: (clear: Clear) => void) {
      listeners.add(listener)
      listener(settle(measure()))
    }
  }
}
