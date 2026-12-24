import type { Building, IslandEvent, IslandState } from '../src/shared/island.ts'
import { Refused, Tuples, type Bot, type Command, type Island, type IslandKind, type Saved, type Upgrade } from './island.ts'
import { josa } from './josa.ts'
import { GOALS } from './town-goals.ts'
import { AWAY, DAY, RATE_WINDOW, SEED } from './numbers.ts'
import { BAG, FRIENDS, MS, RINGS, SHIP, SHOES, SWIM, THINK, TIDE, UPGRADES, WEIGHT } from './town-numbers.ts'
import { dice, key, makeMap, near, wetSpots, type TownMap } from './town-map.ts'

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
}
export const VERSION = 1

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
}

const NO_VALUE = ['orders', 'give', 'paths', 'sign', 'town']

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
  readonly commands = ['orders', 'pick', 'give', 'step', 'paths', 'sign', 'town']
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
    const town = new Town(from.seed)
    Object.assign(town, { time, coins, earned, goal, robots, held, slots, tideFrom, income, counts })
    town.owned = new Set(owned)
    town.map = makeMap(town.size(), from.seed)
    if (!robots.length || slots.length !== town.map.homes.reduce((sum, home) => sum + RINGS[home.ring].parcels, 0) || held.length !== robots.length || !robots.every(({ x, y }) => town.map.open.has(key(x, y)))) throw new Error('저장이 깨졌다')
    town.tideShown = town.tide()
    return town
  }

  save(): SavedTown {
    const { time, seed, coins, earned, goal, robots, held, slots, tideFrom, income, counts } = this
    return structuredClone({
      version: VERSION, island: 'town', time, seed, coins, earned, goal, robots, held, slots, tideFrom, income, counts,
      owned: [...this.owned]
    })
  }

  // --- 명령 -------------------------------------------------------------

  values() { return { width: this.map.width, height: this.map.height } }

  /** 새 코드는 늘 부두에서 빈손으로 시작한다. step()을 줄줄이 적은 코드는 시작한 자리가 다르면 한 걸음도 못 간다. */
  begin(id: number) {
    const robot = this.robots[id]
    this.putBack(id, () => true)
    if (!robot.x && !robot.y) return
    Object.assign(robot, { x: 0, y: 0, dir: 's' })
    this.events.push({ at: this.time, type: 'move', robot: id, x: 0, y: 0, ms: 0 })
  }

  command(id: number, name: string, args: unknown[]): Command {
    if (!this.commands.includes(name)) throw new Refused(`${name}이라는 명령은 없어요.`)
    const locked = UPGRADES.find((each) => each.commands?.includes(name) && !this.owned.has(each.id))
    if (locked) throw new Refused(`${name}()는 아직 배우지 않았어요. 아래 공방에서 ${josa(`"${locked.name}"`, '을', '를')} 사면 쓸 수 있어요.`)
    if (NO_VALUE.includes(name) && args.length) throw new Refused(`${name}()는 괄호 안을 비워 두고 써요.`)
    const robot = this.robots[id]
    switch (name) {
      case 'pick': return this.pick(robot, args)
      case 'give': return this.give(robot)
      case 'step': return this.step(robot, args)
      case 'orders': return this.look(robot, () => new Tuples(this.board().map(({ id, home, price, weight }) => [id, home, price, weight])))
      case 'paths': return this.look(robot, () => new Tuples(near(robot.x, robot.y).filter(([x, y]) => this.map.open.has(key(x, y)))))
      case 'sign': return this.look(robot, () => this.homeAt(robot)?.name ?? null)
    }
    return this.look(robot, () => this.picture())
  }

  private *step(robot: Bot, args: unknown[]): Command {
    if (args.length === 1 && Array.isArray(args[0])) throw new Refused('step()에는 x와 y를 따로 넣어요. 자리 하나에 묶여 있으면 별을 붙여 풀어요. 예: step(*자리)')
    const [x, y] = args
    if (args.length !== 2 || !Number.isInteger(x) || !Number.isInteger(y)) throw new Refused('step(x, y)에는 옆 칸의 번호 두 개를 정수로 넣어요. 예: step(1, 0)')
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
    yield this.act(robot, 'move', MS.step * (this.owned.has('shoes') ? SHOES : 1) * (swim ? SWIM : 1), swim ? { kind: 'swim' } : {})
    return true
  }

  private *pick(robot: Bot, args: unknown[]): Command {
    const [number] = args
    if (args.length !== 1 || !Number.isInteger(number)) throw new Refused('pick()에는 소포 번호 하나를 넣어요. 번호는 orders()가 알려 주는 것의 맨 앞에 있어요.')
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
    const home = this.homeAt(robot)
    const held = this.held[robot.id]
    const mine = held.filter((parcel) => parcel.home === home?.name)
    if (!mine.length) return yield* this.fail(robot, !home ? 'no-home' : held.length ? 'wrong-home' : 'empty')
    this.held[robot.id] = held.filter((parcel) => parcel.home !== home!.name)
    const amount = mine.reduce((sum, parcel) => sum + parcel.price, 0)
    this.coins += amount
    this.earned += amount
    this.income.push([this.time, amount])
    while (this.income[0][0] < this.time - RATE_WINDOW) this.income.shift()
    this.count('gives', mine.length)
    this.count(`gave-${home!.name}`, mine.length)
    yield this.act(robot, 'give', MS.hand, { kind: home!.name, amount, load: this.held[robot.id].length })
    return true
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

  private count(name: string, by = 1) { this.counts[name] = (this.counts[name] ?? 0) + by }
  private homeAt({ x, y }: Bot) { return this.map.homes.find((home) => home.x === x && home.y === y) }
  private size() { return RINGS.slice(1).filter(({ id }) => this.owned.has(id)).length }

  private addRobot() {
    this.robots.push({ id: this.robots.length, x: 0, y: 0, dir: 's', doing: 'idle', busyUntil: this.time })
    this.held.push([])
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
    return this.slots.map((slot, i) => ({ ...slot, i }))
      .filter(({ ship }) => ship <= this.ship())
      .sort((a, b) => a.order - b.order)
      .map(({ home, ring, ship, i }) => ({ id: ship * 100 + i + 1, home, price: between(RINGS[ring].price, 17, i, ship), weight: between(WEIGHT, 19, i, ship) }))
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
        nextTide: this.tideFrom === null ? null : TIDE.every - ((this.time - this.tideFrom) % TIDE.every)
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
      decor: [],
      dayPart: (this.time / DAY + 0.3) % 1
    }
  }
}

/** 부두의 소포를 보고 한 걸음만 뗀다. 배달은 스스로 짠다. */
const FIRST_CODE = `for order in orders():
    print(order)
step(1, 0)
`

export const town: IslandKind<Town> = {
  id: 'town', name: '갈림길 섬', money: '조개', friends: FRIENDS, firstCode: FIRST_CODE, upgrades: UPGRADES, goals: GOALS,
  create: () => new Town(),
  load: (saved) => Town.load(saved)
}
