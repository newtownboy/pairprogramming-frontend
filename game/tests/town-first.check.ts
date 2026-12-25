// 수입을 재는 검사는 오래 걸려서, 함께 돌도록 파일을 나눴다.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BEGINNER, earn } from '../scripts/play-town.ts'

test('처음 코드의 수입은 마을을 넓혀도 줄지 않는다', async () => {
  const first: number[] = []
  for (const name of ['ㄷ A만, for로', 'ㄹ A와 B', 'ㅁ A, B, C'] as const) {
    const small = (await earn(name, BEGINNER[name], 0, 5)).rate
    assert.ok((await earn(name, BEGINNER[name], 1, 5)).rate >= small * 0.95, name)
    first.push(small)
  }
  assert.ok(first[0] >= 20 && first[1] > first[0] * 1.6 && first[2] > first[1] * 1.3, first.join())
})
