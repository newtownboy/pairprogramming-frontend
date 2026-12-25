// 수입을 재는 검사는 오래 걸려서, 함께 돌도록 파일을 나눴다.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CODES, earn } from '../scripts/play-town.ts'

test('나은 코드일수록 많이 번다', async () => {
  const rates: Record<string, number> = {}
  for (const [name, code] of Object.entries(CODES).slice(0, 6)) rates[name] = (await earn(name, code, 1, 15)).rate
  const list = Object.values(rates)
  for (let i = 1; i < list.length; i++) assert.ok(list[i] > list[i - 1], JSON.stringify(rates))
})
