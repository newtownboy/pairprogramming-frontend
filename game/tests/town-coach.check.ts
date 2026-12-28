import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Town, town } from '../engine/town.ts'
import { open } from '../scripts/node-engine.ts'
import { CODES, RIDES } from '../scripts/play-town.ts'
import { Coach } from '../src/coach.ts'
import { TOWN_SITUATIONS } from '../src/content/index.ts'

/** 갈림길 섬에서 코드를 seconds초 돌리며 나온 도움말들 */
async function tips(code: string, buys: string[] = [], seconds = 150, friends = 1) {
  const town = new Town()
  town.coins = 1e6
  const game = open(town)
  for (const id of buys) assert.ok(await game.buy(id), id)
  const coach = new Coach()
  const found: string[] = []
  for (let i = 0; i < friends; i++) await game.apply(i, code)
  coach.applied(0)
  for (let s = 0; s < seconds; s++) {
    await game.advance(1000)
    coach.hearTown(town.takeEvents(), { time: town.time, owned: [...town.owned], goal: town.goal, shop: town.shop(), robots: game.runners.map(({ working }) => ({ working })) } as never)
    if (coach.tip && !found.includes(coach.tip)) found.push(coach.tip)
  }
  return found
}
const walk = 'for x in range(1, 5):\n        step(x, 0)', home = 'for x in range(3, -1, -1):\n        step(x, 0)'

test('갈림길 섬에서 막힌 상황을 알아챈다', async () => {
  const cases: [id: string, code: string, buys?: string[], friends?: number][] = [
    ['finished', 'step(1, 0)'],
    ['lost', 'while True:\n    step(5, 5)'],
    ['lost', 'step(1, 0)\nstep(1, 0)\nstep(1, 0)\ngive()'],
    ['rock', 'step(1, 0)\nwhile True:\n    step(1, 1)'],
    ['wrongHome', `while True:\n    for number, name, price, weight in orders():\n        if name != "A":\n            pick(number)\n            break\n    ${walk}\n    give()\n    ${home}`],
    ['emptyHands', `while True:\n    ${walk}\n    give()\n    ${home}`],
    ['full', 'while True:\n    for box in orders():\n        pick(box[0])'],
    ['sameParcel', 'while True:\n    pick(999)', ['town2', 'map', 'bag', 'bori'], 2],
    ['wander', 'while True:\n    step(1, 0)\n    step(0, 0)']
  ]
  for (const [id, code, buys, friends] of cases) assert.deepEqual(await tips(code, buys, 150, friends), [id], id)
})

test('물에 잠긴 길로 자꾸 다니면 알아챈다', () => {
  const coach = new Coach()
  const hear = (time: number, owned: string[]) => coach.hearTown([{ at: time, type: 'move', kind: 'swim', robot: 0, x: 0, y: 0 }, { at: time, type: 'give', robot: 0, x: 0, y: 0 }], { time, owned, goal: 0, shop: [], robots: [{ working: 'running' }] } as never)
  for (let s = 0; s < 60; s += 4) hear(s * 1000, [])
  assert.equal(coach.tip, null)
  hear(60000, ['map'])
  assert.equal(coach.tip, 'oldMap')
})

test('갈림길 섬에서 잘 도는 코드에는 말을 걸지 않는다', async () => {
  for (const [name, buys] of [['3 가장 짧은 길', ['town2', 'map']], ['6 골라 담고 가까운 집부터', ['town2', 'map', 'bag']]] as const) assert.deepEqual(await tips(CODES[name], [...buys], 200), [], name)
  assert.deepEqual(await tips(RIDES['ㅍ 끝에서부터 적어 두기'], ['town2', 'map', 'bag', 'bori', 'nari', 'town3', 'raft'], 200), [])
})

test('꺼낼 수 있는 도움말마다 갈림길 섬의 글이 있다', () => {
  for (const id of ['finished', 'lost', 'rock', 'wrongHome', 'emptyHands', 'sameParcel', 'full', 'oldMap', 'wander', 'slower', 'sameError', 'unbought']) assert.ok(TOWN_SITUATIONS[id], id)
  assert.equal(Object.keys(TOWN_SITUATIONS).length, 12)
})

test('목표에 필요한 것을 살 수 있는데 안 사면 2분 뒤에 한 번만 말한다', () => {
  const goal = town.goals.findIndex(({ id }) => id === 'full'), coach = new Coach(), said: number[] = []
  for (let s = 0; s < 1200; s++) {
    const shop = [{ id: 'bag', affordable: s >= 60 }], time = s * 1000
    coach.hearTown([{ at: time, type: 'give', robot: 0, x: 0, y: 0 }], { time, owned: ['town2', 'map'], goal, shop, robots: [{ working: 'running' }] } as never)
    if (coach.tip) { said.push(s); assert.equal(coach.tip, 'unbought'); coach.applied(time) }
  }
  assert.equal(said.length, 1)
  // 떠 있던 도움말의 자리를 이어받고, 사면 사라진다.
  const busy = new Coach(), hear = (s: number, owned: string[]) => busy.hearTown([], { time: s * 1000, owned: ['town2', 'map', ...owned], goal, shop: owned.includes('bag') ? [] : [{ id: 'bag', affordable: true }], robots: [{ working: 'running' }] } as never)
  hear(0, [])
  busy.tell('slower', 1000)
  hear(119, [])
  assert.equal(busy.tip, 'slower')
  hear(120, [])
  assert.equal(busy.tip, 'unbought')
  hear(121, ['bag'])
  assert.equal(busy.tip, null)
  assert.ok(said[0] >= 179 && said[0] <= 181, String(said))
})
