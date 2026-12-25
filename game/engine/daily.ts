// 날마다 다시 올 거리: 오늘의 물길과 교역 배. 섬과 따로 돌고, 코드는 trial.ts가 돌린다. 글은 src/content/daily.ts에 있다.
import { Refused, Tuples } from './island.ts'
import { dice } from './town-map.ts'
import { RIVER } from './town-numbers.ts'
import { makeSea } from './town-river.ts'
import type { Trial, TrialResult } from './trial.ts'

// --- 날짜 --------------------------------------------------------------
// 때(ms)가 아니라 이 컴퓨터의 날짜 글자('2026-12-25')로 센다. 하루가 23시간이거나 25시간인 날도, 시간대를 옮긴 날도 날짜는 하나다.

const two = (n: number) => String(n).padStart(2, '0')

export function dayOf(now: number) {
  const at = new Date(now)
  return `${String(at.getFullYear()).padStart(4, '0')}-${two(at.getMonth() + 1)}-${two(at.getDate())}`
}

/** 날짜의 번호. 하루에 1씩 는다. 날짜가 아니면 null */
function numberOf(day: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) return null
  const at = Date.parse(`${day}T00:00:00Z`)
  return Number.isNaN(at) || new Date(at).toISOString().slice(0, 10) !== day ? null : at / 86400000
}

/** from에서 to까지 며칠인지 */
export const daysBetween = (from: string, to: string) => numberOf(to)! - numberOf(from)!

/** 오늘부터 거꾸로 며칠. 지난 물길도 그대로 다시 탈 수 있다. */
export const recentDays = (now: number, count = 7) => {
  const today = numberOf(dayOf(now))!
  return Array.from({ length: count }, (_, i) => new Date((today - i) * 86400000).toISOString().slice(0, 10))
}

/** 쉬운 코드로 가장 좋은 것의 이만큼을 넘으면 고쳐 볼 거리가 없어서 다시 뽑는다. */
const ROOM_TO_GROW = 0.9
const MOST_ROLLS = 60

// --- 오늘의 물길 --------------------------------------------------------

/** calm: 섬의 해류와 같은 규칙. few: 물길을 turns번까지만 바꾼다. wide: 한 번에 reach칸까지 옮긴다. small: 첫 섬에서 타는 작은 물길 */
export type RiverKind = 'calm' | 'few' | 'wide' | 'small'
const RIVER_KINDS: RiverKind[] = ['calm', 'few', 'wide']
const FEW_TURNS = 6
const WIDE_REACH = 2
const SMALL = { lanes: 3, length: 8 }
/** 한 번만 옮겨서는 이만큼을 넘지 못하게 뽑는다. 처음 코드가 한 번 옮긴다. */
const SMALL_ROOM = 0.75
/** 칸이 적어서 조건에 맞는 물길이 드물다. */
const SMALL_ROLLS = 600

export type DayRiver = {
  day: string
  kind: RiverKind
  /** sea[물길][칸]의 조개 수. 해류와 같은 표 */
  sea: number[][]
  /** 물길을 바꿀 수 있는 횟수. few가 아닌 날은 칸 수와 같아서 모자라지 않는다. */
  turns: number
  /** 한 번에 옮길 수 있는 물길 수 */
  reach: number
  /** 가장 좋은 길로 건지는 조개 */
  best: number
}

/** 그날의 물길. 날짜로만 정해져서 누구에게나, 언제 열어도 같다. */
export function riverOf(day: string): DayRiver {
  const number = numberOf(day)
  if (number === null) throw new Error('날짜가 아니다')
  const kind = RIVER_KINDS[number % RIVER_KINDS.length] ?? 'calm'
  const turns = kind === 'few' ? FEW_TURNS : RIVER.length
  const reach = kind === 'wide' ? WIDE_REACH : 1
  for (let roll = 0; ; roll++) {
    const sea = makeSea(number, 0, roll), best = bestRide(sea, turns, reach)
    if (nearRide(sea, turns, reach) <= best * ROOM_TO_GROW || roll === MOST_ROLLS) return { day, kind, sea, turns, reach, best }
  }
}

/** 첫 섬에서 타는 그날의 작은 물길. 한 번만 옮겨도 조개가 있고, 여러 번 옮길수록 더 건진다. */
export function smallRiverOf(day: string): DayRiver {
  const number = numberOf(day)
  if (number === null) throw new Error('날짜가 아니다')
  const { lanes, length } = SMALL
  for (let roll = 0; ; roll++) {
    const sea = makeSea(number, 1, roll).slice(0, lanes).map((lane) => lane.slice(0, length)), best = bestRide(sea, length, 1)
    // 어느 물길에 있어도 빈손으로 끝나지는 않게 한다.
    const some = sea.every((lane) => lane.slice(2).some((shells) => shells > 0))
    if ((some && bestRide(sea, 1, 1) <= best * SMALL_ROOM && nearRide(sea, length, 1) <= best * ROOM_TO_GROW) || roll === SMALL_ROLLS) return { day, kind: 'small', sea, turns: length, reach: 1, best }
  }
}

/** 늘 가운데 물길에서 떠난다. */
export const startOf = (sea: number[][]) => (sea.length - 1) / 2

/** 바로 앞만 보고 큰 쪽으로 가는 코드가 건지는 양 */
export function nearRide(sea: number[][], turns: number, reach: number) {
  let y = startOf(sea), got = 0
  for (let x = 0; x < sea[0].length; x++) {
    let to = y
    if (turns) for (let n = Math.max(0, y - reach); n <= Math.min(sea.length - 1, y + reach); n++) if (sea[n][x] > sea[to][x]) to = n
    if (to !== y) turns--
    y = to
    got += sea[y][x]
  }
  return got
}

export const todayRiver = (now: number) => riverOf(dayOf(now))

/** 끝에서부터, 칸과 물길과 남은 횟수마다 앞으로 가장 많이 건질 수 있는 양을 적는다. */
function rest(sea: number[][], turns: number, reach: number) {
  const tables = [sea.map(() => Array(turns + 1).fill(0) as number[])]
  for (let x = sea[0].length - 1; x >= 0; x--) {
    const after = tables[0]
    tables.unshift(sea.map((_, y) => after[y].map((_, left) => Math.max(...ways(sea, y, left, reach).map(([to, still]) => sea[to][x] + after[to][still])))))
  }
  return tables
}

/** 갈 수 있는 물길과 그 뒤에 남는 횟수. 그대로 가는 길이 맨 앞이다. */
const ways = (sea: number[][], y: number, left: number, reach: number) =>
  [[y, left], ...left ? sea.flatMap((_, to) => to !== y && Math.abs(to - y) <= reach ? [[to, left - 1]] : []) : []]

export const bestRide = (sea: number[][], turns: number, reach: number) => rest(sea, turns, reach)[0][startOf(sea)][turns]

/** 가장 좋은 길 하나. 칸마다 있는 물길이다. 똑같이 좋으면 물길을 바꾸지 않는다. */
export function bestPath({ sea, turns, reach }: Pick<DayRiver, 'sea' | 'turns' | 'reach'>) {
  const tables = rest(sea, turns, reach)
  let y = startOf(sea), left = turns
  return sea[0].map((_, x) => {
    [y, left] = ways(sea, y, left, reach).find(([to, still]) => sea[to][x] + tables[x + 1][to][still] === tables[x][y][left])!
    return y
  })
}

/** 이만큼을 넘게 탄 물길에서만 가장 좋은 길을 볼 수 있다. */
const TRIES_FIRST = 3
export const canCompare = (ride: { tries: number } | undefined) => (ride?.tries ?? 0) > TRIES_FIRST

/** 물길 하나를 한 번 타 보기. river()와 drift()는 섬의 것과 똑같이 쓴다. moves는 칸마다 { lane, shells } */
export function riverTrial(river: DayRiver): Trial<{ lane: number; shells: number }> {
  const { sea, reach, best } = river
  const moves: { lane: number; shells: number }[] = []
  const missed: Record<string, number> = {}
  let lane = startOf(sea), turns = river.turns, got = 0
  return {
    commands: ['river', 'drift'], values: { turns, reach }, best, moves, missed,
    score: () => got,
    over: () => moves.length === sea[0].length,
    command(name, args) {
      if (name === 'river') {
        if (args.length) throw new Refused('river()의 괄호 안에는 아무것도 넣지 않아요.')
        return sea.map((each) => each.slice(moves.length))
      }
      const [turn] = args
      if (args.length !== 1 || !Number.isInteger(turn) || Math.abs(turn as number) > reach) {
        throw new Refused(reach === 1
          ? 'drift()에는 -1, 0, 1 가운데 하나를 넣어요. -1은 위쪽 물길, 0은 그대로, 1은 아래쪽 물길이에요.'
          : `오늘의 drift()에는 -${reach}부터 ${reach}까지의 정수를 넣어요. 0보다 작으면 위쪽, 크면 아래쪽 물길이에요.`)
      }
      const to = Math.min(sea.length - 1, Math.max(0, lane + (turn as number)))
      // 더 못 바꿔도 멈추지 않고 그대로 떠내려간다.
      if (to !== lane && !turns) missed.turns = (missed.turns ?? 0) + 1
      else if (to !== lane) { lane = to; turns-- }
      const shells = sea[lane][moves.length]
      got += shells
      moves.push({ lane, shells })
      return shells
    }
  }
}

// --- 교역 배 ------------------------------------------------------------

/** 배를 보낸 뒤 다음 배가 오기까지의 날 */
export const SHIP_DAYS = 3
/** 가장 좋은 짐의 1%마다 받는 조개 */
const SHIP_PAY = 10

/** many: 짐을 가장 많이. price: 값의 합을 가장 크게. few: 값의 합을 가장 크게 하되 most개까지만 */
export type ShipKind = 'many' | 'price' | 'few'
const SHIP_KINDS: ShipKind[] = ['many', 'price', 'few']
const GOODS = ['귤', '담요', '등불', '유리병', '그물', '꿀', '찻잔', '모자', '종이배', '화분', '피리', '소금']
const ROOM = 20
const FEW_GOODS = 4

export type Good = { id: number; name: string; price: number; weight: number }
export type ShipOrder = {
  number: number
  kind: ShipKind
  goods: Good[]
  /** 실을 수 있는 무게 */
  room: number
  /** 실을 수 있는 개수. few가 아니면 짐의 수와 같아서 모자라지 않는다. */
  most: number
  best: number
}

/** number번째 교역 배의 주문. 번호로만 정해진다. */
export function shipOrder(number: number): ShipOrder {
  const kind = SHIP_KINDS[number % SHIP_KINDS.length]
  const most = kind === 'few' ? FEW_GOODS : GOODS.length
  for (let roll = 0; ; roll++) {
    const goods = GOODS.map((name, i) => {
      const weight = 1 + Math.floor(dice(91, number, roll, i, 1) * 9)
      // 무거울수록 비싼 편이라, 비싼 것부터 실으면 금방 찬다.
      return { id: i + 1, name, price: 10 + weight * 8 + Math.floor(dice(91, number, roll, i, 0) * 41), weight }
    })
    const order = { number, kind, goods, room: ROOM, most, best: bestLoad(goods, ROOM, most, kind) }
    if (easyLoad(order) <= order.best * ROOM_TO_GROW || roll === MOST_ROLLS) return order
  }
}

/** 한 번 줄 세워 싣는 코드가 얻는 값. 많이 싣는 주문은 줄을 잘 세우는 것이 답이라, 적힌 순서대로만 본다. */
export function easyLoad({ kind, goods, room, most }: ShipOrder) {
  const lines = kind === 'many' ? [goods] : [(good: Good) => good.price, (good: Good) => good.price / good.weight].map((key) => [...goods].sort((a, b) => key(b) - key(a)))
  return Math.max(...lines.map((line) => {
    let left = room, count = 0, score = 0
    for (const good of line) if (good.weight <= left && count < most) { left -= good.weight; count++; score += worth(kind, good) }
    return score
  }))
}

const worth = (kind: ShipKind, good: Good) => (kind === 'many' ? 1 : good.price)

export function bestLoad(goods: Good[], room: number, most: number, kind: ShipKind) {
  const best = Array.from({ length: most + 1 }, () => Array(room + 1).fill(0) as number[])
  for (const good of goods) {
    for (let count = most; count > 0; count--) {
      for (let left = room; left >= good.weight; left--) {
        best[count][left] = Math.max(best[count][left], best[count - 1][left - good.weight] + worth(kind, good))
      }
    }
  }
  return best[most][room]
}

/** 배에 한 번 실어 보기. goods()로 짐을 보고 load(번호)로 싣는다. moves는 실은 차례대로 { id } */
export function shipTrial({ kind, goods, room, most, best }: ShipOrder): Trial<{ id: number }> {
  const moves: { id: number }[] = []
  const missed: Record<string, number> = {}
  let left = room, score = 0
  const miss = (why: string) => { missed[why] = (missed[why] ?? 0) + 1; return false }
  return {
    commands: ['goods', 'load'], values: { room, most }, best, moves, missed,
    score: () => score,
    over: () => false,
    command(name, args) {
      if (name === 'goods') {
        if (args.length) throw new Refused('goods()의 괄호 안에는 아무것도 넣지 않아요.')
        return new Tuples(goods.filter(({ id }) => !moves.some((each) => each.id === id)).map((each) => [each.id, each.name, each.price, each.weight]))
      }
      const [id] = args
      if (args.length !== 1 || !Number.isInteger(id)) throw new Refused('load()에는 짐의 번호 하나를 넣어요. 번호는 goods()가 주는 묶음의 첫째 값이에요. 예: load(3)')
      const good = goods.find((each) => each.id === id)
      if (!good) return miss('none')
      if (moves.some((each) => each.id === id)) return miss('twice')
      if (moves.length === most) return miss('most')
      if (good.weight > left) return miss('heavy')
      left -= good.weight
      score += worth(kind, good)
      moves.push({ id: good.id })
      return true
    }
  }
}

// --- 저장 --------------------------------------------------------------

export type Daily = {
  /** 날짜마다 가장 잘 탄 기록과 탄 횟수 */
  river: Record<string, { got: number; tries: number }>
  riverCode: string | null
  /** 첫 섬의 작은 물길. 큰 물길의 기록과 섞지 않는다. */
  small: Daily['river']
  smallCode: string | null
  /** number: 지금 배의 번호. sentOn: 앞 배를 보낸 날. best: 이번 배에 가장 잘 실은 기록 */
  ship: { number: number; sentOn: string | null; best: number; code: string | null }
}

const count = (value: unknown) => (Number.isSafeInteger(value) && (value as number) >= 0 ? (value as number) : 0)
const text = (value: unknown) => (typeof value === 'string' ? value : null)

function rides(saved: unknown) {
  const found: Daily['river'] = {}
  for (const [day, each] of Object.entries((saved ?? {}) as Daily['river'])) {
    if (numberOf(day) !== null && count(each?.tries)) found[day] = { got: count(each.got), tries: each.tries }
  }
  return found
}

/** 저장을 읽는다. 없거나 깨진 칸은 비운다. 시계가 앞서 있을 때 보낸 배는 오늘 보낸 것으로 당겨, 다음 배가 몇 년 뒤에 오지 않게 한다. */
export function openDaily(saved: unknown, now: number): Daily {
  const from = (saved ?? {}) as Partial<Daily>
  const sent = text(from.ship?.sentOn), today = dayOf(now)
  const sentOn = sent === null || numberOf(sent) === null ? null : daysBetween(today, sent) > 0 ? today : sent
  return { river: rides(from.river), riverCode: text(from.riverCode), small: rides(from.small), smallCode: text(from.smallCode), ship: { number: count(from.ship?.number), sentOn, best: count(from.ship?.best), code: text(from.ship?.code) } }
}

/** 탄 결과를 그 물길의 날짜에 적는다. 타는 동안 자정이 지나도 떠난 날의 기록이다. 오늘의 최고 기록을 넘었으면 true */
export function recordRiver(daily: Daily, day: string, { score }: Pick<TrialResult, 'score'>, of: 'river' | 'small' = 'river') {
  const was = daily[of][day]
  daily[of][day] = { got: Math.max(score, was?.got ?? 0), tries: (was?.tries ?? 0) + 1 }
  return score > (was?.got ?? 0)
}

/** 배가 와 있는지. 온 배는 보낼 때까지 기다린다. */
export const shipHere = ({ ship }: Daily, now: number) => ship.sentOn === null || daysBetween(ship.sentOn, dayOf(now)) >= SHIP_DAYS

export function recordShip(daily: Daily, { score }: Pick<TrialResult, 'score'>) {
  const better = score > daily.ship.best
  if (better) daily.ship.best = score
  return better
}

/** 가장 잘 실은 기록으로 배를 보낸다. id와 amount는 섬의 thank()에 그대로 넣는다. 아직 실은 것이 없거나 배가 없으면 null */
export function sendShip(daily: Daily, now: number) {
  const { ship } = daily
  if (!ship.best || !shipHere(daily, now)) return null
  const today = dayOf(now)
  const sent = { id: `ship-${ship.number}-${today}`, amount: percentOf(ship.best, shipOrder(ship.number).best) * SHIP_PAY }
  daily.ship = { number: ship.number + 1, sentOn: today, best: 0, code: ship.code }
  return sent
}

/** 가장 좋은 것의 몇 %인지. 내림이라서 100은 정말 가장 좋을 때만 나온다. */
export const percentOf = (score: number, best: number) => Math.min(100, Math.floor((score * 100) / best))
