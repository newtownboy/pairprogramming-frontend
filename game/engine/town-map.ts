import { FIRST, RINGS, TIDE } from './town-numbers.ts'

export type Spot = [x: number, y: number]
export type Home = { name: string; x: number; y: number; ring: number }
/** open: 길인 칸(집과 부두 포함). wet은 물때마다 다르다. */
export type TownMap = { width: number; height: number; open: Set<string>; homes: Home[]; old: { width: number; height: number } }

export const key = (x: number, y: number) => `${x},${y}`
const SIDES: Spot[] = [[1, 0], [0, 1], [-1, 0], [0, -1]]

/** 같은 수를 넣으면 늘 같은 0~1이 나온다. 부르는 차례와 상관없어서 화면이 몇 번을 물어도 섬이 달라지지 않는다. */
export function dice(...numbers: number[]) {
  let h = 0x9e3779b9
  for (const n of numbers) {
    h = Math.imul(h ^ n, 0x85ebca6b)
    h ^= h >>> 13
    h = Math.imul(h, 0xc2b2ae35)
    h ^= h >>> 16
  }
  return (h >>> 0) / 4294967296
}

export const near = (x: number, y: number) => SIDES.map(([dx, dy]): Spot => [x + dx, y + dy])

/** 부두에서 닿는 칸마다 가장 짧은 걸음 수. blocked인 칸은 지나지 않는다. */
export function distances(map: TownMap, blocked: Set<string> = new Set(), from: Spot = [0, 0]) {
  const far = new Map([[key(...from), 0]])
  const queue = [from]
  for (const [x, y] of queue) {
    for (const [nx, ny] of near(x, y)) {
      const next = key(nx, ny)
      if (!map.open.has(next) || blocked.has(next) || far.has(next)) continue
      far.set(next, far.get(key(x, y))! + 1)
      queue.push([nx, ny])
    }
  }
  return far
}

/** size: 0이면 첫 마을, 1이면 한 번 넓힌 마을. 앞 마을을 왼쪽 위에 그대로 두고 둘레에 새 길을 낸다. */
export function makeMap(size: number, seed: number): TownMap {
  if (size === 0) {
    const map: TownMap = { width: FIRST[0].length, height: FIRST.length, open: new Set(), homes: [], old: { width: 0, height: 0 } }
    FIRST.forEach((row, y) => [...row].forEach((letter, x) => {
      if (letter !== '#') map.open.add(key(x, y))
      if (/[A-Z]/.test(letter)) map.homes.push({ name: letter, x, y, ring: 0 })
    }))
    map.homes.sort((a, b) => (a.name < b.name ? -1 : 1))
    return map
  }
  const old = makeMap(size - 1, seed)
  const { width, height, homes: count } = RINGS[size]
  const map: TownMap = { width, height, open: new Set(old.open), homes: [...old.homes], old: { width: old.width, height: old.height } }
  let n = 0
  const roll = () => dice(seed, size, n++)
  const isNew = (x: number, y: number) => x >= old.width || y >= old.height
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height

  // 짝수 칸을 잇는 미로. 앞 마을의 길에서 뻗어 나간다.
  const stack: Spot[] = []
  for (let y = 0; y < old.height; y += 2) for (let x = 0; x < old.width; x += 2) stack.push([x, y])
  while (stack.length) {
    const [x, y] = stack[stack.length - 1]
    const ways = SIDES.map(([dx, dy]): Spot => [x + dx * 2, y + dy * 2]).filter(([nx, ny]) => inside(nx, ny) && !map.open.has(key(nx, ny)))
    if (!ways.length) { stack.pop(); continue }
    const [nx, ny] = ways[Math.floor(roll() * ways.length)]
    map.open.add(key((x + nx) / 2, (y + ny) / 2)).add(key(nx, ny))
    stack.push([nx, ny])
  }
  // 바위를 조금 치워 돌아가는 길을 만든다. 길이 하나뿐이면 가장 짧은 길을 찾을 까닭이 없다.
  const fresh: Spot[] = []
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!isNew(x, y)) continue
      if ((x + y) % 2 && roll() < 0.22) map.open.add(key(x, y))
      if (map.open.has(key(x, y))) fresh.push([x, y])
    }
  }
  while (map.homes.length < old.homes.length + count) {
    const [x, y] = fresh[Math.floor(roll() * fresh.length)]
    // 집끼리 붙어 있으면 지나가다 문패를 헷갈린다.
    if (map.homes.some((home) => Math.abs(home.x - x) + Math.abs(home.y - y) < 3)) continue
    map.homes.push({ name: String.fromCharCode(65 + map.homes.length), x, y, ring: size })
  }
  return map
}

/** turn번째 물때에 잠기는 칸. 첫 마을은 잠기지 않고, 마른 길로 모든 집에 갈 수 있게 남긴다. */
export function wetSpots(map: TownMap, turn: number, seed: number) {
  const wet = new Set<string>()
  if (turn < 1) return wet
  const homes = map.homes.map(({ x, y }) => key(x, y))
  const first = RINGS[0]
  const spots = [...map.open].filter((spot) => {
    const [x, y] = spot.split(',').map(Number)
    return (x >= first.width || y >= first.height) && !homes.includes(spot)
  })
  const order = spots.map((spot, i): [number, string] => [dice(seed, 7, turn, i), spot]).sort((a, b) => a[0] - b[0])
  for (const [, spot] of order) {
    if (wet.size >= spots.length * TIDE.share) break
    wet.add(spot)
    const dry = distances(map, wet)
    if (!homes.every((home) => dry.has(home))) wet.delete(spot)
  }
  return wet
}
