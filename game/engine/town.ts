import type { Building, IslandEvent, IslandState } from '../src/shared/island.ts'
import { Refused, Tuples, type Bot, type Command, type Island, type IslandKind, type Saved, type Upgrade } from './island.ts'
import { josa } from './josa.ts'
import { GOALS } from './town-goals.ts'
import { AWAY, DAY, RATE_WINDOW, SEED, STEADY_WINDOW } from './numbers.ts'
import { makeSea, newRaft, START, type Raft } from './town-river.ts'
import { BAG, DECOR, FRIENDS, MS, RINGS, RIVER, SHIP, SHOES, SWIM, THINK, TIDE, UPGRADES, WEIGHT } from './town-numbers.ts'
import { dice, distances, key, makeMap, near, wetSpots, type Home, type TownMap } from './town-map.ts'

export type Parcel = { id: number; home: string; price: number; weight: number }
/** out: 부두를 떠나 본 소포. 도로 가져오면 다음에 들 때 부두에 내려놓는다. */
type Held = Parcel & { out: boolean }
/** 부두의 자리. 집마다 몇 개씩 있고, 비면 다음 배가 채운다. ship: 지금(또는 곧) 놓일 소포를 싣고 온 배, order: 줄에서의 차례 */
type Slot = { home: string; ring: number; ship: number; order: number }

/** 저장하는 모양. 바꾸면 VERSION을 올린다. */
export type SavedTown = Saved & {
  time: number
  seed: number
  coins: number
  earned: number
  owned: string[]
  goal: number
  robots: Bot[]
  held: Held[][]
  slots: Slot[]
  tideFrom: number | null
  income: [number, number][]
  counts: Record<string, number>
  /** 임시판의 저장에는 없다. */
  rafts?: Raft[]
}
export const VERSION = 1

export type RaftStatus = {
  /** 물 위에 있는지 */
  riding: boolean
  /** 떠내려온 칸 수와 지금 물길(0~6, 가운데 3에서 떠난다) */
  x: number
  y: number
  /** 이번에 건진 조개 */
  got: number
  /** sea[물길][칸]의 조개. 칸 0은 처음 닿는 칸이라 지금 있는 칸은 x - 1이다. 다시 탈 수 있기 전에는 다음에 올 물길 */
  sea: number[][]
  /** 다시 탈 수 있을 때까지 남은 시간(ms) */
  next: number
}

/** 부두를 떠나 다음 집에 닿을 때까지. 저장하지 않는다. */
type Trip = { from: [number, number]; seen: Set<string>; again: boolean; swam: boolean; parcels: number }
const newTrip = (x: number, y: number): Trip => ({ from: [x, y], seen: new Set([key(x, y)]), again: false, swam: false, parcels: 0 })

/** 갈림길 섬에만 있는 형편 */
export type TownStatus = {
  /** 마을에 있는 집의 이름. 이름 순서 */
  homes: string[]
  /** 부두에서 기다리는 소포. 온 순서대로 */
  orders: Parcel[]
  /** 친구마다 들고 있는 소포 */
  held: Parcel[][]
  /** 다음 배까지 남은 시간(ms) */
  nextShip: number
  /** 다음 물때까지 남은 시간(ms). 마을을 넓히기 전이면 null */
  nextTide: number | null
  /** 친구마다 타는 뗏목. 뗏목을 사기 전이면 null */
  rafts: null | RaftStatus[]
}

const NO_VALUE = ['orders', 'give', 'paths', 'sign', 'town', 'river']

export class Town implements Island {
  time = 0
  coins = 0
  earned = 0
  owned = new Set<string>()
  goal = 0
  robots: Bot[] = []
  events: IslandEvent[] = []
  counts: Record<string, number> = {}
  map: TownMap
  /** 친구마다 들고 있는 소포 */
  held: Held[][] = []
  rafts: Raft[] = []
  private trips: Trip[] = []
  /** 친구마다 지금 코드를 시작한 때 */
  private since: number[] = []
  /** 친구마다 지도를 마지막으로 읽은 때. 저장하지 않는다. */
  private mapRead: number[] = []
  /** 집마다 누가 맡고 있는지. 둘이 같은 집에 가면 처음부터 다시 센다. */
  private shares = new Map<string, number>()
  readonly commands = ['orders', 'pick', 'give', 'step', 'paths', 'sign', 'town', 'river', 'drift']
  readonly thinkMs = THINK
  private seed: number
  private slots: Slot[] = []
  /** 물때를 세기 시작한 때 */
  private tideFrom: number | null = null
  private tideShown = 0
  private wetCache: { turn: number; map: TownMap; spots: Set<string> } | null = null
  private income: [number, number][] = []

  constructor(seed = SEED) {
    this.seed = seed
    this.map = makeMap(0, seed)
    this.addSlots()
    this.addRobot()
  }

  static load(saved: Saved) {
    const from = saved as SavedTown
    if (from?.version !== VERSION || from.island !== 'town') throw new Error('다른 버전의 저장이다')
    if (![from.time, from.seed, from.coins, from.earned, from.goal].every(Number.isFinite)) throw new Error('저장이 깨졌다')
    const { time, coins, earned, goal, robots, held, slots, tideFrom, income, counts, owned } = structuredClone(from)
    const rafts = structuredClone(from.rafts) ?? robots?.map(newRaft)
    const town = new Town(from.seed)
    Object.assign(town, { time, coins, earned, goal, robots, held, slots, tideFrom, income, counts, rafts })
    town.owned = new Set(owned)
    town.map = makeMap(town.size(), from.seed)
    if (!robots.length || rafts.length !== robots.length || slots.length !== town.map.homes.reduce((sum, home) => sum + RINGS[home.ring].parcels, 0) || held.length !== robots.length || !robots.every(({ x, y }) => town.map.open.has(key(x, y)))) throw new Error('저장이 깨졌다')
    town.trips = robots.map(({ x, y }) => newTrip(x, y))
    town.since = robots.map(() => time)
    town.tideShown = town.tide()
    return town
  }

  save(): SavedTown {
    const { time, seed, coins, earned, goal, robots, held, slots, tideFrom, income, counts, rafts } = this
    return structuredClone({
      version: VERSION, island: 'town', time, seed, coins, earned, goal, robots, held, slots, tideFrom, income, counts, rafts,
      owned: [...this.owned]
    })
  }

  // --- 명령 -------------------------------------------------------------

  values() { return { width: this.map.width, height: this.map.height } }

  /** 새 코드는 늘 부두에서 빈손으로 시작한다. step()을 줄줄이 적은 코드는 시작한 자리가 다르면 한 걸음도 못 간다. */
  begin(id: number) {
    const robot = this.robots[id]
    this.putBack(id, () => true)
    if (this.rafts[id].x) this.ashore(id)
    this.since[id] = this.time
    this.trips[id] = newTrip(0, 0)
    if (!robot.x && !robot.y) return
    Object.assign(robot, { x: 0, y: 0, dir: 's' })
    this.events.push({ at: this.time, type: 'move', robot: id, x: 0, y: 0, ms: 0 })
  }

  command(id: number, name: string, args: unknown[]): Command {
    if (!this.commands.includes(name)) throw new Refused(`${name}이라는 명령은 없어요.`)
    const locked = UPGRADES.find((each) => each.commands?.includes(name) && !this.owned.has(each.id))
    if (locked) throw new Refused(`${name}()는 아직 배우지 않았어요. 아래 업그레이드에서 ${josa(`"${locked.name}"`, '을', '를')} 사면 쓸 수 있어요.`)
    if (NO_VALUE.includes(name) && args.length) throw new Refused(`${name}()는 괄호 안을 비워 두고 써요.`)
    const robot = this.robots[id]
    switch (name) {
      case 'pick': return this.pick(robot, args)
      case 'give': return this.give(robot)
      case 'step': return this.step(robot, args)
      case 'drift': return this.drift(robot, args)
      case 'river': return this.look(robot, () => this.ahead(id))
      case 'orders': return this.look(robot, () => new Tuples(this.board().map(({ id, home, price, weight }) => [id, home, price, weight])))
      case 'paths': return this.look(robot, () => new Tuples(near(robot.x, robot.y).filter(([x, y]) => this.map.open.has(key(x, y)))))
      case 'sign': return this.look(robot, () => this.homeAt(robot)?.name ?? null)
    }
    return this.look(robot, () => { this.mapRead[id] = this.time; return this.picture() })
  }

  private *step(robot: Bot, args: unknown[]): Command {
    if (args.length === 1 && Array.isArray(args[0])) throw new Refused('step()에는 x와 y를 따로 넣어요. 자리 하나에 묶여 있으면 별을 붙여 풀어요. 예: step(*자리)')
    const [x, y] = args
    if (args.length !== 2 || !Number.isInteger(x) || !Number.isInteger(y)) throw new Refused('step(x, y)에는 옆 칸의 번호 두 개를 정수로 넣어요. 예: step(1, 0)')
    yield* this.leaveRaft(robot)
    const [dx, dy] = [(x as number) - robot.x, (y as number) - robot.y]
    if (Math.abs(dx) + Math.abs(dy) !== 1) return yield* this.fail(robot, 'far')
    robot.dir = dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n'
    const spot = key(x as number, y as number)
    if (!this.map.open.has(spot)) return yield* this.fail(robot, 'rock')
    robot.x += dx
    robot.y += dy
    if (robot.x || robot.y) for (const parcel of this.held[robot.id]) parcel.out = true
    const swim = this.wet().has(spot)
    if (swim) this.count('swims')
    const trip = this.trips[robot.id]
    trip.again ||= trip.seen.has(spot)
    trip.seen.add(spot)
    trip.swam ||= swim
    if (!robot.x && !robot.y) this.trips[robot.id] = newTrip(0, 0)
    yield this.act(robot, 'move', MS.step * (this.owned.has('shoes') ? SHOES : 1) * (swim ? SWIM : 1), swim ? { kind: 'swim' } : {})
    return true
  }

  private *pick(robot: Bot, args: unknown[]): Command {
    const [number] = args
    if (args.length !== 1 || !Number.isInteger(number)) throw new Refused('pick()에는 소포 번호 하나를 넣어요. 번호는 orders()가 알려 주는 것의 맨 앞에 있어요.')
    yield* this.leaveRaft(robot)
    if (robot.x || robot.y) return yield* this.fail(robot, 'not-dock')
    this.putBack(robot.id, (parcel) => parcel.out)
    const parcel = this.board().find((each) => each.id === number)
    if (!parcel) return yield* this.fail(robot, 'gone')
    const held = this.held[robot.id]
    const fits = this.owned.has('bag') ? held.reduce((sum, each) => sum + each.weight, parcel.weight) <= BAG : !held.length
    if (!fits) return yield* this.fail(robot, 'full')
    this.setSlot(this.slotOf(parcel), this.ship() + 1)
    held.push({ ...parcel, out: false })
    yield this.act(robot, 'pick', MS.hand, { kind: parcel.home, load: held.length })
    return true
  }

  private *give(robot: Bot): Command {
    yield* this.leaveRaft(robot)
    const home = this.homeAt(robot)
    const held = this.held[robot.id]
    const mine = held.filter((parcel) => parcel.home === home?.name)
    if (!mine.length) return yield* this.fail(robot, !home ? 'no-home' : held.length ? 'wrong-home' : 'empty')
    this.held[robot.id] = held.filter((parcel) => parcel.home !== home!.name)
    const amount = mine.reduce((sum, parcel) => sum + parcel.price, 0)
    this.earn(amount)
    this.notice(robot, home!, mine.length)
    this.count('gives', mine.length)
    this.count(`gave-${home!.name}`, mine.length)
    yield this.act(robot, 'give', MS.hand, { kind: home!.name, amount, load: this.held[robot.id].length })
    return true
  }

  private *drift(robot: Bot, args: unknown[]): Command {
    const [turn] = args
    if (args.length !== 1 || ![-1, 0, 1].includes(turn as number)) throw new Refused('drift()에는 -1, 0, 1 가운데 하나를 넣어요. -1은 위쪽 물길, 0은 그대로, 1은 아래쪽 물길이에요.')
    const raft = this.rafts[robot.id]
    if (!raft.x) {
      if (robot.x || robot.y) return yield* this.fail(robot, 'no-raft')
      if (this.time < raft.next) return yield* this.fail(robot, 'calm')
      raft.next = this.time + RIVER.every
    }
    // 강가에 닿으면 물길은 그대로고 물살은 계속 흐른다. 멈추게 하면 물 위에 갇힌다.
    raft.y = Math.min(RIVER.lanes - 1, Math.max(0, raft.y + (turn as number)))
    const shells = this.sea(robot.id)[raft.y][raft.x++]
    raft.got += shells
    if (shells) this.earn(shells)
    yield this.act(robot, 'move', RIVER.drift, { kind: 'drift', lane: raft.y, ...(shells && { amount: shells }) })
    if (raft.x === RIVER.length) {
      raft.good = raft.got >= RIVER.good ? raft.good + 1 : 0
      this.count('rides')
      this.ashore(robot.id)
      yield RIVER.land
    }
    return shells
  }

  /** 물 위에서 다른 일을 하려 하면 먼저 부두로 돌아온다. 떠내려간 횟수를 잘못 센 코드도 이어서 돈다. */
  private *leaveRaft(robot: Bot): Command {
    const raft = this.rafts[robot.id]
    if (!raft.x) return
    raft.good = 0
    this.ashore(robot.id)
    robot.doing = 'idle'
    yield RIVER.land
  }

  private *look(robot: Bot, value: () => unknown): Command {
    robot.doing = 'idle'
    yield MS.look
    return value()
  }

  private *fail(robot: Bot, kind: string): Command {
    this.count(`fail-${kind}`)
    yield this.act(robot, 'fail', MS.bump, { kind })
    return false
  }

  // --- 섬 ---------------------------------------------------------------

  private act(robot: Bot, type: 'move' | 'pick' | 'give' | 'fail', ms: number, more: Partial<IslandEvent> = {}) {
    ms = Math.round(ms)
    robot.doing = type
    this.events.push({ at: this.time, type, robot: robot.id, x: robot.x, y: robot.y, ms, ...more })
    return ms
  }

  private ashore(id: number) { Object.assign(this.rafts[id], { ride: this.rafts[id].ride + 1, x: 0, y: START, got: 0 }) }
  private sea(id: number) { return makeSea(this.seed, id, this.rafts[id].ride) }

  /** river()가 돌려주는 표. 앞에 남은 칸만 있고, 아직 탈 수 없으면 비어 있다. */
  private ahead(id: number) {
    const raft = this.rafts[id]
    return !raft.x && this.time < raft.next ? [] : this.sea(id).map((lane) => lane.slice(raft.x))
  }

  private earn(amount: number) {
    this.coins += amount
    this.earned += amount
    this.income.push([this.time, amount])
    while (this.income[0][0] < this.time - STEADY_WINDOW) this.income.shift()
  }

  /** 편지를 푼 사례. 편지마다 처음 한 번만 준다. 일해서 번 것이 아니라서 분당 조개에는 넣지 않는다. */
  thank(id: string, amount: number) {
    if (this.counts[`letter-${id}`]) return 0
    this.count(`letter-${id}`)
    this.coins += amount
    this.earned += amount
    return amount
  }

  /** 목표를 확인할 때 쓰는 것들을 센다. 첫 마을의 집은 길이 뻔해서, 길 찾기는 새로 생긴 집에서만 본다. */
  private notice(robot: Bot, home: Home, parcels: number) {
    const trip = this.trips[robot.id]
    if (home.ring) {
      const wet = this.wet()
      const short = trip.seen.size - 1 <= (distances(this.map, wet, trip.from).get(key(home.x, home.y)) ?? Infinity)
      if (!trip.again && this.counts[`gave-${home.name}`]) this.count('direct')
      if (!trip.again && short) this.count('short')
      if (!trip.again && short && !trip.swam && this.tide()) {
        const turned = this.tideFrom! + this.tide() * TIDE.every
        // 물때가 바뀌기 전에 넣은 코드가, 바뀐 뒤에 지도를 다시 읽고 간 것만 센다. 적어 둔 길은 운 좋게 말라 있어도 세지 않는다.
        if (this.since[robot.id] < turned && this.mapRead[robot.id] >= turned) this.count('ebb')
      }
    }
    const before = trip.parcels
    this.trips[robot.id] = { ...newTrip(robot.x, robot.y), parcels: before + parcels }
    if (before < 3 && before + parcels >= 3) this.count('full')

    if ((this.shares.get(home.name) ?? robot.id) !== robot.id) this.forgetShares()
    this.shares.set(home.name, robot.id)
    if (new Set(this.shares.values()).size > 1) this.count('split')
  }

  forgetShares() {
    this.shares.clear()
    this.counts.split = 0
  }

  private count(name: string, by = 1) { this.counts[name] = (this.counts[name] ?? 0) + by }
  private homeAt({ x, y }: Bot) { return this.map.homes.find((home) => home.x === x && home.y === y) }
  private size() { return RINGS.slice(1).filter(({ id }) => this.owned.has(id)).length }

  private addRobot() {
    this.robots.push({ id: this.robots.length, x: 0, y: 0, dir: 's', doing: 'idle', busyUntil: this.time })
    this.held.push([])
    this.rafts.push(newRaft())
    this.trips.push(newTrip(0, 0))
    this.since.push(this.time)
  }

  private tide() { return this.tideFrom === null ? 0 : Math.floor((this.time - this.tideFrom) / TIDE.every) }

  /** 지금 물에 잠긴 칸 */
  wet() {
    const turn = this.tide()
    if (this.wetCache?.turn !== turn || this.wetCache.map !== this.map) this.wetCache = { turn, map: this.map, spots: wetSpots(this.map, turn, this.seed) }
    return this.wetCache.spots
  }

  private ship() { return Math.floor(this.time / SHIP) }
  private slotOf({ id }: Parcel) { return (id - 1) % 100 }
  private setSlot(index: number, ship: number) { Object.assign(this.slots[index], { ship, order: ship + dice(this.seed, 13, index, ship) }) }

  private addSlots() {
    for (const { name, ring } of this.map.homes) {
      if (this.slots.some(({ home }) => home === name)) continue
      for (let i = 0; i < RINGS[ring].parcels; i++) this.setSlot(this.slots.push({ home: name, ring, ship: 0, order: 0 }) - 1, this.ship())
    }
  }

  /** 부두에 있는 소포. 온 순서대로 */
  board(): Parcel[] {
    const between = ([low, high]: number[], ...numbers: number[]) => low + Math.floor(dice(this.seed, ...numbers) * (high - low + 1))
    const fair = 1 + DECOR * UPGRADES.filter((each) => each.group === 'decor' && this.owned.has(each.id)).length
    return this.slots.map((slot, i) => ({ ...slot, i }))
      .filter(({ ship }) => ship <= this.ship())
      .sort((a, b) => a.order - b.order)
      .map(({ home, ring, ship, i }) => ({ id: ship * 100 + i + 1, home, price: Math.round(between(RINGS[ring].price, 17, i, ship) * fair), weight: between(WEIGHT, 19, i, ship) }))
  }

  /** 들고 있던 소포를 부두에 내려놓는다. 못 건넬 소포를 들고 영영 멈춰 있지 않게 한다. 줄의 맨 뒤로 가고, 그새 새 소포가 왔으면 사라진다. */
  private putBack(id: number, which: (parcel: Held) => boolean) {
    for (const parcel of this.held[id].filter(which)) {
      const slot = this.slots[this.slotOf(parcel)]
      if (slot.ship > this.ship()) Object.assign(slot, { ship: Math.floor((parcel.id - 1) / 100), order: this.time / SHIP })
    }
    this.held[id] = this.held[id].filter((parcel) => !which(parcel))
  }

  /** town()이 돌려주는 지도. #은 바위, ~는 물에 잠긴 길, 글자는 집 */
  picture() {
    const wet = this.wet()
    return Array.from({ length: this.map.height }, (_, y) => Array.from({ length: this.map.width }, (_, x) => {
      const spot = key(x, y)
      return this.map.homes.find((home) => home.x === x && home.y === y)?.name ?? (!this.map.open.has(spot) ? '#' : wet.has(spot) ? '~' : '.')
    }).join(''))
  }

  // --- 돈과 가게 ---------------------------------------------------------

  /** 최근 2분의 평균 분당 수입 */
  steadyRate() {
    const total = this.income.reduce((sum, [at, amount]) => sum + (at >= this.time - STEADY_WINDOW ? amount : 0), 0)
    return Math.round((total * 60000) / STEADY_WINDOW)
  }

  rate(since = 0) {
    const from = Math.max(since, this.time - RATE_WINDOW, 0)
    const total = this.income.reduce((sum, [at, amount]) => sum + (at >= from ? amount : 0), 0)
    return Math.round((total * 60000) / Math.max(20000, this.time - from))
  }

  away(ms: number, working: boolean) {
    if (ms < AWAY.least) return 0
    const amount = working ? Math.round((this.rate() * AWAY.pace * Math.min(ms, AWAY.limit)) / 60000) : 0
    this.coins += amount
    this.earned += amount
    return amount
  }

  shop() {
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
    if (found.group === 'field') {
      this.map = makeMap(this.size(), this.seed)
      this.addSlots()
      this.tideFrom ??= this.time
      this.events.push({ at: this.time, type: 'expand', x: this.map.width, y: this.map.height })
    } else {
      this.events.push({ at: this.time, type: 'build', kind: id })
    }
    if (found.friend) this.addRobot()
    return found
  }

  // --- 화면 --------------------------------------------------------------

  takeEvents() {
    const turn = this.tide()
    if (turn !== this.tideShown) {
      this.tideShown = turn
      this.events.push({ at: this.tideFrom! + turn * TIDE.every, type: 'tide' })
      this.events.sort((a, b) => a.at - b.at)
    }
    const { events } = this
    this.events = []
    return events
  }

  details(): { town: TownStatus } {
    return {
      town: {
        homes: this.map.homes.map(({ name }) => name).sort(),
        orders: this.board(),
        held: this.held.map((parcels) => parcels.map(({ out: _, ...parcel }) => parcel)),
        nextShip: SHIP - (this.time % SHIP),
        nextTide: this.tideFrom === null ? null : TIDE.every - ((this.time - this.tideFrom) % TIDE.every),
        rafts: this.owned.has('raft') ? this.rafts.map(({ x, y, got, next }, id) => ({ riding: x > 0, x, y, got, sea: this.sea(id), next: Math.max(0, next - this.time) })) : null
      }
    }
  }

  state(): IslandState {
    const { width, height, open, homes } = this.map
    const wet = this.wet()
    const buildings: Building[] = [{ kind: 'dock', x: 0, y: 0, level: 1 }, ...homes.map(({ name, x, y }) => ({ kind: 'home', name, x, y, level: 1 }))]
    return {
      time: this.time,
      width,
      height,
      tiles: Array.from({ length: width * height }, (_, i) => {
        const [x, y] = [i % width, Math.floor(i / width)]
        return { x, y, ground: !open.has(key(x, y)) ? 'rock' : wet.has(key(x, y)) ? 'water' : 'path', crop: null }
      }),
      robots: this.robots.map(({ busyUntil: _, ...robot }) => ({ ...robot, load: this.held[robot.id].length })),
      buildings,
      decor: ['postbox', 'flowerbridge', 'vane', 'raft', 'belltower'].filter((id) => this.owned.has(id)),
      dayPart: (this.time / DAY + 0.3) % 1
    }
  }
}

/** 부두의 소포를 보고 한 걸음만 뗀다. 배달은 스스로 짠다. */
const FIRST_CODE = `# 소포 하나는 (번호, 집, 값, 무게)예요.
for order in orders():
    print(order)
step(1, 0)
`

export const town: IslandKind<Town> = {
  id: 'town', name: '갈림길 섬', money: '조개', friends: FRIENDS, firstCode: FIRST_CODE, upgrades: UPGRADES, goals: GOALS,
  create: () => new Town(),
  load: (saved) => Town.load(saved)
}
