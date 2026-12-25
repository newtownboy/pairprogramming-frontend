import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { UPGRADES } from '../engine/numbers.ts'
import { World } from '../engine/world.ts'
import { open } from '../scripts/node-engine.ts'
import { GUIDE } from '../src/content/index.ts'

test('도감의 예시는 그대로 넣어도 돈다', async () => {
  for (const { name, example } of GUIDE.filter((each) => each.example)) {
    const world = new World()
    world.coins = 1e6
    const game = open(world)
    for (let i = 0; i < 4; i++) for (const { id } of UPGRADES) await game.buy(id)
    await game.apply(0, example)
    await game.advance(60000)
    assert.equal(game.runners[0].problem, null, name)
  }
})

test('편지 문제는 연습용이고, 유형과 힌트는 화면 코드에 없다', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
  const used = read('../src/judge.worker.ts') + read('../src/letter.ts') + read('../src/judge.ts') + read('../src/statement.ts') + read('../src/papers.ts')
  const names = new Set([...used.matchAll(/problems\/([\w-]+)\//g)].map((each) => each[1]))
  assert.equal(names.size, 1)
  assert.equal(JSON.parse(read(`../problems/${[...names][0]}/hidden.json`)).purpose, 'practice')
  assert.doesNotMatch(used, /hidden\.json/)
  assert.doesNotMatch(read('../src/letter.ts') + read('../src/judge.ts') + read('../src/statement.ts') + read('../src/papers.ts'), /solution\.py|slow\.py|wrong_/)
})
