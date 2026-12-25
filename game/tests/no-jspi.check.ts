import assert from 'node:assert/strict'
import { test } from 'node:test'
import { kindOf } from '../engine/islands.ts'
import { Session, type Player } from '../engine/session.ts'
import { Town } from '../engine/town.ts'
import { World } from '../engine/world.ts'
import { blocking, pausing } from '../scripts/node-engine.ts'

// 같은 코드를 JSPI로 돌린 것과 Worker를 멈춰 가며 돌린 것이 하나하나 같은지 본다.
const [jspi, block] = [await pausing(), blocking()]

const CODES: Record<string, string> = {
  '끝나는 코드': 'for i in range(3):\n    harvest()\nprint("끝", width)',
  '생각이 긴 코드': 'n = 0\nfor i in range(3000):\n    n += i\nwait(1)\nprint(n)\nwait(1)',
  '함수와 재귀': 'def f(n):\n    if n:\n        wait(1)\n        f(n - 1)\nf(4)\nprint("ok")',
  'sorted의 key에서 명령': 'print(sorted([3, 1, 2], key=lambda n: (wait(1), n)[1]))',
  '한 줄 for에서 명령': 'print([wait(1) for _ in range(3)], any(ripe() for _ in range(2)))',
  '기억하는 함수에서 명령': 'import functools\n@functools.cache\ndef f(n):\n    wait(1)\n    return n and f(n - 1)\nprint(f(3), f(3))',
  '클래스에서 명령': 'class A:\n    def __init__(self):\n        self.v = ripe()\n    def __lt__(self, other):\n        wait(1)\n        return True\nprint(max(A(), A()).v)',
  '플레이어의 제너레이터': 'def g():\n    for i in range(2):\n        yield wait(1)\nprint(list(g()))',
  '없는 이름': 'wait(1)\nharvst()',
  '자리를 벗어남': 'x = [1]\nwait(1)\nprint(x[5])',
  '거절': 'wait(1)\nplant("없는 씨앗")',
  '거절을 삼킴': 'while True:\n    try:\n        plant(3)\n    except Exception:\n        pass',
  '무한 반복': 'wait(1)\nwhile True:\n    pass',
  '삼키는 무한 반복': 'while True:\n    try:\n        x = 1\n    except:\n        pass',
  '끝없는 재귀': 'def f(n):\n    return f(n + 1)\nf(0)',
  '읽을 수 없는 코드': 'for i in range(3)\n    harvest()',
  '우연': 'import random\nfor i in range(20):\n    print(random.random())\n    wait(random.randrange(1, 4))'
}

const grown = () => {
  const world = new World()
  world.coins = 1e7
  for (let i = 0; i < 6; i++) for (const { id } of kindOf(null).upgrades) world.buy(id)
  return world
}

async function outcome(player: Player, world: World | Town, codes: string[], ms: number) {
  const game = new Session(world, player)
  const applied = []
  for (const [robot, code] of codes.entries()) applied.push(await game.apply(robot, code))
  for (let t = 0; t < ms; t += 1000) await game.advance(1000)
  const seen = game.runners.map(({ working, problem, line, output }) => ({ working, problem, line, output }))
  const result = { applied, seen, saved: world.save(), events: world.takeEvents() }
  for (const robot of game.runners.keys()) await game.stop(robot)
  return JSON.parse(JSON.stringify(result))
}

for (const [name, code] of Object.entries(CODES)) {
  test(`두 길이 같다: ${name}`, async () => {
    assert.deepEqual(await outcome(block, grown(), [code], 20000), await outcome(jspi, grown(), [code], 20000))
  })
}

test('두 길이 같다: 친구 셋이 함께 돈다', async () => {
  const codes = [0, 1, 2].map((n) => `while True:\n    for y in range(height):\n        for x in range(width):\n            goto((x + ${n}) % width, y)\n            if ripe():\n                harvest()\n`)
  const [one, two] = [await outcome(block, grown(), codes, 60000), await outcome(jspi, grown(), codes, 60000)]
  assert.equal(one.seen.filter((each: { working: string }) => each.working === 'running').length, 3)
  assert.deepEqual(one, two)
})

test('두 길이 같다: 갈림길 섬에서 지나온 줄만큼 생각한다', async () => {
  const code = 'n = 0\nfor i in range(5000):\n    n += i\nfor number, home, price, weight in orders():\n    print(number, home, price)\npick(orders()[0][0])\nfor spot in paths():\n    print(spot)'
  const [one, two] = [await outcome(block, new Town(), [code], 60000), await outcome(jspi, new Town(), [code], 60000)]
  assert.ok(one.events.some((each: { type: string }) => each.type === 'think'))
  assert.deepEqual(one, two)
})
