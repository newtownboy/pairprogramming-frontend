import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Engine } from '../src/engine.ts'

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms))

function fake() {
  const made: any[] = []
  const engine = new Engine(() => {
    const worker: any = { sent: [], dead: false, postMessage: (m: any) => worker.sent.push(m), terminate: () => { worker.dead = true } }
    made.push(worker)
    return worker
  }, 300)
  const wake = (worker: any) => { worker.onmessage({ data: { type: 'ready', awayCoins: -1 } }); worker.onmessage({ data: { type: 'ready', awayCoins: 0 } }) }
  return { engine, made, wake }
}

test('조용해지면 마지막 저장에서 다시 켜고, 멈추게 한 코드는 뺀다', async () => {
  const { engine, made, wake } = fake()
  const stuck: number[] = []
  engine.onStuck = (robot) => stuck.push(robot)
  engine.start(null, ['a', 'b'], 0)
  wake(made[0])
  engine.apply(1, 'bad')
  made[0].onmessage({ data: { type: 'beat', saved: { time: 5 } } })
  await sleep(900)
  assert.deepEqual(stuck, [1])
  assert.ok(made[0].dead)
  wake(made[1])
  assert.deepEqual(made[1].sent[0], { type: 'open', saved: { time: 5 }, codes: ['a', null], awayMs: 0 })
})

test('켜지 못하면 켜질 때까지 다시 해 본다', async () => {
  const { engine, made, wake } = fake()
  engine.start(null, [], 0)
  made[0].onerror({})
  assert.equal(engine.state, 'retrying')
  await sleep(1100)
  made[1].onmessage({ data: { type: 'broken', message: 'fetch' } })
  await sleep(2100)
  wake(made[2])
  assert.equal(engine.state, 'ready')
})

test('같은 코드에서 연달아 깨지면 그 코드를 빼고 켠다', async () => {
  const { engine, made, wake } = fake()
  const broken: number[] = [], states: string[] = []
  engine.onBroken = (robot) => broken.push(robot)
  engine.onState = (state) => states.push(state)
  engine.start(null, ['a', null], 0)
  wake(made[0])
  engine.apply(1, 'bad')
  made[0].onmessage({ data: { type: 'broken', message: 'Error: ?' } })
  assert.equal(engine.state, 'restarting')
  assert.deepEqual(broken, [])
  await sleep(1100)
  wake(made[1])
  assert.deepEqual(made[1].sent[0].codes, ['a', 'bad'])
  made[1].onmessage({ data: { type: 'broken', message: 'Error: ?' } })
  assert.deepEqual(broken, [1])
  await sleep(1100)
  wake(made[2])
  assert.deepEqual(made[2].sent[0].codes, ['a', null])
  assert.equal(engine.state, 'ready')
  assert.ok(!states.includes('retrying'))
})

test('부두에서 돌려 본 코드가 섬을 멈추면 친구들의 코드는 빼지 않는다', async () => {
  const { engine, made, wake } = fake()
  const stuck: number[] = []
  let lost = 0
  engine.onStuck = (robot) => stuck.push(robot)
  engine.onLost = () => lost++
  const river = { type: 'try', of: 'river', day: '2026-12-25', code: 'x' } as const
  assert.equal(engine.try(river), false)
  engine.start(null, ['a', 'b'], 0)
  wake(made[0])
  assert.equal(engine.try(river), true)
  assert.equal(engine.try(river), false, '답이 오기 전에는 하나만')
  made[0].onmessage({ data: { type: 'beat', saved: { time: 5 } } })
  await sleep(900)
  assert.deepEqual([lost, stuck], [1, []])
  wake(made[1])
  assert.deepEqual(made[1].sent[0], { type: 'open', saved: { time: 5 }, codes: ['a', 'b'], awayMs: 0 })
  assert.equal(engine.try(river), true)
  made[1].onmessage({ data: { type: 'tried' } })
  assert.equal(engine.try(river), true)
})
