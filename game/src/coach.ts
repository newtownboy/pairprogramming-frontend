import type { FarmStatus } from '../engine/world.ts'
import type { Status } from './messages.ts'
import type { IslandEvent } from './shared/island.ts'

const MINUTE = 60000
/** 첫 섬의 형편 */
type Farm = Pick<Status, 'time' | 'owned' | 'robots'> & Pick<FarmStatus, 'prices' | 'fullPrices'>
/** 새 코드가 제 할 일을 보여 줄 때까지 기다리는 시간 */
const SETTLE = 40000
/** 한 도움말을 치운 뒤 다음 도움말까지 */
const REST = 60000
/** 같은 도움말을 다시 꺼내기까지 */
const AGAIN = 6 * MINUTE

/**
 * 토리가 같은 일로 자꾸 막히는지 지켜본다. 돌려주는 id의 글은 content/hints.ts의 SITUATIONS에 있다.
 * 새 코드를 넣으면 도움말을 치우고 처음부터 다시 본다. 고쳤는데도 옛일로 말을 걸면 안 되기 때문이다.
 */
export class Coach {
  /** 지금 꺼낸 도움말 */
  tip: string | null = null
  private events: IslandEvent[] = []
  private since = 0
  private restUntil = 0
  private told = new Map<string, number>()
  private doneSince: number[] = []
  /** 이미 익은 칸만 골라 다니는 코드인지 */
  private picks = false
  private spot: Record<number, string> = {}
  private meets: number[] = []
  private grown: { at: number; x: number; y: number } | null = null
  private size = { x: 0, y: 0 }
  private seedAt = 0
  private seeds = 0
  private errors = { line: -1, times: 0 }

  /** 새 코드를 넣었다. */
  applied(time: number, codes: (string | null | undefined)[] = []) {
    this.picks = codes.some((each) => each?.includes('ripe_list'))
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
    if (this.tip || time < (this.told.get(id) ?? -AGAIN) + AGAIN) return
    this.tip = id
    this.told.set(id, time)
  }

  hear(events: IslandEvent[], status: Farm, width: number, height: number) {
    const { time, robots } = status
    if (width > this.size.x || height > this.size.y) {
      if (this.size.x) this.grown = { at: time, ...this.size }
      this.size = { x: width, y: height }
    }
    const seeds = Object.keys(status.prices).length
    if (seeds > this.seeds) { this.seeds = seeds; this.seedAt = time }
    for (const event of events) {
      this.events.push(event)
      const { robot = 0, x = 0, y = 0, type } = event
      this.spot[robot] = `${x},${y}`
      if (type === 'move' && Object.entries(this.spot).some(([id, spot]) => Number(id) !== robot && spot === this.spot[robot])) this.meets.push(event.at)
      if (type === 'harvest' && this.grown && (x >= this.grown.x || y >= this.grown.y)) this.grown = null
    }
    const from = time - MINUTE
    while (this.events[0]?.at < from) this.events.shift()
    while (this.meets[0] < from) this.meets.shift()
    robots.forEach(({ working }, i) => { this.doneSince[i] = working !== 'done' ? Infinity : this.doneSince[i] < Infinity ? this.doneSince[i] : time })

    if (this.tip || time < this.restUntil) return
    if (this.doneSince.some((at) => time - at > 20000)) return this.tell('finished', time)
    if (time - this.since < SETTLE || !robots.some((each) => each.working === 'running')) return
    const found = this.look(status)
    if (found) this.tell(found, time)
  }

  private look({ time, owned, prices, fullPrices, robots }: Farm) {
    const has = (id: string) => owned.includes(id)
    const harvests = this.events.filter((each) => each.type === 'harvest')
    const fails = (kind: string) => this.events.filter((each) => each.type === 'fail' && each.kind === kind).length
    const spent = (...types: string[]) => this.events.reduce((sum, each) => sum + (types.includes(each.type) ? each.ms ?? 0 : 0), 0)
    const sold = new Map<string, number>()
    for (const { kind = '' } of harvests) sold.set(kind, (sold.get(kind) ?? 0) + 1)
    const [most = ''] = [...sold].sort((a, b) => b[1] - a[1])[0] ?? []

    const checks: [string, boolean][] = [
      ['outside', fails('outside') >= 3],
      ['taken', fails('taken') >= 3 && fails('taken') > harvests.length / 3],
      ['oneTile', has('walk') && harvests.length >= 3 && new Set(harvests.map(({ x, y }) => `${x},${y}`)).size === 1],
      ['oldSize', Boolean(this.grown && time - this.grown.at > MINUTE && harvests.length)],
      ['onlyBerry', this.seeds > 1 && time - this.seedAt > 90000 && harvests.length >= 5 && sold.size === 1 && sold.has('berry')],
      ['unripe', has('field2') && fails('unripe') >= 5 && fails('unripe') > harvests.length],
      ['sameTile', robots.length > 1 && this.meets.length >= 5],
      ['cheap', this.seeds > 2 && prices[most] < fullPrices[most] * 0.6],
      ['longWalk', has('field4') && !this.picks && spent('move') > 2 * spent('harvest', 'plant')]
    ]
    return checks.find(([id, yes]) => yes && time >= (this.told.get(id) ?? -AGAIN) + AGAIN)?.[0]
  }
}
