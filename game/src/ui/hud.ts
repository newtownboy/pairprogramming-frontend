import { count, h, replay, say } from './dom.ts'
import { icon, type IconName } from './icons.ts'

export type HudValue = {
  /** 늘 보이는 자원. 첫 번째를 가장 크게 그립니다. */
  resources: { icon: IconName; name: string; amount: number }[]
  /** 분당 수확량. 아직 잴 수 없으면 null */
  perMinute: number | null
  /** 분당 숫자와 시세의 이름. 없으면 "분당 수확"과 "시세" */
  names?: { rate: string; prices: string }
  /** 시세 아래 한 줄 소식 */
  news?: { icon: IconName; text: string } | null
  /** 지금 일하는 로봇이 없으면 true. 숫자 대신 "쉬는 중"을 보입니다. */
  resting?: boolean
  /** 지난 분당 수확량. applied는 그때 새 코드를 적용했다는 뜻이고 깃발로 그립니다. */
  history?: { value: number; applied?: boolean }[]
  /** 적용 전후 비교. after가 null이면 재는 중 */
  compare?: { before: number; after: number | null } | null
  /** 지금 시세. low면 떨어졌다는 표시, high면 오른 값과 남은 초를 붙입니다. */
  prices?: { icon: IconName; name: string; /** 살 수도 팔 수도 없으면 null */ price: number | null; low?: boolean; high?: { left: number }; hint?: string }[]
}

export function createHud(on: { revert?: () => void } = {}) {
  const resources = h('ul', { class: 'resources', 'aria-label': '가진 것' })
  const rate = h('strong', { class: 'rate-number' }, '–')
  const rateName = h('span', { class: 'label' }, '분당 수확')
  /** 많으면 비싼 것 넷만 보이고, 누르면 모두 */
  const more = h('button', { class: 'price-more', type: 'button', onclick: () => { all = !all; drawPrices() } })
  let all = false
  let listed: NonNullable<HudValue['prices']> = []
  function drawPrices() {
    const long = listed.length > 8
    const few = long && !all ? [...listed].sort((a, b) => (b.price ?? 0) - (a.price ?? 0)).slice(0, 4) : listed
    more.textContent = all ? '접기' : `모두 ${listed.length}`
    more.setAttribute('aria-expanded', String(all))
    prices.replaceChildren(...few.map((p) => price(p)), ...(long ? [h('li', {}, more)] : []))
  }
  const news = h('p', { class: 'news', hidden: true })
  const chart = h('div', { class: 'trend' })
  const compare = h('div', { class: 'compare', role: 'status', hidden: true })
  const prices = h('ul', { class: 'prices', 'aria-label': '시세', hidden: true })
  // 작은 창에서만 보입니다. 오른 것 하나만 보이고 누르면 시세가 모두 펼쳐집니다.
  const market = h('button', { class: 'market', type: 'button', 'aria-expanded': 'false', hidden: true, onclick: () => market.setAttribute('aria-expanded', String(el.classList.toggle('is-market-open'))) })
  const el = h(
    'section',
    { class: 'hud panel', 'aria-label': '섬 현황' },
    h('div', { class: 'hud-main' }, resources, h('div', { class: 'rate' }, rateName, rate), chart, market),
    prices,
    news,
    compare
  )
  const slots: { name: string; number: HTMLElement; amount: number; gained: number; popped: number }[] = []
  let compared = ''
  let drawn = ''
  let priced = ''
  let told = ''

  /** 들어온 만큼 "+30"이 튀어 오릅니다. 잦으면 모아서 0.7초에 한 번만 보여 줍니다. */
  function pop(i: number, change: number) {
    const slot = slots[i]
    slot.gained += change
    const now = performance.now()
    if (Math.round(slot.gained) === 0 || now - slot.popped < 700) return
    const up = slot.gained > 0
    const row = resources.children[i]
    row.querySelector('.gain')?.remove()
    const gain = h('i', { class: `gain ${up ? '' : 'is-spent'}`, 'aria-hidden': 'true' }, `${up ? '+' : '−'}${count(Math.abs(slot.gained))}`)
    gain.addEventListener('animationend', () => gain.remove())
    row.append(gain)
    slot.gained = 0
    slot.popped = now
  }

  return {
    el,
    /** 코인이 날아올 자리. 화면 px이고 코인 그림의 가운데입니다. */
    coinAt() {
      const box = (resources.querySelector('.icon') ?? el).getBoundingClientRect()
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    },
    /** 코인이 닿은 순간 숫자가 톡 튑니다. */
    land() {
      // 코인은 잦아서, 튀는 중이면 그대로 두고 끝나면 다시 튈 수 있게 표시를 뗍니다.
      const row = resources.firstElementChild
      if (!row || row.classList.contains('is-up')) return
      row.classList.add('is-up')
      setTimeout(() => row.classList.remove('is-up'), 320)
    },
    set(value: HudValue) {
      value.resources.forEach((item, i) => {
        if (slots[i]?.name !== item.name) {
          const number = h('b')
          const row = h('li', { title: item.name }, icon(item.icon, i ? 20 : 28), h('span', { class: 'sr' }, item.name), number)
          if (resources.children[i]) resources.children[i].replaceWith(row)
          else resources.append(row)
          slots[i] = { name: item.name, number, amount: item.amount, gained: 0, popped: 0 }
        }
        pop(i, item.amount - slots[i].amount)
        slots[i].amount = item.amount
        say(slots[i].number, count(item.amount))
      })
      while (resources.children.length > value.resources.length) resources.lastChild!.remove()
      slots.length = value.resources.length

      const resting = Boolean(value.resting) && value.perMinute !== null
      say(rate, value.perMinute === null ? '–' : resting ? '쉬는 중' : count(value.perMinute))
      rate.classList.toggle('is-resting', resting)
      const { rate: rateText = '분당 수확', prices: pricesText = '시세' } = value.names ?? {}
      say(rateName, rateText)
      prices.setAttribute('aria-label', pricesText)
      const heard = JSON.stringify(value.news ?? null)
      if (heard !== told) {
        told = heard
        news.replaceChildren(...(value.news ? [icon(value.news.icon, 18), h('span', {}, value.news.text)] : []))
      }
      news.hidden = !value.news
      const now = JSON.stringify([pricesText, value.prices ?? []])
      if (now !== priced) {
        priced = now
        market.replaceChildren(...summary(value.prices ?? [], pricesText))
        market.classList.toggle('is-high', Boolean(value.prices?.some((p) => p.high)))
        listed = value.prices ?? []
        const held = document.activeElement === more
        drawPrices()
        if (held) more.focus()
      }
      prices.hidden = market.hidden = !value.prices?.length

      const history = value.history ?? []
      const key = JSON.stringify(history)
      if (key !== drawn) {
        drawn = key
        chart.innerHTML = history.length > 1 ? trend(history) : ''
      }
      chart.hidden = history.length < 2

      const next = JSON.stringify(value.compare ?? null)
      if (next === compared) return
      compared = next
      compare.hidden = !value.compare
      if (!value.compare) return
      const { before, after } = value.compare
      const state = after === null ? 'wait' : after > before * 1.03 ? 'good' : after < before * 0.97 ? 'bad' : 'same'
      compare.className = `compare is-${state}`
      compare.replaceChildren(
        ...(after === null
          ? [icon('clock', 18), h('span', {}, `새 코드로 재는 중 (전에는 분당 ${count(before)})`)]
          : [
              icon(state === 'good' ? 'up' : state === 'bad' ? 'down' : 'clock', 18),
              h('span', {}, '분당 ', h('span', { class: 'old' }, count(before)), ' → ', h('b', {}, count(after))),
              h('span', { class: 'verdict' }, verdict(before, after, state)),
              state === 'bad' && on.revert ? h('button', { class: 'btn btn-quiet small', type: 'button', onclick: on.revert }, '전 코드로') : ''
            ])
      )
      replay(compare, 'arrive')
      if (state === 'good') replay(rate, 'is-record')
    }
  }
}

function price(p: NonNullable<HudValue['prices']>[number]) {
  const mark = p.high ? 'up' : p.low ? 'down' : null
  return h(
    'li', { class: p.high ? 'is-high' : p.low ? 'is-low' : '', title: p.hint ?? null },
    icon(p.icon, 18), p.name, h('b', {}, p.price === null ? '–' : count(p.price)), mark && icon(mark, 12), mark && h('span', { class: 'sr' }, p.high ? '오름' : '떨어짐'),
    p.high && h('span', { class: 'time-left' }, `${Math.max(0, Math.ceil(p.high.left))}초`)
  )
}

/** 접은 시세: 오른 것이 있으면 그것, 없으면 떨어진 개수 */
function summary(all: NonNullable<HudValue['prices']>, name: string) {
  const high = all.find((p) => p.high), low = all.filter((p) => p.low).length
  const body = high
    ? [icon(high.icon, 18), h('span', { class: 'sr' }, `${name}, ${high.name} 오름`), h('b', {}, count(high.price ?? 0)), icon('up', 12), h('span', { class: 'time-left' }, `${Math.max(0, Math.ceil(high.high!.left))}초`)]
    : [name, low ? h('span', { class: 'fell' }, icon('down', 12), h('span', { class: 'sr' }, '떨어진 것'), String(low)) : '']
  return [...body, h('i', { class: 'chevron', 'aria-hidden': 'true' })]
}

function verdict(before: number, after: number, state: string) {
  if (state === 'same') return '거의 같아요'
  if (state === 'bad') return '전 코드가 더 빨랐어요'
  if (before <= 0) return '일하기 시작했어요'
  const times = after / before
  return times >= 1.5 ? `${times.toFixed(1).replace('.0', '')}배 빨라졌어요` : `${count(after - before)} 늘었어요`
}

/** 지난 수확량을 계단 언덕으로 그리고, 코드를 바꾼 자리에 깃발을 꽂습니다. */
function trend(points: { value: number; applied?: boolean }[]) {
  const w = 132, high = 44, top = 14
  const most = Math.max(...points.map((p) => p.value), 1)
  const step = w / Math.max(points.length - 1, 1)
  const at = points.map((p, i) => [+(i * step).toFixed(1), +(high - 2 - (p.value / most) * (high - top - 2)).toFixed(1)])
  const path = at.map(([x, y]) => `${x} ${y}`).join('L')
  const flags = points
    .map((p, i) => (p.applied ? `<path class="pole" d="M${at[i][0]} ${high}V${at[i][1] - 11}"/><path class="cloth" d="M${at[i][0]} ${at[i][1] - 12}l9 3.500-9 3.500z"/>` : ''))
    .join('')
  return `<svg viewBox="0 0 ${w + 10} ${high}" width="${w + 10}" height="${high}" role="img" aria-label="분당 수확 변화. 깃발은 코드를 바꾼 때"><path class="hill" d="M0 ${high}L${path}L${w} ${high}z"/><path class="ridge" d="M${path}"/>${flags}</svg>`
}
