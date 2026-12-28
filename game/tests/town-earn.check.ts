// 수입을 재는 검사는 오래 걸려서, 함께 돌도록 파일을 나눴다.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GOALS } from '../engine/town-goals.ts'
import { Town } from '../engine/town.ts'
import { open } from '../scripts/node-engine.ts'
import { CODES, earn } from '../scripts/play-town.ts'

test('나은 코드일수록 많이 번다', async () => {
  const rates: Record<string, number> = {}
  for (const [name, code] of Object.entries(CODES).slice(0, 6)) rates[name] = (await earn(name, code, 1, 15)).rate
  const list = Object.values(rates)
  for (let i = 1; i < list.length; i++) assert.ok(list[i] > list[i - 1], JSON.stringify(rates))
})

test('분당 280은 이득이 큰 소포를 골라야 넘는다', async () => {
  const goal = GOALS.find(({ id }) => id === 'choose')!
  for (const [name, passes] of [['3 가장 짧은 길', false], ['4 이득이 큰 것부터', true]] as const) {
    const town = new Town()
    town.coins = 1e6
    const game = open(town)
    for (const id of ['town2', 'map']) assert.ok(await game.buy(id), id)
    assert.ok(await game.apply(0, CODES[name]))
    let done = false
    for (let s = 0; s < 360 && !done; s++) { await game.advance(1000); done = goal.done(town) }
    assert.equal(done, passes, name)
  }
})
