import { UPGRADES } from './numbers.ts'
import type { Goal } from './island.ts'
import type { World } from './world.ts'

const has = (id: string) => (world: World) => world.owned.has(id)
const visited = (world: World) => Math.max(...world.visited.map((each) => each.size))
const kinds = (world: World) => new Set(world.recentKinds.filter(([at]) => at > world.time - 60000).map(([, kind]) => kind)).size

/** 값을 보고 가장 비싼 것을 심은 횟수. 한 작물만 심었으면 값을 본 것인지 알 수 없어 마지막 하나를 남겨 둔다. */
const picks = ({ counts }: World) => Math.min(counts['picked-best'] ?? 0, Object.keys(counts).filter((each) => each.startsWith('best-')).length > 1 ? 10 : 9)

const counted = (id: string, now: (world: World) => number, need: number): Goal<World> => ({ id, done: (world) => now(world) >= need, count: (world) => [now(world), need] })
/** 사면 끝나는 목표는 모은 코인을 센다. */
const saving = (id: string) => ({ id, count: (world: World): [number, number] => [world.coins, UPGRADES.find((each) => each.id === id)!.cost] })

/** 첫 섬의 목표. 글과 힌트는 src/content/hints.ts의 GOAL_TEXTS에 있다. */
export const GOALS: Goal<World>[] = [
  { id: 'first', done: (world) => (world.counts.harvests ?? 0) >= 1 },
  counted('loop', (world) => world.counts.harvests ?? 0, 5),
  { ...saving('walk'), done: has('walk') },
  counted('row', visited, 3),
  { ...saving('field2'), done: has('field2') },
  counted('grid', visited, 9),
  counted('wheat', (world) => world.counts['sold-wheat'] ?? 0, 5),
  { ...counted('field3', visited, 25), done: (world) => world.owned.has('field3') && visited(world) >= 25 },
  counted('mix', kinds, 3),
  counted('prices', picks, 10),
  // 손님 배 목표는 그 목표가 나온 뒤에 판 것만 센다.
  { ...counted('feast', (world) => world.counts['sold-feast'] ?? 0, 5), begin: (world) => { world.counts['sold-feast'] = 0 } },
  counted('rich', (world) => world.steadyRate(), 3000),
  { id: 'team', count: (world) => world.robots.length < 3 ? [world.robots.length, 3] : [world.steadyRate(), 6000], done: (world) => world.robots.length >= 3 && world.visited.every((each) => each.size >= 5) && world.steadyRate() >= 6000 },
  { ...saving('lighthouse'), done: has('lighthouse') }
]
