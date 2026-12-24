// 수확 금액이 떠오르고 코인이 현황판으로 날아갑니다.
// 거둔 금액의 합과 land로 알린 금액의 합은 언제나 같습니다. 그림은 끊겨도 금액은 타이머로 꼭 알립니다.
export type Point = { x: number; y: number }
const GAP = 500, FLY = 720, MAX_COINS = 12
const COIN = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 3h10l5 6v7l-5 6H7l-5-6V9z" fill="#8A5A3C"/><path d="M7 2h10l5 6v6l-5 6H7l-5-6V8z" fill="#F0D9A0"/><path d="M12 6l4 5-4 5-4-5z" fill="#B9A48E"/></svg>'

export function createReward(still: () => boolean) {
  let coin = COIN
  const layer = (z: number) => {
    const d = document.createElement('div')
    d.style.cssText = `position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:${z}`
    d.setAttribute('aria-hidden', 'true')
    document.body.append(d)
    return d
  }
  const words = layer(9), coins = layer(11)
  let purse: () => Point | null = () => null
  let land: (amount: number) => void = () => {}
  let last = -Infinity, timer = 0
  let bundle: { amount: number; at: () => Point; rich: number } | null = null
  const flying = new Map<number, { amount: number; nodes: HTMLElement[] }>()

  const arrive = (id: number) => {
    const f = flying.get(id)
    if (!f) return
    flying.delete(id)
    clearTimeout(id)
    f.nodes.forEach((n) => n.remove())
    land(f.amount)
  }
  function label(amount: number, p: Point, rich: number, gold: boolean) {
    const d = document.createElement('div')
    d.textContent = `+${amount.toLocaleString('ko-KR')}`
    const px = gold ? 52 : Math.min(40, 24 + rich * 7)
    d.style.cssText = `position:absolute;left:${p.x}px;top:${p.y}px;translate:-50% -50%;font:400 ${px}px/1 'Bagel Fat One','IBM Plex Sans KR',sans-serif;color:${gold ? '#FFC82E' : '#FFFDF2'};-webkit-text-stroke:6px #0E2F38;paint-order:stroke fill;white-space:nowrap`
    while (words.childElementCount > 5) words.firstElementChild!.remove()
    words.append(d)
    const move = still()
      ? [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
      : [{ transform: 'translateY(14px) scale(.5)', opacity: 0 }, { transform: 'translateY(-12px) scale(1.18)', opacity: 1, offset: 0.16 }, { transform: 'translateY(-20px) scale(1)', opacity: 1, offset: 0.3 }, { transform: 'translateY(-46px) scale(1)', opacity: 1, offset: 0.75 }, { transform: 'translateY(-62px) scale(.96)', opacity: 0 }]
    d.animate(move, { duration: 1050, easing: 'ease-out' }).onfinish = () => d.remove()
  }
  function send(amount: number, from: Point, to: Point, rich: number, gold = false) {
    let busy = 0
    for (const f of flying.values()) busy += f.nodes.length
    const n = Math.min(MAX_COINS + (gold ? 6 : 0) - busy, 1 + Math.round(rich * 1.5))
    if (n < 1) return land(amount)
    const nodes = Array.from({ length: n }, (_, i) => {
      const d = document.createElement('div')
      d.innerHTML = gold ? COIN.replace('#8A5A3C', '#A8620A').replace('#F0D9A0', '#FFC82E').replace('#B9A48E', '#FFF7D6') : coin
      d.style.cssText = 'position:absolute;left:-11px;top:-11px;opacity:0'
      coins.append(d)
      const side = (i - (n - 1) / 2) * 34, hop = 70 + i * 12
      d.animate(Array.from({ length: 13 }, (_, k) => {
        const t = k / 12, e = t * t * (3 - 2 * t)
        const x = from.x + (to.x - from.x) * e * t + Math.sin(t * Math.PI) * side, y = from.y + (to.y - from.y) * e * t - Math.sin(Math.min(1, t * 1.5) * Math.PI) * hop
        return { transform: `translate(${x}px,${y}px) scaleX(${Math.cos(t * 9 + i)}) scale(${(gold ? 1.8 : 1.25) - t * 0.3})`, opacity: 1 }
      }), { duration: FLY, delay: i * 45, fill: 'forwards' })
      return d
    })
    const id = window.setTimeout(() => arrive(id), FLY)
    flying.set(id, { amount, nodes })
  }
  function flush() {
    clearTimeout(timer)
    timer = 0
    const b = bundle
    bundle = null
    if (!b) return
    last = performance.now()
    if (document.hidden) return land(b.amount)
    const from = b.at(), to = still() ? null : purse()
    label(b.amount, from, b.rich, false)
    if (to) send(b.amount, from, to, b.rich)
    else land(b.amount)
  }
  const settle = () => { flush(); for (const id of [...flying.keys()]) arrive(id) }
  const onHide = () => { if (document.hidden) settle() }
  document.addEventListener('visibilitychange', onHide)

  return {
    setPurse(find: () => Point | null) { purse = find },
    /** 섬의 돈 그림(24×24 SVG) */
    setCoin(drawing: string | null) { coin = drawing ?? COIN },
    onLand(callback: (amount: number) => void) { land = callback },
    /** 첫 수확은 바로, 이어지는 수확은 0.5초씩 묶어 보여 줍니다. */
    add(amount: number, at: () => Point, rich: number, gold = false) {
      if (!(amount > 0)) return
      if (document.hidden) return land(amount)
      if (still() || !purse()) { land(amount); if (gold || performance.now() - last > 160) { last = performance.now(); label(amount, at(), rich, gold) } return }
      if (gold) {
        // 황금 작물은 묶지 않고 바로 따로 보여 줍니다.
        const from = at()
        label(amount, from, rich, true)
        return send(amount, from, purse()!, rich, true)
      }
      bundle = { amount: (bundle?.amount ?? 0) + amount, at, rich: Math.max(rich, bundle?.rich ?? 0) }
      const wait = last + GAP - performance.now()
      if (wait <= 0) flush()
      else if (!timer) timer = window.setTimeout(flush, wait)
    },
    dispose() { settle(); document.removeEventListener('visibilitychange', onHide); words.remove(); coins.remove() }
  }
}
