import { UPGRADES } from './numbers.ts'
import type { World } from './world.ts'

/** 다음에 해 볼 일. 하나씩 차례로 보여 준다. 글과 힌트는 src/content/hints.ts의 GOAL_TEXTS에 있다. */
export type Goal = {
  id: string
  done(world: World): boolean
  /** 셀 수 있는 목표면 지금까지와 끝 */
  count?(world: World): [now: number, need: number]
}

const has = (id: string) => (world: World) => world.owned.has(id)
const visited = (world: World) => Math.max(...world.visited.map((each) => each.size))
const kinds = (world: World) => new Set(world.recentKinds.filter(([at]) => at > world.time - 60000).map(([, kind]) => kind)).size

const counted = (id: string, now: (world: World) => number, need: number): Goal => ({ id, done: (world) => now(world) >= need, count: (world) => [now(world), need] })
/** 사면 끝나는 목표는 모은 코인을 센다. */
const saving = (id: string) => ({ id, count: (world: World): [number, number] => [world.coins, UPGRADES.find((each) => each.id === id)!.cost] })

export const GOALS: Goal[] = [
  { id: 'first', done: (world) => (world.counts.harvests ?? 0) >= 1 },
  counted('loop', (world) => world.counts.harvests ?? 0, 5),
  { ...saving('walk'), done: has('walk') },
  counted('row', visited, 3),
  { ...saving('field2'), done: has('field2') },
  counted('grid', visited, 9),
  counted('wheat', (world) => world.counts['sold-wheat'] ?? 0, 5),
  { ...counted('field3', visited, 25), done: (world) => world.owned.has('field3') && visited(world) >= 25 },
  counted('mix', kinds, 3),
  counted('prices', (world) => world.counts['used-prices'] ?? 0, 10),
  counted('feast', (world) => world.counts['sold-feast'] ?? 0, 5),
  counted('rich', (world) => world.rate(), 3000),
  { id: 'team', count: (world) => world.robots.length < 3 ? [world.robots.length, 3] : [world.rate(), 6000], done: (world) => world.robots.length >= 3 && world.visited.every((each) => each.size >= 5) && world.rate() >= 6000 },
  { ...saving('lighthouse'), done: has('lighthouse') }
]

/** 끝낸 목표를 넘기고 방금 끝낸 것들의 id를 돌려준다. */
export function passGoals(world: World) {
  const passed: string[] = []
  while (GOALS[world.goal]?.done(world)) {
    passed.push(GOALS[world.goal++].id)
    // 손님 배 목표는 그 목표가 나온 뒤에 판 것만 센다.
    if (GOALS[world.goal]?.id === 'feast') world.counts['sold-feast'] = 0
  }
  return passed
}
