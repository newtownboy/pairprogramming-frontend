import assert from 'node:assert/strict'
import { test } from 'node:test'
import { passGoals } from '../engine/island.ts'
import { Town, town as kind } from '../engine/town.ts'
import { distances, key, makeMap, wetSpots } from '../engine/town-map.ts'
import { BAG, SHIP, TIDE } from '../engine/town-numbers.ts'
import { open } from '../scripts/node-engine.ts'
import { BEGINNER, CODES, earn } from '../scripts/play-town.ts'

const rich = (...ids: string[]) => {
  const town = new Town()
  town.coins = 1e6
  for (const id of ids) assert.ok(town.buy(id), id)
  return town
}
const ALL = ['town2', 'map', 'shoes', 'bag', 'bori', 'town3', 'nari']
/** 줄마다 print한 것 */
const run = async (town: Town, code: string, ms = 60000) => {
  const game = open(town)
  await game.apply(0, code)
  await game.advance(ms)
  return game.runners[0]
}

test('물때가 바뀌어도 마른 길로 모든 집에 갈 수 있고, 첫 마을은 잠기지 않는다', () => {
  for (let seed = 1; seed <= 20; seed++) {
    for (const size of [1, 2]) {
      const map = makeMap(size, seed)
      const layouts = new Set<string>()
      for (let turn = 0; turn < 12; turn++) {
        const wet = wetSpots(map, turn, seed)
        const dry = distances(map, wet)
        for (const { name, x, y } of map.homes) assert.ok(dry.has(key(x, y)), `지도 ${seed} 크기 ${size} 물때 ${turn} 집 ${name}`)
        for (const spot of wet) { const [x, y] = spot.split(',').map(Number); assert.ok(x >= 9 || y >= 7) }
        if (turn) assert.ok(wet.size >= 5)
        layouts.add([...wet].sort().join())
      }
      assert.ok(layouts.size >= 11)
    }
  }
})

test('마을을 넓혀도 앞의 길과 집은 그대로다', () => {
  for (let seed = 1; seed <= 20; seed++) {
    for (const size of [1, 2]) {
      const [before, after] = [makeMap(size - 1, seed), makeMap(size, seed)]
      assert.deepEqual(after.homes.slice(0, before.homes.length), before.homes)
      assert.equal(new Set(after.homes.map(({ x, y }) => key(x, y))).size, [0, 8, 14][size])
      for (let y = 0; y < before.height; y++) for (let x = 0; x < before.width; x++) assert.equal(after.open.has(key(x, y)), before.open.has(key(x, y)))
    }
  }
})

test('같은 시드면 결과가 같고, 시계를 잘게 돌려도 크게 돌려도 같다', async () => {
  const once = async (slice: number) => {
    const game = open(rich('town2', 'map', 'bag', 'bori'))
    await game.apply(0, CODES['6 골라 담고 가까운 집부터'])
    await game.apply(1, CODES['1 헤매며 찾기'])
    for (let t = 0; t < TIDE.every + 60000; t += slice) {
      await game.advance(slice)
      // 화면이 몇 번을 물어도 섬은 그대로다.
      game.world.state(); game.world.details(); game.world.shop()
    }
    assert.ok(game.world.earned > 100)
    return JSON.stringify([game.world.save(), game.world.takeEvents()])
  }
  const fine = await once(500)
  assert.equal(fine, await once(500))
  assert.equal(fine, await once(20000))
})

test('저장했다가 열면 그대로 이어진다', async () => {
  const town = rich('town2', 'map', 'bag', 'bori')
  await run(town, CODES['5 가방에 온 순서로'], 90000)
  const copy = kind.load(JSON.parse(JSON.stringify(town.save())))
  assert.deepEqual(copy.save(), town.save())
  assert.deepEqual(copy.state(), town.state())
  assert.deepEqual(copy.details(), town.details())
  for (const each of [town, copy]) await run(each, CODES['3 가장 짧은 길'], 60000)
  assert.deepEqual(copy.save(), town.save())
  for (const bad of [null, {}, { ...town.save(), version: 0 }, { ...town.save(), slots: [] }, { ...town.save(), robots: [] }, { ...town.save(), time: null }]) assert.throws(() => kind.load(bad as never))
})

test('처음 건너온 섬을 열고, 처음 적힌 코드가 돈다', async () => {
  const fresh = kind.create()
  const town = kind.load(JSON.parse(JSON.stringify(fresh.save())))
  assert.deepEqual(town.save(), fresh.save())
  assert.equal(town.away(600000, true), 0)
  const { working, output } = await run(town, kind.firstCode, 5000)
  assert.equal(working, 'done')
  assert.equal(output.length, 12)
  assert.match(output[0], /^\(\d+, '[A-D]', \d+, \d\)$/)
  assert.deepEqual([town.robots[0].x, town.robots[0].y, town.coins], [1, 0, 0])
})

test('자리를 비우면 첫 섬처럼 절반 빠르기로 10분까지만 번다', async () => {
  const town = new Town()
  await run(town, BEGINNER['ㅁ A, B, C'], 120000)
  const [rate, before] = [town.rate(), town.coins]
  assert.ok(rate > 0)
  assert.equal(town.away(59000, true), 0)
  assert.equal(town.away(3600000, false), 0)
  assert.equal(town.away(3600000, true), rate * 5)
  assert.equal(town.coins, before + rate * 5)
})

test('소포를 들고, 건네고, 못 건넨 것은 부두에 내려놓는다', async () => {
  const town = new Town()
  const { output, problem } = await run(town, `
first = [o for o in orders() if o[1] == "A"][0]
print(type(orders()).__name__, type(first).__name__, type(paths()[0]).__name__, sign())
print(pick(first[0]), pick(first[0]), step(0, 0), step(5, 5), step(1, 1), step(1, 0), pick(first[0]))
for x in range(2, 5): step(x, 0)
print(sign(), give(), give(), len(orders()))
for x in range(3, -1, -1): step(x, 0)
other = [o for o in orders() if o[1] == "B"][0]
print(pick(other[0]), step(1, 0), give(), step(0, 0))
print(pick(first[0]), pick(other[0]), orders()[-1][1])`)
  assert.equal(problem, null)
  // 들었던 B 소포는 부두로 돌아와 다시 들 수 있다.
  assert.deepEqual(output, ['list tuple tuple None', 'True False False False False True False', 'A True False 11', 'True True False True', 'False True ' + output[4].split(' ')[2]])
  assert.equal(town.earned, town.coins)
  assert.ok(town.earned >= 5 && town.earned <= 15)
})

test('못 건넬 소포만 들어도 다음에 다른 소포를 든다', async () => {
  // 늘 맨 앞의 소포를 들고 A로만 간다.
  const { rate } = await earn('ㅂ', BEGINNER['ㅂ 소포를 안 보고 A로만'], 0, 5)
  assert.ok(rate > 5, `${rate}`)
})

test('가져간 자리만 다음 배가 채운다', () => {
  const town = new Town()
  const before = town.board()
  assert.equal(before.length, 12)
  const pick = town.command(0, 'pick', [before[3].id])
  pick.next()
  assert.deepEqual(town.board().map(({ id }) => id), before.filter((_, i) => i !== 3).map(({ id }) => id))
  town.time = SHIP
  const after = town.board()
  assert.equal(after.length, 12)
  assert.equal(after[11].home, before[3].home)
  assert.notEqual(after[11].id, before[3].id)
  town.time = SHIP * 50
  assert.deepEqual(town.board(), after)
})

test('가방에는 무게만큼만 담긴다', async () => {
  const town = rich('town2', 'map', 'bag')
  await run(town, 'for o in orders(): pick(o[0])')
  const weight = town.held[0].reduce((sum, each) => sum + each.weight, 0)
  assert.ok(town.held[0].length > 1 && weight <= BAG && weight >= BAG - 4)
})

test('새 코드는 어디에 있었든 부두에서 빈손으로 시작한다', async () => {
  const town = new Town()
  const game = open(town)
  await game.apply(0, 'pick(orders()[0][0])\nstep(1, 0)\nstep(2, 0)')
  await game.advance(5000)
  assert.deepEqual([town.robots[0].x, town.held[0].length], [2, 1])
  await game.apply(0, 'step(0, 1)')
  await game.advance(5000)
  assert.deepEqual([town.robots[0].x, town.robots[0].y, town.held[0].length, town.board().length], [0, 1, 0, 12])
})

test('이상한 값을 넣어도 섬이 깨지지 않고, 잘못 쓴 줄을 짚어 안내한다', async () => {
  const town = rich(...ALL)
  const game = open(town)
  const values = ['None', '"A"', '""', '-1', '0.5', '1.0', 'True', '[1, 0]', '(1, 0)', '{}', '{1}', '10**30', '-10**30', 'float("nan")', 'float("inf")', 'print', 'object()', '1j', 'b"a"', '99']
  const calls = town.commands.flatMap((name) => [
    ...values.map((value) => `${name}(${value})`),
    ...values.flatMap((value) => [`${name}(${value}, 0)`, `${name}(1, ${value})`]),
    `${name}(1, 2, 3)`
  ])
  // 한 번에 모두 부르고 안내만 모은다.
  await game.apply(0, `calls = [${calls.map((call) => `lambda: ${call}`).join(', ')}]
for i in range(len(calls)):
    try:
        print(i, "값", calls[i]())
    except Exception as error:
        print(i, type(error).__name__, error)
print("끝")`)
  const said: string[] = []
  for (let i = 0; i < 400 && game.runners[0].working === 'running'; i++) {
    await game.advance(1000)
    said.push(...game.runners[0].output)
  }
  assert.equal(game.runners[0].working, 'done', game.runners[0].problem?.message)
  assert.ok(said.includes('끝'))
  const lines = [...new Set(said)].filter((line) => line !== '끝')
  assert.equal(lines.length, calls.length)
  const refused = lines.filter((line) => line.split(' ')[1] === 'Refused')
  assert.equal(refused.length + lines.filter((line) => line.split(' ')[1] === '값').length, lines.length)
  for (const line of refused) assert.match(line, /\(.*\).*요\./)

  for (const [call, message] of [
    ['step(1)', /옆 칸/], ['step((1, 0))', /step\(\*자리\)/], ['step("1", "0")', /정수/], ['step(1, 0.5)', /정수/], ['step(None, None)', /정수/],
    ['pick()', /번호 하나/], ['pick("A")', /번호 하나/], ['pick(orders()[0])', /번호 하나/], ['pick([1])', /번호 하나/], ['give(1)', /비워/], ['orders("A")', /비워/]
  ] as [string, RegExp][]) {
    const { working, problem } = await run(new Town(), `x = 1\n${call}\ngive()`, 3000)
    assert.equal(working, 'error', call)
    assert.equal(problem!.line, 2, call)
    assert.match(problem!.message, message, call)
  }
  const { problem } = await run(new Town(), 'town()', 3000)
  assert.match(problem!.message, /"지도"를 사면/)
})

test('안 되는 일만 되풀이하는 코드에서도 시계가 흐른다', async () => {
  for (const body of ['step(0, 0)', 'give()', 'pick(1)', 'step(None, 1)', 'sign()', 'paths()']) {
    const { working } = await run(new Town(), `while True:\n    try:\n        ${body}\n    except Exception:\n        pass`, 20000)
    assert.equal(working, 'running', body)
  }
})

test('나은 코드일수록 많이 벌고, 처음 코드의 수입은 마을을 넓혀도 줄지 않는다', async () => {
  const rates: Record<string, number> = {}
  for (const [name, code] of Object.entries(CODES).slice(0, 6)) rates[name] = (await earn(name, code, 1, 15)).rate
  const list = Object.values(rates)
  for (let i = 1; i < list.length; i++) assert.ok(list[i] > list[i - 1], JSON.stringify(rates))

  const first: number[] = []
  for (const name of ['ㄷ A만, for로', 'ㄹ A와 B', 'ㅁ A, B, C'] as const) {
    const small = (await earn(name, BEGINNER[name], 0, 5)).rate
    assert.ok((await earn(name, BEGINNER[name], 1, 5)).rate >= small * 0.95, name)
    first.push(small)
  }
  assert.ok(first[0] >= 20 && first[1] > first[0] * 1.6 && first[2] > first[1] * 1.3, first.join())
})

test('섬 틀의 가게와 목표에 맞는다', () => {
  const town = rich(...ALL)
  assert.equal(town.robots.length, 3)
  assert.equal(town.shop().length, 0)
  assert.deepEqual(passGoals(town, kind.goals), [])
  assert.deepEqual(town.values(), { width: 21, height: 15 })
  assert.equal(town.picture().length, 15)
})
