// 처음 하는 사람이 실제로 막혔던 실수를 그대로 넣어 본다.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Island } from '../engine/island.ts'
import { GOALS } from '../engine/goals.ts'
import { passGoals } from '../engine/island.ts'
import { Town, town } from '../engine/town.ts'
import { wanted } from '../engine/wanted.ts'
import { farm, World } from '../engine/world.ts'
import { open } from '../scripts/node-engine.ts'
import { Coach } from '../src/coach.ts'
import { GOAL_TEXTS, SITUATIONS, TOWN_GOAL_TEXTS } from '../src/content/index.ts'

const PRICES = GOALS.findIndex((each) => each.id === 'prices')
const SEEDS = ['walk', 'field2', 'wheat', 'carrot', 'pumpkin', 'market']

/** 비싼 것 골라 심기를 하고 있는 섬에서 pick으로 고른 것을 심는다. */
async function planting(pick: string, minutes: number) {
  const world = new World()
  world.coins = 1e6
  world.goal = PRICES
  const game = open(world), coach = new Coach()
  for (const id of SEEDS) assert.ok(await game.buy(id), id)
  const code = `n = 0\nwhile True:\n    for y in range(height):\n        for x in range(width):\n            goto(x, y)\n            if harvest():\n                n += 1\n                ${pick}`
  await game.apply(0, code)
  coach.applied(0, [code])
  let passed = false
  const tips = new Set<string>()
  for (let s = 0; s < minutes * 60; s++) {
    await game.advance(1000)
    passed ||= passGoals(world, GOALS).includes('prices')
    coach.hear(world.takeEvents(), { time: world.time, owned: [...world.owned], goal: world.goal, shop: world.shop(), prices: world.prices(), fullPrices: world.fullPrices(), robots: game.runners.map(({ working }) => ({ working })) } as never, world.width, world.height)
    if (coach.tip) tips.add(coach.tip)
  }
  assert.equal(game.runners[0].problem, null, game.runners[0].problem?.message)
  return { passed, tips, count: GOALS[PRICES].count!(world), world }
}

test('비싼 것 골라 심기: 값이 가장 큰 것을 골라야 통과한다', async () => {
  for (const pick of ['plant(max(prices(), key=prices().get))', 'table = prices()\n                plant(max(table, key=table.get))']) {
    const { passed, tips } = await planting(pick, 5)
    assert.ok(passed, pick)
    assert.ok(!tips.has('notBest'), pick)
  }
})

test('비싼 것 골라 심기: 이름으로 고르거나 값을 보지 않으면 통과하지 못하고, 까닭을 알려 준다', async () => {
  const byName = await planting('plant(max(prices()))', 10)
  assert.equal(byName.passed, false)
  assert.ok(byName.count[0] < 10)
  assert.ok(byName.tips.has('notBest'), [...byName.tips].join())
  assert.match(SITUATIONS.notBest.hint.ask, /max\(prices\(\)\)/)
  for (const pick of ['prices()\n                plant(["wheat", "carrot", "pumpkin"][n % 3])', 'plant(["wheat", "carrot", "pumpkin"][n % 3])', 'plant(min(prices(), key=prices().get))']) {
    assert.equal((await planting(pick, 10)).passed, false, pick)
  }
})

test('비싼 것 골라 심기: 한 작물만 가장 비쌀 때는 횟수가 차도 마지막 하나가 남는다', () => {
  const world = new World(), count = () => GOALS[PRICES].count!(world)
  Object.assign(world.counts, { 'picked-best': 30, 'best-wheat': 30 })
  assert.deepEqual(count(), [9, 10])
  assert.equal(GOALS[PRICES].done(world), false)
  world.counts['best-carrot'] = 1
  assert.equal(GOALS[PRICES].done(world), true)
})

test('이미 이 목표를 지난 저장은 그대로 이어진다', () => {
  const world = new World()
  world.goal = PRICES + 1
  world.counts['used-prices'] = 10
  const again = farm.load(JSON.parse(JSON.stringify(world.save())))
  passGoals(again, GOALS)
  assert.equal(again.goal, PRICES + 1)
  assert.equal(again.counts['used-prices'], 10)
})

test('1분 안에 세 가지 팔기: 줄마다 다르게 심는 것만으로 통과한다', async () => {
  const world = new World()
  world.coins = 1e6
  world.goal = GOALS.findIndex((each) => each.id === 'mix')
  const game = open(world)
  for (const id of ['walk', 'field2', 'wheat', 'carrot']) await game.buy(id)
  await game.apply(0, 'while True:\n    for y in range(3):\n        for x in range(3):\n            goto(x, y)\n            if harvest():\n                if y == 0:\n                    plant("wheat")\n                if y == 1:\n                    plant("carrot")')
  let passed = false
  for (let s = 0; s < 180 && !passed; s++) { await game.advance(1000); passed = passGoals(world, GOALS).includes('mix') }
  assert.ok(passed)
})

const problemOf = async (island: Island, code: string) => {
  const game = open(island)
  await game.apply(0, code)
  await game.advance(3000)
  return game.runners[0].problem
}

test('오류 설명: 괄호 없는 명령, 다른 섬의 명령, 따옴표 없는 집 이름', async () => {
  const cases: [Island, string, number, RegExp][] = [
    [new World(), 'while True:\n    harvest', 2, /`harvest\(\)`로 고쳐/],
    [new World(), 'harvest', 1, /`harvest\(\)`로 고쳐/],
    [new World(), 'while True:\n    pass', 1, /`harvest\(\)`나/],
    [new World(), 'step(1, 0)', 1, /다른 섬에서 쓰는 명령/],
    [new Town(), 'goto(4, 0)', 1, /`step\(1, 0\)`/],
    [new Town(), 'harvest()', 1, /다른 섬에서 쓰는 명령/],
    [new Town(), 'for order in orders():\n    if order[1] == A:\n        pick(order[0])', 2, /`"A"`로 바꿔/],
    [new Town(), 'for number, home in orders():\n    print(home)', 1, /이름 네 개/],
    [new Town(), 'while True:\n    pass', 1, /`orders\(\)`/]
  ]
  for (const [island, code, line, says] of cases) {
    const problem = await problemOf(island, code)
    assert.match(problem?.message ?? '', says, code)
    assert.equal(problem!.message.split('`').length % 2, 1, code)
    if (!code.includes('pass')) assert.equal(problem!.line, line, code)
  }
  const world = new World()
  world.coins = 1e6
  for (const id of SEEDS) world.buy(id)
  assert.match((await problemOf(world, 'print(max(prices(), key=prices.get))'))!.message, /먼저 `table = prices\(\)`/)
  // 값만 적은 줄이나 값을 담은 줄은 탓하지 않는다.
  for (const code of ['harvest()\nwidth', 'work = harvest\nwork()']) assert.equal(await problemOf(new World(), code), null, code)
})

test('목표에 필요한 물건을 맨 앞에 둘 수 있고, 아직 못 사면 먼저 살 것을 준다', () => {
  const at = (kind: typeof farm | typeof town, id: string, owned: string[]) =>
    wanted(kind as typeof farm, owned, kind.goals.findIndex((each) => each.id === id)).map(({ item, target }) => [item.id, target.id])
  assert.deepEqual(at(farm, 'first', []), [])
  assert.deepEqual(at(farm, 'wheat', ['walk', 'field2']), [['wheat', 'wheat']])
  assert.deepEqual(at(farm, 'prices', ['walk', 'field2', 'wheat', 'carrot']), [['pumpkin', 'market']])
  assert.deepEqual(at(farm, 'prices', ['walk', 'field2', 'wheat', 'pumpkin']), [['market', 'market']])
  assert.deepEqual(at(farm, 'team', ['walk', 'field2', 'field3', 'robot2']), [['field4', 'robot3']])
  assert.deepEqual(at(farm, 'mix', ['walk', 'field2', 'wheat', 'pumpkin']), [])
  assert.deepEqual(at(farm, 'rich', ['walk', 'field2', 'wheat', 'pumpkin', 'field3', 'magnifier']).map(([item]) => item), ['lookout', 'robot2', 'grape'])
  assert.deepEqual(at(town, 'full', ['town2', 'map', 'bag']), [])
  assert.deepEqual(at(town, 'drift', ['town2', 'map']), [['bag', 'raft']])
  // 어느 목표에서나 가게에 정말 있는 물건을 준다.
  for (const kind of [farm, town] as const) for (const goal of kind.goals.keys()) {
    const island = kind.create(), shop = island.shop().map((each) => each.id)
    for (const { item } of wanted(kind as typeof farm, [], goal)) assert.ok(shop.includes(item.id), `${goal} ${item.id}`)
  }
})

test('글: 필요한 물건이 나오는 길을 알려 주고, 가게를 한 이름으로 부른다', () => {
  assert.match(GOAL_TEXTS.prices.text, /호박씨를 사면 시세판/)
  assert.match(GOAL_TEXTS.team.text, /7×7/)
  for (const id of ['field2', 'wheat']) assert.match(GOAL_TEXTS[id].hint.ask, /모두 보기/)
  assert.match(TOWN_GOAL_TEXTS.three.hint.ask, /누르면 번호/)
  assert.match(town.firstCode, /번호, 집, 값, 무게/)
  assert.doesNotMatch(JSON.stringify([GOAL_TEXTS, TOWN_GOAL_TEXTS, SITUATIONS]), /공방/)
})
