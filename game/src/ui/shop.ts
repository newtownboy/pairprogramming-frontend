import { count, h, replay, rich, say } from './dom.ts'
import { icon, type IconName } from './icons.ts'

export type ShopItem = {
  id: string
  icon: IconName
  name: string
  /** 사면 무엇이 달라지는지 한 줄 */
  effect: string
  price: { icon: IconName; name: string; need: number; have: number }[]
  isNew?: boolean
  /** 지금 목표에 필요한 물건. 맨 앞에 깃발과 함께 보입니다. */
  wanted?: boolean
  /** 카드 위 띠의 색. 명령 sea, 밭 soil, 작물·꾸미기 leaf, 큰 목표 coral */
  tone?: 'sea' | 'soil' | 'leaf' | 'coral'
}

/** ui.css의 .shop-list 폭과 같은 값 */
const CARD_MIN = 116
const CARD_GAP = 10

export function createShop(on: { buy: (id: string) => void; travel?: () => void }) {
  const list = h('ul', { class: 'shop-list' })
  const all = h('button', { class: 'btn btn-quiet small', type: 'button', 'aria-expanded': 'false', onclick: () => toggle() })
  const travel = h('button', { class: 'btn btn-quiet small', type: 'button', hidden: true, onclick: () => on.travel?.() }, icon('boat', 20), h('span'))
  let first = true
  const ready = h('span', { class: 'shop-ready', role: 'status' })
  const sign = h('div', { class: 'shop-sign' }, h('h2', {}, '업그레이드'), ready)
  const el = h('section', { class: 'shop', 'aria-label': '업그레이드' }, h('div', { class: 'shop-head' }, sign, all, travel), list)
  const rows = new Map<string, ReturnType<typeof row>>()
  let open = false
  let total = 0

  // 카드가 잘려 보이지 않게 들어갈 만큼만 보여 줍니다. 가장 큰 목표인 마지막 카드는 늘 남기고, 나머지는 '모두 보기'에 있습니다.
  function trim() {
    const room = Math.max(2, Math.floor((list.clientWidth + CARD_GAP) / (CARD_MIN + CARD_GAP)))
    const cards = [...list.children]
    cards.forEach((li, i) => li.classList.toggle('is-over', cards.length > room && i >= room - 1 && i < cards.length - 1))
  }
  new ResizeObserver(trim).observe(list)

  function toggle(next = !open) {
    open = next
    el.classList.toggle('is-open', open)
    all.setAttribute('aria-expanded', String(open))
    say(all, open ? '접기' : `모두 보기 ${total}`)
  }
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) {
      toggle(false)
      all.focus()
    }
  })

  function row(item: ShopItem) {
    const lack = h('span', { class: 'lack' })
    const cost = h('span', { class: 'cost' })
    const tag = h('span', { class: 'badge' }, '새것')
    const flag = h('span', { class: 'badge is-wanted' }, icon('flag', 12), '목표')
    const effect = h('span', { class: 'tag-effect' })
    const fill = h('i')
    const button = h(
      'button',
      { class: `tag tone-${item.tone ?? 'sea'}`, type: 'button', onclick: () => button.getAttribute('aria-disabled') !== 'true' && on.buy(item.id) },
      h('span', { class: 'tag-icon' }, icon(item.icon, 44)),
      h('span', { class: 'tag-name' }, item.name, flag, tag),
      effect,
      cost,
      lack,
      h('span', { class: 'tag-fill' }, fill)
    )
    return { li: h('li', {}, button), button, lack, cost, tag, flag, effect, fill, look: '', told: '' }
  }

  // 고르는 중에 자리가 바뀌면 엉뚱한 것을 사게 됩니다. 마우스나 초점이 안에 있으면 순서를 그대로 둡니다.
  function arrange(items: ShopItem[]) {
    const affordable = (item: ShopItem) => item.price.every((p) => p.have >= p.need)
    if (!list.matches(':hover, :focus-within')) {
      const rank = (item: ShopItem) => item.wanted ? 0 : affordable(item) ? 1 : 2
      return [...items].sort((a, b) => rank(a) - rank(b))
    }
    const order = [...rows.keys()].sort((a, b) => place(a) - place(b))
    const rank = (item: ShopItem) => (order.includes(item.id) ? order.indexOf(item.id) : order.length)
    return [...items].sort((a, b) => rank(a) - rank(b))
  }
  const place = (id: string) => [...list.children].indexOf(rows.get(id)!.li)

  return {
    el,
    /** 배로 갈 수 있는 섬의 이름. 없으면 단추를 숨깁니다. */
    setTravel(name: string | null) {
      travel.hidden = !name
      if (name) say(travel.lastChild as Element, `${name}으로`)
      el.hidden = total === 0 && !name
    },
    /** 목표에 필요한 것을 맨 앞에, 살 수 있는 것을 그다음에 크게, 모자란 것을 뒤에 작게 그립니다. */
    set(given: ShopItem[]) {
      const items = arrange(given)
      total = items.length
      const seen = new Set(items.map((item) => item.id))
      for (const [id, old] of rows) {
        if (seen.has(id)) continue
        const hadFocus = old.li.contains(document.activeElement)
        const near = (old.li.nextElementSibling ?? old.li.previousElementSibling)?.querySelector('button')
        old.li.remove()
        rows.delete(id)
        if (hadFocus) (near ?? all).focus()
      }
      let can = 0
      items.forEach((item, i) => {
        const r = rows.get(item.id) ?? row(item)
        rows.set(item.id, r)
        if (list.children[i] !== r.li) list.insertBefore(r.li, list.children[i] ?? null)
        const short = item.price.filter((p) => p.have < p.need)
        const poor = short.length > 0
        if (!poor) can++
        // 방금 살 수 있게 된 순간에만 카드가 솟아오릅니다.
        if (!first && !poor && (r.li.classList.contains('is-poor') || !r.look)) replay(r.li, 'just-can')
        r.li.classList.toggle('is-poor', poor)
        r.button.setAttribute('aria-disabled', String(poor))
        r.tag.hidden = !item.isNew
        r.flag.hidden = !item.wanted
        if (r.told !== item.effect) r.effect.replaceChildren(rich(r.told = item.effect))
        r.fill.style.width = `${Math.min(...item.price.map((p) => Math.min(1, p.have / p.need)), 1) * 100}%`
        const look = JSON.stringify(item.price.map((p) => [p.name, p.need]))
        if (look !== r.look) {
          r.look = look
          r.cost.replaceChildren(...item.price.map((p) => h('span', {}, icon(p.icon, 18), h('span', { class: 'sr' }, p.name), h('b', {}, count(p.need)))))
        }
        const lack = short.map((p) => `${p.name} ${count(Math.ceil(p.need - p.have))}`).join(', ')
        if (r.lack.dataset.text !== lack) {
          r.lack.dataset.text = lack
          r.lack.replaceChildren(...(poor ? [icon('lock', 13), ...short.flatMap((p) => [icon(p.icon, 14), h('span', { class: 'sr' }, p.name), count(Math.ceil(p.need - p.have))]), ' 더'] : []))
        }
      })
      if (total) first = false
      trim()
      el.hidden = total === 0 && travel.hidden
      sign.hidden = all.hidden = total === 0
      say(ready, can ? `${can}개 살 수 있어요` : '모으는 중')
      ready.classList.toggle('is-good', can > 0)
      toggle(open)
    }
  }
}
