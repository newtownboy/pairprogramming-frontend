import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { passGoals } from '../engine/island.ts'
import { Town, town } from '../engine/town.ts'
import { CODES } from '../scripts/play-town.ts'
import { TOWN_FAILS, TOWN_GOAL_TEXTS, TOWN_GUIDE } from '../src/content/index.ts'
import { kindOf, openIsland } from '../engine/islands.ts'
import { World } from '../engine/world.ts'
import { open } from '../scripts/node-engine.ts'
import { Engine } from '../src/engine.ts'
import { load, save, upgrade } from '../src/store.ts'

/** 브라우저의 저장소를 흉내 낸다. */
const box = new Map<string, string>()
Object.assign(globalThis, { localStorage: { getItem: (key: string) => box.get(key) ?? null, setItem: (key: string, text: string) => box.set(key, text), removeItem: (key: string) => box.delete(key) } })

async function played() {
  const world = new World()
  world.coins = 5000
  const game = open(world)
  for (const id of ['walk', 'field2', 'wheat', 'field3', 'robot2']) assert.ok(await game.buy(id), id)
  await game.apply(0, 'while True:\n    harvest()')
  await game.advance(20000)
  return world.save()
}

test('섬이 하나일 때의 저장이 그대로 열리고, 옛 저장도 남는다', async () => {
  const world = await played()
  const old = {
    version: 2, at: 1000, world, running: ['harvest()', null], drafts: ['harvest()', 'wait(1)'], hints: { first: 2 }, letter: 'x = 1',
    settings: { volume: 0.2 }, stopped: [null, { code: 'wait(1)', problem: { line: 1, message: 'm', detail: '' } }]
  }
  const text = JSON.stringify(old)
  box.clear()
  box.set('living-island', text)
  const store = load()
  assert.equal(store.now, 'farm')
  const { farm } = store.islands
  assert.deepEqual([farm.at, farm.world, farm.running, farm.drafts, farm.hints, farm.stopped, store.letter], [old.at, old.world, old.running, old.drafts, old.hints, old.stopped, old.letter])
  assert.equal(store.settings.volume, 0.2)
  assert.deepEqual(openIsland(farm.world).save(), world)
  farm.hints.loop = 1
  assert.ok(save(store))
  assert.equal(box.get('living-island'), text)
  const again = load()
  assert.equal(again.islands.farm.hints.loop, 1)
  assert.ok(again.islands.farm.at > old.at)
})

test('깨진 저장이면 새 섬으로 시작한다', () => {
  for (const bad of [null, {}, { version: 1 }, { version: 2 }, { version: 2, drafts: [] }]) assert.equal(upgrade(bad), null)
  box.clear()
  box.set('toris-island', '{"version":3,')
  assert.equal(load().islands.farm.world, null)
  box.set('toris-island', '{"version":3,"now":"없는 섬","islands":{"farm":{"drafts":["a"],"running":[]}}}')
  assert.equal(load().now, 'farm')
  assert.equal(kindOf(null).id, 'farm')
  assert.equal(openIsland({ version: 2 } as never).coins, 0)
})

test('생각에 섬 시간이 드는 섬에서는 줄 수만큼 명령이 늦게 시작한다', async () => {
  const code = 'for i in range(2000):\n    x = i\nwait(1)\nwait(1)'
  const spent = async (thinkMs: number) => {
    const game = open(Object.assign(new World(), { thinkMs }))
    await game.apply(0, code)
    for (let ms = 0; ms < 10000; ms += 10) {
      await game.advance(10)
      if (game.runners[0].working === 'done') return { ms: game.world.time, thoughts: game.world.takeEvents().filter((each) => each.type === 'think') }
    }
    throw new Error('끝나지 않음')
  }
  const free = await spent(0), slow = await spent(200)
  assert.equal(free.ms, 2000)
  assert.equal(free.thoughts.length, 0)
  // 두 줄을 2,000번 돌면 4,000줄쯤이라 0.8초쯤 생각한다.
  assert.ok(Math.abs(slow.ms - free.ms - 800) <= 20, String(slow.ms))
  assert.equal(slow.thoughts.length, 1)
  assert.deepEqual(await spent(200), slow)
})

test('섬을 떠나 다른 섬을 열 때 파이썬을 다시 켜지 않고, 떠나다 멈추면 원래 섬으로 돌아온다', async () => {
  const made: any[] = []
  const engine = new Engine(() => {
    const worker: any = { sent: [], postMessage: (message: any) => worker.sent.push(message), terminate() {} }
    made.push(worker)
    return worker
  }, 300)
  const tell = (nth: number, data: unknown) => made[nth].onmessage({ data })
  const heard: string[] = []
  engine.onMessage = ({ type }) => heard.push(type)
  engine.start(null, ['a'], 0)
  assert.equal(engine.leave(), false)
  tell(0, { type: 'ready', awayCoins: -1 })
  tell(0, { type: 'ready', awayCoins: 0 })
  assert.ok(engine.leave())
  engine.apply(0, 'b')
  assert.deepEqual(made[0].sent.at(-1), { type: 'leave' })
  tell(0, { type: 'left', saved: { time: 7 } })
  const town = new World().save()
  engine.open(town, ['c'], 5000)
  assert.deepEqual(made[0].sent.at(-1), { type: 'open', saved: town, codes: ['c'], awayMs: 5000 })
  tell(0, { type: 'ready', awayCoins: 3 })
  assert.deepEqual([made.length, engine.state, heard.at(-2), heard.at(-1)], [1, 'ready', 'left', 'ready'])
  // 한 줄에서 끝나지 않는 코드가 돌고 있으면 떠나지 못한다.
  const stuck: number[] = []
  engine.onStuck = (robot) => stuck.push(robot)
  engine.leave()
  await new Promise((done) => setTimeout(done, 900))
  tell(1, { type: 'ready', awayCoins: -1 })
  assert.deepEqual([stuck, made[1].sent[0]], [[0], { type: 'open', saved: town, codes: [null], awayMs: 0 }])
  engine.close()
})

test('갈림길 섬의 도감 예시가 돌고, 명령과 안 되는 일마다 글이 있다', async () => {
  const names = TOWN_GUIDE.filter((each) => each.kind === 'function').map((each) => each.name).sort()
  assert.deepEqual(names, [...new Town().commands].sort())
  for (const { name, example, needs } of TOWN_GUIDE) {
    const island = new Town()
    if (needs) for (const id of ['town2', needs]) { island.coins = 1e4; assert.ok(island.buy(id), id) }
    const game = open(island)
    await game.apply(0, example)
    await game.advance(20000)
    assert.equal(game.runners[0].problem, null, name)
  }
  const rules = readFileSync(new URL('../engine/town.ts', import.meta.url), 'utf8')
  const kinds = [...rules.matchAll(/fail\(robot, ([^\n]*)\)/g)].flatMap((each) => [...each[1].matchAll(/'([\w-]+)'/g)].map((found) => found[1]))
  assert.ok(kinds.length >= 8)
  for (const kind of kinds) assert.ok(TOWN_FAILS[kind], kind)
  assert.deepEqual(town.goals.map((each) => each.id), Object.keys(TOWN_GOAL_TEXTS))
})

test('갈림길 섬의 목표를 세 단계의 코드로 차례로 끝낸다', async () => {
  const game = open(new Town()), passed: string[] = []
  const play = async (code: string, until: string, most: number) => {
    await game.apply(0, code)
    for (let s = 0; s < most && !passed.includes(until); s++) {
      await game.advance(1000)
      for (const { id } of game.world.shop()) if (id === 'town2' || id === 'map') await game.buy(id)
      passed.push(...passGoals(game.world, town.goals))
    }
    assert.ok(passed.includes(until), `${until}: ${game.world.time / 1000}초, ${game.world.coins}조개, ${passed}`)
  }
  await play(CODES['1 헤매며 찾기'], 'three', 600)
  await play(CODES['2 찾은 길을 적기'], 'map', 2400)
  await play(CODES['3 가장 짧은 길'], 'fast', 900)
  assert.deepEqual(passed, town.goals.map((each) => each.id))
  console.log(`# 걸린 섬 시간 ${Math.round(game.world.time / 60000)}분`)
})
