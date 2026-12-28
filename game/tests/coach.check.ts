import assert from 'node:assert/strict'
import { test } from 'node:test'
import { open } from '../scripts/node-engine.ts'
import { World } from '../engine/world.ts'
import { SITUATIONS } from '../src/content/index.ts'
import { Coach } from '../src/coach.ts'

/** 섬에서 코드를 seconds초 돌리며 나온 도움말들 */
async function tips(code: string, buys: string[], seconds: number, codes: string[] = [], late: string[] = []) {
  const world = new World()
  world.coins = 1e6
  const game = open(world)
  for (const id of buys) assert.ok(await game.buy(id), id)
  const coach = new Coach()
  const found: string[] = []
  const all = [code, ...codes]
  for (let i = 0; i < all.length; i++) await game.apply(i, all[i])
  coach.applied(0)
  for (let s = 0; s < seconds; s++) {
    if (s === 5) for (const id of late) assert.ok(await game.buy(id), id)
    await game.advance(1000)
    coach.hear(world.takeEvents(), {
      time: world.time, owned: [...world.owned], goal: world.goal, shop: world.shop(), prices: world.prices(), fullPrices: world.fullPrices(),
      robots: game.runners.map(({ working }) => ({ working }))
    } as never, world.width, world.height)
    if (coach.tip && !found.includes(coach.tip)) found.push(coach.tip)
  }
  for (const id of found) assert.ok(SITUATIONS[id], id)
  return found
}

const grid = (seed: string) => `while True:\n    for y in range(height):\n        for x in range(width):\n            goto(x, y)\n            harvest()\n            plant(${seed})`

test('막힌 상황을 알아챈다', async () => {
  const cases: [string, string[], string, string[]?, string[]?][] = [
    ['harvest()', [], 'finished'],
    ['harvest()\nwait(8)', [], 'finished'],
    ['while True:\n    goto(3, 0)\n    harvest()', ['walk'], 'outside'],
    ['while True:\n    harvest()', ['walk'], 'oneTile'],
    ['while True:\n    for x in range(3):\n        goto(x, 0)\n        harvest()\n    wait(4)', ['walk'], 'oldSize', [], ['field2']],
    ['while True:\n    for x in range(3):\n        for y in range(3):\n            goto(x, y)\n            harvest()', ['walk', 'field2', 'wheat'], 'onlyBerry'],
    ['while True:\n    for x in (0, 1):\n        goto(x, 0)\n        harvest()', ['walk', 'field2'], 'unripe']
  ]
  for (const [code, buys, id, codes, late] of cases) assert.deepEqual(await tips(code, buys, 140, codes, late), [id], code)
})

test('잘 도는 코드에는 말을 걸지 않는다', async () => {
  assert.deepEqual(await tips(grid('["wheat", "carrot", "pumpkin"][y % 3]'), ['walk', 'field2', 'wheat', 'field3', 'bench', 'carrot', 'pumpkin'], 200), [])
  assert.deepEqual(await tips('while True:\n    harvest()', [], 200), [])
})

test('새 코드를 넣으면 도움말을 치우고, 같은 말은 한동안 다시 하지 않는다', () => {
  const coach = new Coach()
  for (let i = 0; i < 3; i++) coach.failed(2, 1000)
  assert.equal(coach.tip, 'sameError')
  coach.applied(2000)
  assert.equal(coach.tip, null)
  coach.tell('sameError', 60000)
  assert.equal(coach.tip, null)
})

test('밭을 넓힌 뒤 값이 떨어져 덜 벌면 코드가 아니라 값을 먼저 말한다', async () => {
  assert.deepEqual(await tips(grid('"wheat"'), ['walk', 'field2', 'wheat', 'field3', 'bench'], 200), ['crowded'])
  assert.deepEqual(await tips(grid('"wheat"'), ['walk', 'field2', 'hands1', 'legs1', 'wheat', 'carrot'], 200, [], ['field3']), ['cheap'])

  const coach = new Coach(), wheat = (price: number, field: string[]) => {
    const events = [{ at: 1000, type: 'harvest', kind: 'wheat', robot: 0, x: 0, y: 0 }]
    coach.hear(events as never, { time: 1000, owned: field, goal: 0, shop: [], prices: { berry: 10, wheat: price }, fullPrices: { berry: 10, wheat: 30 }, robots: [{ working: 'running' }] } as never, 5, 5)
    coach.tell('slower', 1000)
    const { tip } = coach
    coach.applied(1000)
    return tip
  }
  assert.deepEqual([wheat(29, ['field3']), wheat(15, ['field3'])], ['slower', 'crowded'])
})
