// node --test src/sound/gate.check.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { createGate } from './gate.ts'

test('이어서 수확하면 음이 올라가고, 쉬면 처음으로 돌아간다', () => {
  const gate = createGate()
  const steps = [0, 300, 600, 900].map((at) => gate.ask('harvest', at).step)
  assert.deepEqual(steps, [0, 1, 2, 3])
  assert.equal(gate.ask('harvest', 5000).step, 0)
})

test('오래 이어져도 정해 둔 높이를 넘지 않는다', () => {
  const gate = createGate()
  const steps = Array.from({ length: 200 }, (_, i) => gate.ask('harvest', i * 200).step)
  assert.equal(Math.max(...steps), 11)
  assert.ok(steps.slice(20).every((step) => step >= 8))
})

test('한꺼번에 몰리면 대부분 버리고 남은 것도 작아진다', () => {
  const gate = createGate()
  const heard = []
  for (let at = 0; at < 1000; at += 5) heard.push(gate.ask('harvest', at))
  const played = heard.filter(Boolean)
  assert.ok(played.length <= 15, `${played.length}번`)
  assert.ok(played.at(-1).loudness < 0.5)
  assert.ok(played.every((answer) => answer.loudness >= 0.35))
})

test('막힘 소리는 되풀이해서 울리지 않는다', () => {
  const gate = createGate()
  assert.ok(gate.ask('fail', 0))
  assert.equal(gate.ask('fail', 300), null)
  assert.ok(gate.ask('fail', 800))
})
