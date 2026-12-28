import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GOALS } from '../engine/goals.ts'
import { josa } from '../engine/josa.ts'
import { World } from '../engine/world.ts'
import { open } from '../scripts/node-engine.ts'

const LOOP = 'while True:\n    harvest()\n'
const rich = () => { const world = new World(); world.coins = 1e6; return world }

test('while True 코드가 돌고, 도는 중에 새 코드로 바뀐다', async () => {
  const game = open()
  await game.apply(0, LOOP)
  await game.advance(20000)
  const before = game.world.counts.harvests ?? 0
  assert.ok(before >= 3)
  assert.equal(game.runners[0].working, 'running')
  await game.apply(0, 'while True:\n    try:\n        wait(1)\n    except:\n        pass')
  await game.advance(20000)
  assert.equal(game.world.counts.harvests, before)
  await game.apply(0, 'harvest()')
  await game.advance(3000)
  assert.equal(game.world.counts.harvests, before + 1)
  assert.equal(game.runners[0].working, 'done')
})

test('같은 때에 같은 코드를 넣으면 결과가 같다', async () => {
  const once = async (slice: number) => {
    const game = open(rich())
    for (const id of ['walk', 'field2', 'magnifier', 'field3', 'robot2']) assert.ok(await game.buy(id), id)
    const code = 'import random\nwhile True:\n    goto(random.randrange(width), random.randrange(height))\n    if ripe(): harvest()'
    await game.apply(0, code)
    await game.apply(1, code)
    for (let t = 0; t < 60000; t += slice) await game.advance(slice)
    return JSON.stringify([game.world.save(), game.world.takeEvents()])
  }
  assert.equal(await once(100), await once(100))
  // 시계를 잘게 돌려도 크게 돌려도 같다.
  assert.equal(await once(100), await once(5000))
})

test('끝나지 않는 코드와 오류 뒤에도 다시 돈다', async () => {
  const game = open()
  const cases: [string, number | null, RegExp][] = [
    ['while True: pass', 1, /명령 없이/],
    ['harvest()\nwhile True:\n    try:\n        x = 1\n    except:\n        pass', null, /명령 없이/],
    ['harvest()\nharvst()', 2, /`harvest`로/],
    ['for i in range(3)\n    harvest()', 1, /콜론/],
    ['goto(1, 0)', 1, /걷기/],
    ['def f():\n    f()\nf()', 2, /자기 자신/],
    ['x = [1]\nx[3]', 2, /목록에 없는/]
  ]
  for (const [code, line, message] of cases) {
    await game.apply(0, code)
    await game.advance(3000)
    const { working, problem } = game.runners[0]
    assert.equal(working, 'error', code)
    assert.match(problem!.message, message)
    if (line) assert.equal(problem!.line, line, code)
  }
  await game.apply(0, LOOP)
  await game.advance(3000)
  assert.equal(game.runners[0].working, 'running')
})

test('읽을 수 없는 코드를 넣으면 이전 코드가 계속 돈다', async () => {
  const game = open()
  await game.apply(0, LOOP)
  assert.equal(await game.apply(0, 'while True:\nharvest()'), false)
  assert.equal(game.runners[0].problem!.line, 2)
  await game.advance(20000)
  assert.ok(game.world.counts.harvests >= 3)
})

test('화면과 저장에 닿는 길을 막는다', async () => {
  const game = open()
  for (const code of ['import js', 'import pyodide_js', 'from pyodide.code import run_js', '__import__("js")', 'import sys', 'open("a")']) {
    await game.apply(0, code)
    assert.equal(game.runners[0].working, 'error', code)
  }
})

test('밭이 넓어지면 도는 중인 코드의 width도 바뀐다', async () => {
  const game = open(rich())
  await game.buy('walk')
  await game.apply(0, 'while True:\n    print(width, height)\n    wait(1)')
  await game.advance(1500)
  await game.buy('field2')
  await game.buy('field3')
  await game.advance(1500)
  assert.equal(game.runners[0].output.at(-1), '5 5')
})

test('저장했다가 이어 하면 같은 섬이다', async () => {
  const game = open(rich())
  await game.buy('walk')
  await game.apply(0, LOOP)
  await game.advance(5000)
  const saved = game.world.save()
  assert.deepEqual(World.load(JSON.parse(JSON.stringify(saved))).save(), saved)
  assert.throws(() => World.load({ ...saved, plots: [] }))
  assert.throws(() => World.load({ ...saved, version: 1 }))
})

test('손님 배는 시각만으로 정해지고, 산 씨앗만 두 배로 산다', async () => {
  const world = rich()
  for (const id of ['walk', 'field2', 'wheat', 'carrot', 'pumpkin']) assert.ok(world.buy(id), id)
  const seen: string[] = []
  for (world.time = 0; world.time < 30 * 60000; world.time += 1000) {
    const feast = world.feast()
    if (!feast) continue
    if (seen.at(-1) !== `${feast.kind} ${feast.until}`) seen.push(`${feast.kind} ${feast.until}`)
    assert.equal(world.prices()[feast.kind], world.fullPrices()[feast.kind] * 2)
    assert.deepEqual(World.load(world.save()).feast(), feast)
  }
  assert.ok(seen.length >= 7)
  seen.slice(1).forEach((each, i) => assert.notEqual(each.split(' ')[0], seen[i].split(' ')[0]))
})

test('조사는 끝 글자의 받침을 따른다', () => {
  const names = ['당근', '포도', '"걷기"', '"빠른 손"', '`goto()`', '"밭 3×3"']
  assert.deepEqual(names.map((each) => josa(each, '을', '를')), ['당근을', '포도를', '"걷기"를', '"빠른 손"을', '`goto()`를', '"밭 3×3"을'])
})

const taught = async () => {
  const game = open(rich())
  for (const id of ['walk', 'field2', 'magnifier', 'wheat', 'field3', 'pumpkin', 'lookout', 'market', 'robot2']) assert.ok(await game.buy(id), id)
  return game
}
/** 시계가 멈춰 끝없이 돌면 테스트도 끝나지 않으므로 시간을 잰다. */
const soon = <T>(work: Promise<T>, code: string) => {
  let timer: NodeJS.Timeout
  return Promise.race([work, new Promise<never>((_, fail) => { timer = setTimeout(() => fail(new Error(`끝나지 않음: ${code}`)), 8000) })]).finally(() => clearTimeout(timer))
}

test('이름을 빠뜨린 plant()에서 멈춘 줄과 이유를 알려 주고, 다른 로봇과 시계는 계속 돈다', async () => {
  const game = await taught()
  await game.apply(1, LOOP)
  await game.advance(3000)
  const before = game.world.counts.harvests ?? 0
  await game.apply(0, `while True:
    for x in range(3):
        for y in range(3):
            goto(x,y)
            if harvest():
                ripe()
                plant()`)
  await soon(game.advance(30000), 'plant()')
  assert.equal(game.runners[0].working, 'error')
  assert.equal(game.runners[0].problem!.line, 7)
  assert.match(game.runners[0].problem!.message, /plant\(\)에는 씨앗 이름을/)
  assert.equal(game.runners[1].working, 'running')
  assert.ok(game.world.counts.harvests > before + 3)
  assert.equal(game.world.time, 33000)
  await game.apply(0, 'while True:\n    if harvest():\n        plant("wheat")\n    wait(1)')
  await game.advance(20000)
  assert.equal(game.runners[0].working, 'running')
})

test('명령에 이상한 값을 넣어도 섬이 멈추지 않는다', async () => {
  const game = await taught()
  const refused: [string, RegExp][] = [
    ['plant()', /씨앗 이름/], ['plant("grape")', /업그레이드에서/], ['plant(["grape"])', /씨앗 이름/], ['goto("a", 1)', /정수/], ['goto()', /정수/],
    ['wait("1")', /초를/], ['wait(-1)', /초를/], ['wait({1, 2})', /초를/], ['wait(float("nan"))', /초를/], ['wait(None)', /초를/]
  ]
  for (const [code, message] of refused) {
    await game.apply(0, `x = 1\n${code}`)
    await soon(game.advance(3000), code)
    assert.equal(game.runners[0].working, 'error', code)
    assert.equal(game.runners[0].problem!.line, 2, code)
    assert.match(game.runners[0].problem!.message, message, code)
  }
  const odd = ['None', '"a"', '-1', '0.5', '[]', '[1, [2]]', '{}', '{(1, 2): 3}', '{1, 2}', 'True', 'float("nan")', 'float("inf")', '10**400', '10**5000', 'print', 'object()', 'b"x"', 'loop', 'Bad()', '1, 2, 3, 4, 5']
  for (const name of ['harvest', 'goto', 'plant', 'wait', 'ripe', 'ripe_list', 'prices']) for (const value of odd) for (const args of [value, `1, ${value}`]) {
    const code = `loop = []\nloop.append(loop)\nclass Bad:\n    def __str__(self): raise ValueError("x")\n    __repr__ = __str__\n${name}(${args})`
    await game.apply(0, code)
    await soon(game.advance(1000), `${name}(${args})`)
    const { working, problem } = game.runners[0]
    assert.ok(['running', 'done', 'error'].includes(working), code)
    if (working === 'error') assert.ok(problem!.line === 6 && !/Error|Exception|JSON/.test(problem!.message), `${name}(${args}): ${JSON.stringify(problem)}`)
  }
  await game.apply(0, LOOP)
  await game.advance(3000)
  assert.equal(game.runners[0].working, 'running')
})

test('거절을 삼키거나 제자리로만 가도 시계가 흐른다', async () => {
  const game = await taught()
  await game.apply(1, LOOP)
  for (const line of ['goto("a")', 'plant()', 'wait(-1)', 'goto(0, 0)', 'ripe()']) {
    const before = game.world.counts.harvests ?? 0
    await game.apply(0, `goto(0, 0)\nwhile True:\n    try:\n        ${line}\n    except Exception:\n        pass`)
    await soon(game.advance(20000), line)
    assert.equal(game.runners[0].working, 'running', line)
    assert.ok(game.world.counts.harvests > before, line)
  }
  const locked = open()
  await locked.apply(0, 'while True:\n    try:\n        goto(1, 0)\n    except:\n        pass')
  await soon(locked.advance(5000), '안 배운 goto')
  assert.equal(locked.world.time, 5000)
})

test('코드끼리 견주는 수입에는 손님 배가 더 준 것이 들어가지 않는다', async () => {
  const world = rich()
  const game = open(world)
  for (const id of ['walk', 'field2', 'magnifier', 'wheat']) await game.buy(id)
  await game.apply(0, 'while True:\n    if ripe():\n        harvest()\n        plant("wheat")\n    wait(0.1)')
  let shipped = 0
  for (let s = 0; s < 400; s++) {
    await game.advance(1000)
    if (world.feast()) shipped = Math.max(shipped, world.rate() - world.ownRate())
    else if (!shipped) assert.equal(world.ownRate(), world.rate())
  }
  assert.ok(shipped > 0)
})

test('분당 3,000은 잠깐 많이 번 것으로는 넘지 않는다', () => {
  const goal = GOALS.find(({ id }) => id === 'rich')!
  const saved = rich().save(), burst = { ...saved, time: 300000, income: [[290000, 3500]] as [number, number][] }
  const once = World.load(burst), steady = World.load({ ...burst, income: [[200000, 3000], [290000, 3500]] })
  assert.ok(once.rate() >= 3000)
  assert.deepEqual([goal.done(once), goal.done(steady)], [false, true])
})

test('손님 배가 찾는 것은 두 배일 때 제값으로는 가장 비싸다', () => {
  const world = rich()
  for (const id of ['walk', 'field2', 'wheat', 'carrot', 'pumpkin', 'field3', 'grape', 'sunflower']) assert.ok(world.buy(id), id)
  const kinds = new Set<string>()
  for (world.time = 0; world.time < 40 * 60000; world.time += 5000) {
    const feast = world.feast(), full = world.fullPrices()
    if (!feast) continue
    kinds.add(feast.kind)
    assert.ok(full[feast.kind] * 2 >= Math.max(...Object.values(full)), feast.kind)
  }
  assert.ok(kinds.size >= 2)
})
