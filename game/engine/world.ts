import type { Building, IslandEvent, IslandState, Robot } from '../src/shared/island.ts'
import { Refused, Tuples, type Bot, type Command, type Island, type IslandKind, type ShopItem, type Upgrade } from './island.ts'
import { GOALS } from './goals.ts'
import { josa } from './josa.ts'
import {
  AWAY, COURIER, CROPS, DAY, DECOR_BONUS, FASTER, FEAST, FIELDS, FRESH, GROW_SPREAD, LOWEST_PRICE, LUCKY, MS, ORDER, RATE_WINDOW, RECOVER, ROBOTS, STEADY_WINDOW,
  SEED, UPGRADES, type Kind
} from './numbers.ts'

type Plot = { kind: Kind; from: number; ripeAt: number; wild: boolean }

/** 첫 섬을 저장하는 모양. 바꾸면 VERSION을 올린다. */
export type FarmSaved = {
  version: number
  time: number
  random: number
  coins: number
  earned: number
  field: string
  plots: Plot[]
  robots: Bot[]
  owned: string[]
  demand: Record<string, { level: number; at: number }>
  income: [number, number][]
  counts: Record<string, number>
  goal: number
  order: 'none' | 'here' | 'done'
  /** 씨앗을 처음 산 때. 손님 배가 찾는 작물을 고를 때 쓴다. */
  seedTimes?: Partial<Record<Kind, number>>
}
export const VERSION = 2

/** 첫 섬에만 있는 형편 */
export type FarmStatus = {
  prices: Record<string, number>
  fullPrices: Record<string, number>
  /** 와 있는 손님 배가 찾는 작물과 떠날 때까지 남은 시간(ms) */
  feast: { kind: string; left: number } | null
  order: FarmSaved['order']
  orderReward: number
}

export const COMMANDS = ['harvest', 'wait', ...UPGRADES.flatMap((each) => each.commands ?? [])]

/** 번호마다 정해진 0~1 */
function dice(n: number) {
  const x = Math.sin((n + SEED) * 127.1) * 43758.5453
  return x - Math.floor(x)
}

/** 첫 섬. 밭을 돌보고 작물을 판다. */
export class World implements Island {
  readonly commands = COMMANDS
  readonly thinkMs = 0
  time = 0
  coins = 0
  earned = 0
  width = 0
  height = 0
  field = 'start'
  robots: Bot[] = []
  owned = new Set<string>()
  counts: Record<string, number> = {}
  goal = 0
  order: FarmSaved['order'] = 'none'
  /** 이번 코드로 거둔 칸. 목표를 확인할 때 쓴다. */
  visited: Set<string>[] = []
  recentKinds: [number, Kind][] = []
  events: IslandEvent[] = []
  seedTimes: Partial<Record<Kind, number>> = {}
  private plots: Plot[] = []
  /** 값을 물어본 뒤 아직 심지 않은 친구 */
  private asked = new Set<number>()
  private demand: FarmSaved['demand'] = {}
  private income: [number, number][] = []
  /** 최근 1분에 손님 배가 와 있어서 더 번 것. 저장하지 않는다. */
  private extra: [number, number][] = []
  private random: number

  constructor(seed = SEED) {
    this.random = seed
    this.resize('start')
    for (const plot of this.plots) plot.ripeAt = 0
    this.addRobot()
  }

  static load(saved: FarmSaved) {
    if (saved?.version !== VERSION) throw new Error('다른 버전의 저장이다')
    const world = new World()
    world.resize(saved.field)
    if (saved.plots.length !== world.plots.length || !saved.robots.length) throw new Error('저장이 깨졌다')
    if (![saved.time, saved.coins, saved.earned, saved.random].every(Number.isFinite)) throw new Error('저장이 깨졌다')
    const { time, coins, earned, random, plots, robots, demand, income, counts, goal, order } = structuredClone(saved)
    Object.assign(world, { time, coins, earned, random, plots, robots, demand, income, counts, goal, order })
    world.owned = new Set(saved.owned)
    world.seedTimes = { ...Object.fromEntries(world.seeds().slice(1).map((kind) => [kind, time])), ...saved.seedTimes }
    world.visited = world.robots.map(() => new Set())
    return world
  }

  save(): FarmSaved {
    const { time, coins, earned, random, field, plots, robots, demand, income, counts, goal, order, seedTimes } = this
    return structuredClone({
      version: VERSION, time, coins, earned, random, field, plots, robots, demand, income, counts, goal, order, seedTimes,
      owned: [...this.owned]
    })
  }

  // --- 명령 -------------------------------------------------------------

  values() { return { width: this.width, height: this.height, seeds: this.seeds() } }

  begin(robot: number) { this.visited[robot] = new Set() }

  command(id: number, name: string, args: unknown[]): Command {
    const locked = UPGRADES.find((each) => each.commands?.includes(name) && !this.owned.has(each.id))
    if (locked) throw new Refused(`${name}()는 아직 배우지 않았어요. 아래 업그레이드에서 ${josa(`"${locked.name}"`, '을', '를')} 사면 쓸 수 있어요.`)
    const robot = this.robots[id]
    switch (name) {
      case 'harvest': return this.harvest(robot)
      case 'goto': return this.goto(robot, args)
      case 'plant': return this.plant(robot, args[0])
      case 'wait': return this.wait(robot, args[0])
      case 'ripe': return this.look(robot, MS.ripe, () => this.isRipe(this.plotAt(robot.x, robot.y)))
      case 'ripe_list': return this.look(robot, MS.ripeList, () => new Tuples(this.ripeTiles()))
      case 'prices':
        this.asked.add(robot.id)
        return this.look(robot, MS.prices, () => this.prices())
    }
    throw new Refused(`${name}이라는 명령은 없어요.`)
  }

  private *harvest(robot: Bot): Command {
    const { x, y } = robot
    const index = y * this.width + x
    const plot = this.plots[index]
    if (!this.isRipe(plot)) {
      this.count('misses')
      yield this.act(robot, 'fail', MS.miss, { kind: 'unripe' })
      return false
    }
    const lucky = this.roll() < LUCKY.chance || this.counts.harvests === LUCKY.sure - 1
    const amount = this.sell(plot.kind, lucky ? LUCKY.times : 1)
    if (lucky) this.count('lucky')
    this.plots[index] = this.grow('berry', true)
    this.count('harvests')
    this.count(`sold-${plot.kind}`)
    if (this.feast()?.kind === plot.kind) this.count('sold-feast')
    this.visited[robot.id].add(`${x},${y}`)
    this.recentKinds = [...this.recentKinds.filter(([at]) => at > this.time - 60000).slice(-60), [this.time, plot.kind]]
    yield this.act(robot, 'harvest', this.handMs(MS.harvest), { kind: plot.kind, amount, ...(lucky && { lucky }) })
    return true
  }

  private *goto(robot: Bot, [x, y = 0]: unknown[]): Command {
    if (!Number.isInteger(x) || !Number.isInteger(y)) throw new Refused('goto(x, y)에는 칸 번호 두 개를 정수로 넣어요. 예: goto(1, 0)')
    const [toX, toY] = [x as number, y as number]
    if (toX < 0 || toY < 0 || toX >= this.width || toY >= this.height) {
      this.count('bumps')
      yield this.act(robot, 'fail', MS.bump, { kind: 'outside' })
      return false
    }
    // 제자리로만 가는 코드가 되풀이되어도 시계가 흐르게 한다.
    if (robot.x === toX && robot.y === toY) yield MS.ripe
    while (robot.x !== toX || robot.y !== toY) {
      const [dx, dy] = robot.x !== toX ? [Math.sign(toX - robot.x), 0] : [0, Math.sign(toY - robot.y)]
      robot.dir = dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n'
      robot.x += dx
      robot.y += dy
      yield this.act(robot, 'move', this.legMs(MS.step))
    }
    return true
  }

  private *plant(robot: Bot, kind: unknown): Command {
    const known = this.seeds()
    if (!known.includes(kind as Kind)) {
      const later = typeof kind === 'string' && Object.keys(CROPS).includes(kind)
      throw new Refused(later
        ? `${CROPS[kind as Kind].name} 씨앗이 아직 없어요. 업그레이드에서 살 수 있어요.`
        : `plant()에는 씨앗 이름을 따옴표로 넣어요. 지금 있는 씨앗: ${known.map((each) => `"${each}"`).join(', ')}`)
    }
    const index = robot.y * this.width + robot.x
    const plot = this.plots[index]
    if (!plot.wild || this.isRipe(plot)) {
      this.count('blocked')
      yield this.act(robot, 'fail', MS.bump, { kind: 'taken' })
      return false
    }
    this.plots[index] = this.grow(kind as Kind, false)
    this.count('plants')
    this.notePick(robot, kind as Kind)
    yield this.act(robot, 'plant', this.handMs(MS.plant), { kind: kind as Kind })
    return true
  }

  /** 값을 본 뒤 심은 것이 그때 가장 비싼 작물이었는지. 두 배로 덜어 내서, 아무거나 심는 코드는 횟수가 쌓이지 않는다. */
  private notePick(robot: Bot, kind: Kind) {
    if (!this.asked.delete(robot.id)) return
    const prices = this.prices()
    // 값을 보고 걸어가는 사이에 조금 바뀐 것은 봐준다.
    if (prices[kind] < Math.max(...Object.values(prices)) * 0.95) this.counts['picked-best'] = Math.max(0, (this.counts['picked-best'] ?? 0) - 2)
    else { this.count('picked-best'); this.count(`best-${kind}`) }
  }

  private *wait(robot: Bot, seconds: unknown = 1): Command {
    if (typeof seconds !== 'number' || !(seconds >= 0)) throw new Refused('wait()에는 기다릴 초를 넣어요. 예: wait(2)')
    robot.doing = 'idle'
    yield Math.min(60000, Math.max(50, seconds * 1000))
    return null
  }

  private *look(robot: Bot, ms: number, value: () => unknown): Command {
    robot.doing = 'idle'
    yield ms
    return value()
  }

  // --- 섬 ---------------------------------------------------------------

  private act(robot: Bot, type: IslandEvent['type'], ms: number, more: Partial<IslandEvent> = {}) {
    ms = Math.round(ms)
    robot.doing = type as Robot['doing']
    this.events.push({ at: this.time, type, robot: robot.id, x: robot.x, y: robot.y, ms, ...more })
    return ms
  }

  private handMs(ms: number) { return ms * this.fast('hands1') * this.fast('hands2') }
  private legMs(ms: number) { return ms * this.fast('legs1') * this.fast('legs2') }
  private fast(id: string) { return this.owned.has(id) ? FASTER : 1 }
  private count(name: string) { this.counts[name] = (this.counts[name] ?? 0) + 1 }
  private plotAt(x: number, y: number) { return this.plots[y * this.width + x] }
  private isRipe(plot: Plot) { return plot.ripeAt <= this.time }

  private ripeTiles() {
    const found: [number, number][] = []
    this.plots.forEach((plot, i) => this.isRipe(plot) && found.push([i % this.width, Math.floor(i / this.width)]))
    return found
  }

  /** 씨앗이 같으면 늘 같은 순서로 나온다(mulberry32). */
  private roll() {
    this.random = (this.random + 0x6d2b79f5) | 0
    let t = Math.imul(this.random ^ (this.random >>> 15), 1 | this.random)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  private grow(kind: Kind, wild: boolean): Plot {
    const [low, high] = GROW_SPREAD
    const ms = Math.round(CROPS[kind].grow * (low + (high - low) * this.roll()))
    return { kind, wild, from: this.time, ripeAt: this.time + ms }
  }

  private resize(field: string) {
    const [width, height] = FIELDS[field]
    const old = { width: this.width, height: this.height, plots: this.plots }
    this.plots = Array.from({ length: width * height }, (_, i) => {
      const [x, y] = [i % width, Math.floor(i / width)]
      return x < old.width && y < old.height ? old.plots[y * old.width + x] : this.grow('berry', true)
    })
    Object.assign(this, { field, width, height })
  }

  private addRobot() {
    const id = this.robots.length
    this.robots.push({ id, x: id ? this.width - 1 : 0, y: id === 1 ? this.height - 1 : 0, dir: 's', doing: 'idle', busyUntil: this.time })
    this.visited.push(new Set())
  }

  seeds(): Kind[] {
    return (Object.keys(CROPS) as Kind[]).filter((kind) => kind === 'berry' || this.owned.has(kind))
  }

  // --- 값 ---------------------------------------------------------------

  private level(kind: Kind) {
    const { level, at } = this.demand[kind] ?? { level: 1, at: 0 }
    return 1 - (1 - level) * Math.exp((-RECOVER * this.guests() * (this.time - at)) / 1000)
  }

  private guests() {
    return 1 + (this.owned.has('legs2') ? COURIER : 0) + DECOR_BONUS * UPGRADES.filter((each) => each.group === 'decor' && this.owned.has(each.id)).length
  }

  prices(): Record<string, number> {
    const wanted = this.feast()?.kind
    return Object.fromEntries(this.seeds().map((kind) => [kind, Math.round(CROPS[kind].value * this.level(kind) * (kind === wanted ? FEAST.times : 1))]))
  }

  /** 지금 와 있는 손님 배. 시각만으로 정해져서 따로 저장하지 않는다. */
  feast(): { kind: Kind; until: number } | null {
    const since = this.seedTimes.wheat
    if (since === undefined) return null
    const start = (n: number) => since + FEAST.first + n * FEAST.every + Math.floor(dice(n) * FEAST.jitter)
    const n = Math.floor((this.time - since - FEAST.first) / FEAST.every)
    if (n < 0 || this.time < start(n) || this.time >= start(n) + FEAST.lasts) return null
    // 배가 떠난 뒤에 산 씨앗은 찾지 않는다. 두 배여도 가장 비싼 작물보다 싼 것도 찾지 않는다. 그때 비싼 것을 심는 코드가 손님 배를 지나치게 된다.
    const known = (at: number) => {
      const kinds = (Object.keys(CROPS) as Kind[]).filter((kind) => (this.seedTimes[kind] ?? Infinity) <= at)
      const best = Math.max(...kinds.map((kind) => CROPS[kind].value))
      return kinds.filter((kind) => CROPS[kind].value * FEAST.times >= best)
    }
    const pick = (i: number): Kind => {
      const last = i ? pick(i - 1) : null
      const kinds = known(start(i))
      const fresh = kinds.filter((kind) => kind !== last)
      const from = fresh.length ? fresh : kinds
      return from[Math.floor(dice(i + 100) * from.length)]
    }
    return { kind: pick(n), until: start(n) + FEAST.lasts }
  }

  fullPrices(): Record<string, number> {
    return Object.fromEntries(this.seeds().map((kind) => [kind, Math.round(CROPS[kind].value)]))
  }

  private sell(kind: Kind, times: number) {
    const amount = this.prices()[kind] * times
    const glut = CROPS[kind].glut * (this.owned.has('hands2') ? FRESH : 1)
    this.demand[kind] = { level: Math.max(LOWEST_PRICE, this.level(kind) * (1 - glut)), at: this.time }
    this.earn(amount)
    this.income.push([this.time, amount])
    while (this.income[0][0] < this.time - STEADY_WINDOW) this.income.shift()
    if (this.feast()?.kind === kind) this.extra.push([this.time, amount - amount / FEAST.times])
    while (this.extra[0]?.[0] < this.time - RATE_WINDOW) this.extra.shift()
    return amount
  }

  private earn(amount: number) {
    this.coins += amount
    this.earned += amount
  }

  /** 분당 수확량. since 뒤만 본다. */
  rate(since = 0) { return this.perMinute(this.income, since) }

  /** 최근 2분의 평균 분당 수확량 */
  steadyRate() {
    const total = this.income.reduce((sum, [at, amount]) => sum + (at >= this.time - STEADY_WINDOW ? amount : 0), 0)
    return Math.round((total * 60000) / STEADY_WINDOW)
  }

  /** 손님 배가 더 준 것을 뺀 분당 수확량. 코드끼리 견줄 때 쓴다. */
  ownRate(since = 0) { return this.rate(since) - this.perMinute(this.extra, since) }

  private perMinute(sales: [number, number][], since: number) {
    const from = Math.max(since, this.time - RATE_WINDOW, 0)
    const total = sales.reduce((sum, [at, amount]) => sum + (at >= from ? amount : 0), 0)
    return Math.round((total * 60000) / Math.max(20000, this.time - from))
  }

  // --- 플레이어의 선택 ----------------------------------------------------

  /** 지금 가게에 보이는 것. 순서는 값이 싼 것부터다. */
  shop(): ShopItem[] {
    return UPGRADES
      .filter((each) => !this.owned.has(each.id) && (each.needs ?? []).every((need) => this.owned.has(need)))
      .map((each) => ({ ...each, affordable: this.coins >= each.cost }))
      .sort((a, b) => a.cost - b.cost)
  }

  buy(id: string): Upgrade | null {
    const found = this.shop().find((each) => each.id === id)
    if (!found?.affordable) return null
    this.coins -= found.cost
    this.owned.add(id)
    if (FIELDS[id]) {
      this.resize(id)
      this.events.push({ at: this.time, type: 'expand', x: this.width, y: this.height })
    } else {
      this.events.push({ at: this.time, type: 'build', kind: id })
    }
    if (id in CROPS) this.seedTimes[id as Kind] = this.time
    if (found.friend) this.addRobot()
    if (id === ORDER.after && this.order === 'none') {
      this.order = 'here'
      this.events.push({ at: this.time, type: 'order' })
    }
    return found
  }

  orderReward() { return Math.min(ORDER.most, Math.max(ORDER.least, Math.round((this.rate() * ORDER.minutes) / 100) * 100)) }

  finishOrder() {
    if (this.order !== 'here') return 0
    const reward = this.orderReward()
    this.order = 'done'
    this.owned.add('flag')
    this.earn(reward)
    return reward
  }

  /** 자리를 비운 동안 번 것. 섬의 시계도 그만큼 흐른다. */
  away(ms: number, working: boolean) {
    if (ms < AWAY.least) return 0
    const amount = working ? Math.round((this.rate() * AWAY.pace * Math.min(ms, AWAY.limit)) / 60000) : 0
    this.earn(amount)
    return amount
  }

  state(): IslandState {
    const has = (id: string) => this.owned.has(id)
    const buildings: Building[] = [{ kind: 'dock', x: -2, y: 1, level: 1 }, { kind: 'house', x: -2, y: 1, level: 1 }, { kind: 'lighthouse', x: -2, y: -2, level: has('lighthouse') ? 1 : 0 }]
    if (has('market')) buildings.push({ kind: 'market', x: this.width + 1, y: 0, level: 1 })
    if (has('lookout')) buildings.push({ kind: 'lookout', x: 1, y: -2, level: 1 })
    return {
      time: this.time,
      width: this.width,
      height: this.height,
      tiles: this.plots.map((plot, i) => ({
        x: i % this.width,
        y: Math.floor(i / this.width),
        ground: 'soil',
        crop: { kind: plot.kind, growth: Math.max(0, Math.min(1, (this.time - plot.from) / Math.max(1, plot.ripeAt - plot.from))) }
      })),
      robots: this.robots.map(({ busyUntil: _, ...robot }) => robot),
      buildings,
      decor: ['flowers', 'bench', 'lamps', 'sheep', 'flag'].filter(has),
      dayPart: (this.time / DAY + 0.3) % 1
    }
  }

  details(): { farm: FarmStatus } {
    const feast = this.feast()
    return {
      farm: {
        prices: this.prices(), fullPrices: this.fullPrices(), feast: feast && { kind: feast.kind, left: feast.until - this.time },
        order: this.order, orderReward: this.orderReward()
      }
    }
  }

  takeEvents() {
    const events = this.events
    this.events = []
    return events
  }
}

export const farm: IslandKind<World> = {
  id: 'farm', name: '첫 섬', money: '코인', friends: ROBOTS, firstCode: 'harvest()\n', upgrades: UPGRADES, goals: GOALS,
  create: () => new World(), load: (saved) => World.load(saved as FarmSaved)
}
