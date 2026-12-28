import { ISLANDS } from '../engine/islands.ts'
import { wanted } from '../engine/wanted.ts'
import type { FarmStatus } from '../engine/world.ts'
import type { Status } from './messages.ts'
import type { IslandEvent } from './shared/island.ts'

const MINUTE = 60000
/** 첫 섬의 형편 */
type Any = Pick<Status, 'time' | 'owned' | 'robots' | 'goal' | 'shop'>
type Farm = Any & Pick<FarmStatus, 'prices' | 'fullPrices'>
/** 새 코드가 제 할 일을 보여 줄 때까지 기다리는 시간 */
const SETTLE = 40000
/** 한 도움말을 치운 뒤 다음 도움말까지 */
const REST = 60000
/** 목표에 필요한 것을 살 수 있는데도 안 사면, 이만큼 뒤에 한 번 말한다. */
const UNBOUGHT = 2 * MINUTE
/** 같은 도움말을 다시 꺼내기까지 */
const AGAIN = 6 * MINUTE

/**
 * 토리가 같은 일로 자꾸 막히는지 지켜본다. 돌려주는 id의 글은 첫 섬이면 content/hints.ts의 SITUATIONS, 갈림길 섬이면 content/town.ts의 TOWN_SITUATIONS에 있다.
 * 새 코드를 넣으면 도움말을 치우고 처음부터 다시 본다. 고쳤는데도 옛일로 말을 걸면 안 되기 때문이다.
 */
export class Coach {
  /** 지금 꺼낸 도움말 */
  tip: string | null = null
  private tipAt = 0
  private events: IslandEvent[] = []
  private since = 0
  private restUntil = 0
  private told = new Map<string, number>()
  private doneSince: number[] = []
  /** 이미 익은 칸만 골라 다니는 코드인지 */
  private picks = false
  /** 친구마다 값을 보고 심는 코드인지 */
  private asks: boolean[] = []
  /** 최근 1분에 값을 보고 심은 것. cheap: 그때 훨씬 비싼 작물이 따로 있었다. */
  private planted: { at: number; cheap: boolean }[] = []
  private spot: Record<number, string> = {}
  private meets: number[] = []
  private grown: { at: number; x: number; y: number } | null = null
  private size = { x: 0, y: 0 }
  private widenedAt = -Infinity
  /** 많이 판 작물의 값이 크게 떨어졌을 때 그 까닭. crowded면 섞어 심을 씨앗부터 사야 한다. */
  private drop: 'crowded' | 'cheap' | undefined
  private seedAt = 0
  private seeds = 0
  /** 갈림길 섬에서 마지막으로 소포를 건네거나 해류를 탄 때 */
  private earnedAt = 0
  private errors = { line: -1, times: 0 }
  /** 지금 목표에 필요한 것을 살 수 있게 된 때. 목표마다 한 번만 말한다. */
  private buyable = { goal: -1, at: 0, told: false }

  /** 새 코드를 넣었다. */
  applied(time: number, codes: (string | null | undefined)[] = []) {
    this.picks = codes.some((each) => each?.includes('ripe_list'))
    this.asks = codes.map((each) => Boolean(each?.includes('prices(')))
    this.planted = []
    this.events = []
    this.meets = []
    this.doneSince = []
    this.since = time
    if (this.tip) this.restUntil = time + REST
    this.tip = null
  }

  /** 오류가 났다. 같은 줄에서 이어서 세 번이면 말을 건다. */
  failed(line: number | null, time: number) {
    this.errors = line !== null && line === this.errors.line ? { line, times: this.errors.times + 1 } : { line: line ?? -1, times: 1 }
    if (this.errors.times >= 3) this.tell('sameError', time)
  }

  tell(id: string, time: number) {
    // 코드가 아니라 값 때문에 덜 버는 것일 수 있다. 전 코드로 돌아가라고 하기 전에 까닭을 말한다.
    if (id === 'slower' && this.drop) id = this.drop
    if (this.tip || time < (this.told.get(id) ?? -AGAIN) + AGAIN) return
    this.tip = id
    this.tipAt = time
    this.told.set(id, time)
  }

  /** 첫 섬에서 있었던 일 */
  hear(events: IslandEvent[], status: Farm, width: number, height: number) {
    const { time } = status
    if (width > this.size.x || height > this.size.y) {
      if (this.size.x) { this.grown = { at: time, ...this.size }; this.widenedAt = time }
      this.size = { x: width, y: height }
    }
    const seeds = Object.keys(status.prices).length
    if (seeds > this.seeds) { this.seeds = seeds; this.seedAt = time }
    const best = Math.max(...Object.values(status.prices))
    for (const event of events) {
      const { robot = 0, x = 0, y = 0, type } = event
      this.spot[robot] = `${x},${y}`
      if (type === 'move' && Object.entries(this.spot).some(([id, spot]) => Number(id) !== robot && spot === this.spot[robot])) this.meets.push(event.at)
      if (type === 'plant' && this.asks[robot]) this.planted.push({ at: event.at, cheap: status.prices[event.kind ?? ''] < best * 0.8 })
      if (type === 'harvest' && this.grown && (x >= this.grown.x || y >= this.grown.y)) this.grown = null
    }
    while (this.meets[0] < time - MINUTE) this.meets.shift()
    while (this.planted[0]?.at < time - MINUTE) this.planted.shift()
    this.watch('farm', events, status, () => this.look(status), () => this.weigh(status))
  }

  /** 갈림길 섬에서 있었던 일 */
  hearTown(events: IslandEvent[], status: Any) {
    for (const { type, at, kind } of events) if (type === 'give' || kind === 'drift') this.earnedAt = at
    this.watch('town', events, status, () => this.lookTown(status))
  }

  /** 두 섬이 같은 부분. 최근 1분의 일을 모으고, 말을 걸 때가 됐으면 look에게 묻는다. */
  private watch(island: string, events: IslandEvent[], status: Any, look: () => string | undefined, weigh = () => {}) {
    const { time, robots } = status
    this.events.push(...events)
    while (this.events[0]?.at < time - MINUTE) this.events.shift()
    weigh()
    const unbought = this.unbought(island, status)
    robots.forEach(({ working }, i) => { this.doneSince[i] = working !== 'done' ? Infinity : this.doneSince[i] < Infinity ? this.doneSince[i] : time })

    if (this.tip === 'unbought' && this.buyable.at === time) this.tip = null
    // 오래 떠 있는 도움말은 이미 읽었을 테니 자리를 내준다.
    if (time < this.restUntil || (this.tip && !(unbought && time - this.tipAt >= MINUTE))) return
    if (unbought) {
      this.tip = null
      this.told.delete('unbought')
      this.tell('unbought', time)
      this.buyable.told = true
      return
    }
    if (this.doneSince.some((at) => time - at > 20000)) return this.tell(this.misstep(2) ?? 'finished', time)
    if (time - this.since < SETTLE || !robots.some((each) => each.working === 'running')) return
    const found = look()
    if (found) this.tell(found, time)
  }

  private unbought(island: string, { time, goal, owned, shop }: Any) {
    if (goal !== this.buyable.goal) this.buyable = { goal, at: time, told: false }
    const ready = wanted(ISLANDS[island], owned, goal).some(({ item }) => shop.some(({ id, affordable }) => id === item.id && affordable))
    if (!ready) this.buyable.at = time
    return !this.buyable.told && time - this.buyable.at >= UNBOUGHT
  }

  private fails(kind: string) { return this.events.filter((each) => each.type === 'fail' && each.kind === kind).length }

  /** 갈림길 섬에서 최근 1분에 times번 이상 잘못 디딘 까닭 */
  private misstep(times: number) { return this.fails('far') >= times ? 'lost' : this.fails('rock') >= times ? 'rock' : undefined }

  /** 앞에서부터 먼저 맞고, 요즘 꺼내지 않은 것 */
  private first(checks: [string, boolean][], time: number) {
    return checks.find(([id, yes]) => yes && time >= (this.told.get(id) ?? -AGAIN) + AGAIN)?.[0]
  }

  private lookTown({ time, owned, robots }: Any) {
    const moves = this.events.filter((each) => each.type === 'move')
    const gives = this.events.filter((each) => each.type === 'give').length
    return this.first([
      ['lost', this.fails('far') >= 5],
      ['rock', this.fails('rock') >= 5],
      ['wrongHome', this.fails('wrong-home') >= 3],
      ['emptyHands', this.fails('empty') >= 2 && this.fails('empty') > gives],
      ['sameParcel', robots.length > 1 && this.fails('gone') >= 5],
      ['full', this.fails('full') >= 10],
      ['oldMap', owned.includes('map') && moves.filter((each) => each.kind === 'swim').length >= 10],
      // 부두에서 배나 물살을 기다리는 것은 헤매는 것이 아니다.
      ['wander', time - Math.max(this.since, this.earnedAt) >= 90000 && moves.length >= 20]
    ], time)
  }

  /** 최근 1분에 가장 많이 판 작물의 값이 제값의 60%보다 낮은지 */
  private weigh({ owned, prices, fullPrices }: Farm) {
    const sold = new Map<string, number>()
    for (const { type, kind = '' } of this.events) if (type === 'harvest') sold.set(kind, (sold.get(kind) ?? 0) + 1)
    const [most = ''] = [...sold].sort((a, b) => b[1] - a[1])[0] ?? []
    const low = prices[most] < fullPrices[most] * 0.6
    this.drop = !low ? undefined : this.seeds > 2 ? 'cheap' : owned.includes('field3') ? 'crowded' : undefined
  }

  private look({ time, owned, robots }: Farm) {
    const has = (id: string) => owned.includes(id)
    const harvests = this.events.filter((each) => each.type === 'harvest')
    const fails = (kind: string) => this.fails(kind)
    const spent = (...types: string[]) => this.events.reduce((sum, each) => sum + (types.includes(each.type) ? each.ms ?? 0 : 0), 0)
    const onlyBerry = harvests.length >= 5 && harvests.every(({ kind }) => kind === 'berry')
    const widened = time - this.widenedAt < 5 * MINUTE

    const checks: [string, boolean][] = [
      ['outside', fails('outside') >= 3],
      ['taken', fails('taken') >= 3 && fails('taken') > harvests.length / 3],
      ['oneTile', has('walk') && harvests.length >= 3 && new Set(harvests.map(({ x, y }) => `${x},${y}`)).size === 1],
      // 밭을 넓힌 바로 뒤에는 수입이 준 까닭을 다른 말보다 먼저 한다.
      ['crowded', this.drop === 'crowded'],
      ['cheap', widened && this.drop === 'cheap'],
      ['oldSize', Boolean(this.grown && time - this.grown.at > MINUTE && harvests.length)],
      ['onlyBerry', this.seeds > 1 && time - this.seedAt > 90000 && onlyBerry],
      ['unripe', has('field2') && fails('unripe') >= 5 && fails('unripe') > harvests.length],
      ['sameTile', robots.length > 1 && this.meets.length >= 5],
      ['notBest', this.planted.length >= 5 && this.planted.filter((each) => each.cheap).length > this.planted.length / 2],
      ['cheap', this.drop === 'cheap'],
      ['longWalk', has('field4') && !this.picks && spent('move') > 2 * spent('harvest', 'plant')]
    ]
    return this.first(checks, time)
  }
}
