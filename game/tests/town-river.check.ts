// 수입을 재는 검사는 오래 걸려서, 함께 돌도록 파일을 나눴다.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { earn, RIDES } from '../scripts/play-town.ts'

test('해류: 끝에서부터 따지는 코드가 바로 앞만 보는 코드보다 20% 넘게 벌고, 서툰 코드도 번다', async () => {
  const rates = []
  for (const [name, code] of Object.entries(RIDES)) rates.push((await earn(name, code, 2, 40)).rate)
  const [still, , greedy, planned] = rates
  assert.ok(still > 60 && greedy > still * 1.5 && planned > greedy * 1.2, rates.join())
})
