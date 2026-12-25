import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openDaily, recordRiver, recordShip } from '../engine/daily.ts'
import { Town } from '../engine/town.ts'
import { World } from '../engine/world.ts'
import { again, bytes } from '../src/again.ts'
import { LARGEST, pack, unpack } from '../src/backup.ts'
import { empty, emptyIsland, type Store } from '../src/store.ts'

function played(): Store {
  const farm = new World(), town = new Town()
  farm.coins = 9000
  town.thank('repeat-call', 300)
  return {
    ...empty(), now: 'town', letter: 'def f(): pass',
    islands: {
      farm: { ...emptyIsland(), world: farm.save(), running: ['harvest()', 'wait()'], drafts: ['harvest()  # 고치는 중'], hints: { first: 1 } },
      town: { ...emptyIsland(), world: town.save(), running: ['sign()'], drafts: ['sign()'], stopped: [{ code: 'x', problem: { line: 1, message: 'x' } as never }] }
    },
    habits: { notes: [{ source: 'day-work', label: 'late-mark', at: Date.now(), times: 1, help: 0, fixed: true }], styles: [['day-work', ['heap']]] },
    mail: { goals: { memo: 1 }, opened: {}, tries: { 'repeat-call': 2 }, solved: { 'repeat-call': 5 }, drafts: { 'card-trade': 'x = 1' } }
  }
}
const changed = (change: (file: any) => void) => { const file = JSON.parse(pack(played())); change(file); return unpack(JSON.stringify(file)) }

test('내보낸 진행을 가져오면 그대로이고, 코드는 저절로 돌지 않는다', () => {
  const store = played(), back = unpack(pack(store))!
  assert.equal(back.now, 'town')
  assert.deepEqual(back.mail, store.mail)
  assert.deepEqual(back.habits, store.habits)
  assert.equal(back.letter, store.letter)
  assert.deepEqual(back.islands.farm.world, store.islands.farm.world)
  assert.deepEqual(back.islands.town.world, store.islands.town.world)
  assert.deepEqual(back.islands.farm.drafts, store.islands.farm.drafts)
  for (const each of Object.values(back.islands)) { assert.ok(each.running.every((code) => code === null)); assert.deepEqual(each.stopped, []) }
  assert.ok(!pack(store).includes('volume'))
})

test('이상한 파일은 받지 않는다', () => {
  for (const text of ['', '{', 'null', '[]', '{}', '"toris-island"', ' '.repeat(LARGEST + 1)]) assert.equal(unpack(text), null)
  assert.ok(changed(() => {}))
  for (const [name, change] of Object.entries<(file: any) => void>({
    '다른 게임': (f) => { f.game = 'other' }, '다른 판': (f) => { f.version = 9 }, '섬 없음': (f) => { delete f.islands.farm },
    '코드가 글이 아님': (f) => { f.islands.farm.drafts = [{}] }, '코드가 너무 김': (f) => { f.islands.farm.drafts = ['x'.repeat(200_000)] },
    '돈이 글': (f) => { f.islands.farm.world.coins = '많이' }, '밭이 모자람': (f) => { f.islands.farm.world.plots.pop() }, '밭이 비었음': (f) => { f.islands.farm.world.plots.fill(null) },
    '로봇이 없음': (f) => { f.islands.town.world.robots = [] }, '섬이 바뀜': (f) => { f.islands.town.world = f.islands.farm.world }
  })) assert.equal(changed(change), null, name)
})

test('모르는 칸은 버리고, 편지함의 이상한 값은 뺀다', () => {
  const back = changed((f) => { f.islands.moon = f.islands.farm; f.now = 'moon'; f.settings = { volume: 9 }; f.mail.solved.memo = '어제'; f.mail.drafts.x = 3 })!
  assert.deepEqual(Object.keys(back.islands), ['farm', 'town'])
  assert.equal(back.now, 'farm')
  assert.ok(!('settings' in back))
  assert.deepEqual(back.mail!.solved, { 'repeat-call': 5 })
  assert.deepEqual(back.mail!.drafts, { 'card-trade': 'x = 1' })
})

test('파일 받기는 잠깐 끊긴 것만 다시 한다', async (t) => {
  let calls = 0
  const answers = (...list: (number | null)[]) => {
    calls = 0
    t.mock.method(globalThis, 'fetch', async () => { const status = list[calls++]; if (status === null) throw new TypeError('Failed to fetch'); return new Response(status === 200 ? 'ok' : '', { status }) })
  }
  answers(null, 503, 200)
  assert.equal((await bytes('/a', [1, 1])).byteLength, 2)
  assert.equal(calls, 3)
  answers(404, 200)
  await assert.rejects(bytes('/a', [1, 1]))
  assert.equal(calls, 1)
  answers(null, null, null, 200)
  await assert.rejects(bytes('/a', [1, 1]))
  assert.equal(calls, 3)
  let tried = 0
  assert.equal(await again(async () => { if (tried++ < 1) throw new Error('x'); return 'y' }, [1, 1]), 'y')
})

test('오늘의 물길 기록과 교역 배도 함께 옮기고, 이상한 값은 뺀다', () => {
  const store = played(), daily = store.daily = openDaily(null, Date.now())
  recordRiver(daily, '2026-12-25', { score: 210 })
  recordShip(daily, { score: 5 })
  daily.riverCode = 'drift(0)'
  store.owed = { id: 'ship-0-2026-12-25', amount: 830 }
  const back = unpack(pack(store))!
  assert.deepEqual(back.daily, daily)
  assert.deepEqual(back.owed, store.owed)
  const odd = (change: (file: any) => void) => { const file = JSON.parse(pack(store)); change(file); return unpack(JSON.stringify(file))! }
  assert.deepEqual(odd((f) => { delete f.daily }).daily, openDaily(null, Date.now()))
  assert.deepEqual(odd((f) => { f.daily = 'x' }).daily, openDaily(null, Date.now()))
  assert.equal(odd((f) => { f.daily.riverCode = 'x'.repeat(200_000) }).daily!.riverCode, null)
  for (const owed of [{ id: 'ship-0-2026-12-25', amount: 1e9 }, { id: 'repeat-call', amount: 5 }, 3, null]) assert.equal(odd((f) => { f.owed = owed }).owed, undefined)
})

test('첫 제출 기록도 파일에 담기고, 이상한 값은 버린다', () => {
  const store = played(), at = Date.now() - 60000
  store.skill = { 'room-heat': { opened: at, spent: 5000, first: false, sent: at + 5000, solved: at + 9000 } }
  assert.deepEqual(unpack(pack(store))!.skill!['room-heat'], store.skill['room-heat'])
  const odd = changed((file) => { file.skill = { constructor: store.skill!['room-heat'], 'room-heat': 3, 'day-work': { opened: 'x', spent: -1, first: 1 } } })!
  assert.deepEqual(Object.keys(odd.skill!).filter((id) => !odd.mail!.opened[id] && !odd.mail!.solved[id]), ['day-work'])
  assert.deepEqual(odd.skill!['day-work'], { opened: null, spent: null, first: null, sent: null, solved: null })
})
