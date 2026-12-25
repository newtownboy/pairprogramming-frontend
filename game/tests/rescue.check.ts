import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { Town } from '../engine/town.ts'
import { World } from '../engine/world.ts'
import { unpack } from '../src/backup.ts'
import { keepAside, lostSaves, wrapLost } from '../src/rescue.ts'
import { empty, emptyIsland, load, type Store } from '../src/store.ts'

const KEY = 'toris-island'
let full = false
const box: Record<string, string> = {}
Object.defineProperties(box, {
  getItem: { value: (key: string) => box[key] ?? null },
  setItem: { value: (key: string, text: string) => { if (full) throw new Error('자리가 없다'); box[key] = text } }
})
Object.assign(globalThis, { localStorage: box })
beforeEach(() => { full = false; for (const key of Object.keys(box)) delete box[key] })

function saved(change: (store: any) => void = () => {}) {
  const farm = new World(), town = new Town()
  farm.coins = 9000
  town.coins = 700
  const store: Store = { ...empty(), now: 'town', islands: { farm: { ...emptyIsland(), world: farm.save(), drafts: ['harvest()', 'wait(1)'] }, town: { ...emptyIsland(), world: town.save(), drafts: ['sign()'] } } }
  change(store)
  return box[KEY] = JSON.stringify(store)
}
function open() {
  const lost: [string[], string][] = []
  return { store: load((ids, text) => lost.push([ids, text])), lost }
}

test('멀쩡한 저장은 따로 남기지 않는다', () => {
  saved()
  assert.deepEqual(open().lost, [])
  delete box[KEY]
  assert.deepEqual(open().lost, [])
})

test('한 섬만 깨졌으면 그 섬만 새로 시작하고, 코드와 원래 저장은 남는다', () => {
  for (const [id, other, coins] of [['farm', 'town', 700], ['town', 'farm', 9000]] as const) {
    for (const spoil of [(w: any) => { w.version = 99 }, (w: any) => { w.robots = [] }, (w: any) => { w.coins = null }]) {
      const text = saved((store) => spoil(store.islands[id].world)), { store, lost } = open()
      assert.deepEqual(lost, [[[id], text]])
      assert.equal(store.islands[other].world!.coins, coins)
      assert.equal(store.islands[id].world?.coins ?? 0, 0)
      assert.equal(store.islands[id].drafts[0], id === 'farm' ? 'harvest()' : 'sign()')
      assert.equal(store.now, 'town')
    }
  }
})

test('다른 섬의 저장이 들어 있거나 코드 칸이 깨져도 알아챈다', () => {
  saved((store) => { store.islands.town.world = store.islands.farm.world })
  assert.deepEqual(open().lost[0][0], ['town'])
  saved((store) => { store.islands.town.drafts = 'x' })
  assert.deepEqual(open().lost[0][0], ['town'])
})

test('저장 전체를 못 읽거나 더 새 판이면 원래 글을 알린다', () => {
  for (const text of ['{"version":3,', saved((store) => { store.version = 4 })]) {
    box[KEY] = text
    const { store, lost } = open()
    assert.deepEqual(lost, [[[], text]])
    assert.equal(store.islands.farm.world, null)
  }
})

test('섬이 하나일 때의 저장이 깨졌어도 알린다', () => {
  const world = { ...new World().save(), robots: [] }
  const text = box['living-island'] = JSON.stringify({ version: 2, at: 1, world, running: [], drafts: ['harvest()'], hints: {}, stopped: [] })
  assert.deepEqual(open().lost, [[['farm'], text]])
})

test('모르는 섬은 건드리지 않는다', () => {
  const moon = { drafts: ['fly()'], running: [], world: { island: 'moon' } }
  saved((store) => { store.islands.moon = moon; store.now = 'moon' })
  const { store, lost } = open()
  assert.deepEqual([store.now, store.islands.moon, lost], ['farm', moon, []])
})

test('따로 남긴 저장은 겹치지 않고, 앞의 것을 지우지 않는다', () => {
  assert.ok(keepAside('가') && keepAside('가') && keepAside('나'))
  assert.deepEqual(lostSaves(), ['가', '나'])
  full = true
  assert.equal(keepAside('다'), false)
  assert.deepEqual(lostSaves(), ['가', '나'])
})

test('내보낸 파일은 고쳐진 판에서 다시 가져올 수 있다', () => {
  assert.equal(unpack(wrapLost(saved()))!.islands.farm.world!.coins, 9000)
  assert.ok(!wrapLost(saved()).includes('volume'))
  assert.equal(wrapLost('{"version":3,'), '{"version":3,')
})
