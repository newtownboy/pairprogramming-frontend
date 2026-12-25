import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import {
  bestLoad, bestPath, bestRide, canCompare, dayOf, daysBetween, easyLoad, nearRide, openDaily, percentOf, recentDays, recordRiver, recordShip, riverOf, riverTrial, sendShip,
  SHIP_DAYS, shipHere, shipOrder, shipTrial, smallRiverOf, todayRiver
} from '../engine/daily.ts'
import { Town } from '../engine/town.ts'
import { runTrial, type Trial } from '../engine/trial.ts'
import { CODES } from '../scripts/play-town.ts'
import { open, player } from '../scripts/node-engine.ts'
import {
  DAILY_MISSED, DAILY_TEXTS, hintSteps, RIVER_FIRST_CODE, RIVER_GUIDE, RIVER_TEXTS, SHIP_FIRST_CODE, SHIP_GUIDE, SHIP_TEXTS, shareText, SMALL_FIRST_CODE, SMALL_GUIDE
} from '../src/content/index.ts'

const HOUR = 3600000, DAY = 24 * HOUR
const zone = process.env.TZ
afterEach(() => { if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone })
const at = (tz: string, utc: string) => { process.env.TZ = tz; return Date.parse(utc) }
const run = <M>(trial: Trial<M>, code: string) => runTrial(player, trial, code)
const days = Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2026, 11, 25 + i)).toISOString().slice(0, 10))

// --- 날짜 --------------------------------------------------------------

test('자정에 물길이 바뀌고, 하루 안에서는 같다', () => {
  const midnight = at('Asia/Seoul', '2026-12-25T15:00:00Z')
  assert.equal(dayOf(midnight - 1), '2026-12-25')
  assert.equal(dayOf(midnight), '2026-12-26')
  assert.deepEqual(todayRiver(midnight - 1), todayRiver(midnight - DAY))
  assert.notDeepEqual(todayRiver(midnight - 1).sea, todayRiver(midnight).sea)
})

test('시간대가 달라도 같은 날짜면 같은 물길이다', () => {
  const seoul = todayRiver(at('Asia/Seoul', '2026-12-25T01:00:00Z'))
  assert.deepEqual(todayRiver(at('America/Los_Angeles', '2026-12-25T20:00:00Z')), seoul)
  // 비행기로 날짜를 거슬러 가도 어제의 기록에 이어서 적힌다.
  const now = at('Asia/Seoul', '2026-12-25T16:00:00Z'), daily = openDaily(null, now)
  recordRiver(daily, dayOf(now), { score: 200 })
  process.env.TZ = 'America/Los_Angeles'
  assert.equal(dayOf(now), '2026-12-25')
  recordRiver(daily, dayOf(now), { score: 100 })
  assert.deepEqual(daily.river, { '2026-12-26': { got: 200, tries: 1 }, '2026-12-25': { got: 100, tries: 1 } })
})

test('하루가 23시간이거나 25시간이거나 자정이 없는 날도 날짜는 하나씩 간다', () => {
  for (const [tz, start] of [['America/New_York', '2026-03-05T12:00:00Z'], ['America/New_York', '2026-10-29T12:00:00Z'], ['America/Sao_Paulo', '2018-11-01T12:00:00Z']]) {
    const from = at(tz, start), seen = new Set<string>()
    for (let hour = 0; hour < 6 * 24; hour++) seen.add(dayOf(from + hour * HOUR))
    const list = [...seen]
    for (let i = 1; i < list.length; i++) assert.equal(daysBetween(list[i - 1], list[i]), 1, `${tz} ${list[i]}`)
    const last = from + 6 * DAY
    assert.deepEqual(recentDays(last, 5).map((day) => daysBetween(day, dayOf(last))), [0, 1, 2, 3, 4])
  }
  assert.equal(daysBetween('2027-02-28', '2027-03-01'), 1)
  assert.equal(daysBetween('2028-02-28', '2028-03-01'), 2)
})

// --- 오늘의 물길 --------------------------------------------------------

/** 어느 날에나 가장 좋은 길을 찾는 코드 */
const PERFECT = `sea = river()
wide = len(sea[0])
best = {(wide, y, left): 0 for y in range(7) for left in range(turns + 1)}
go = {}
for x in range(wide - 1, -1, -1):
    for y in range(7):
        for left in range(turns + 1):
            ways = [(sea[n][x] + best[x + 1, n, left - (n != y)], n) for n in range(7) if abs(n - y) <= reach and left >= (n != y)]
            best[x, y, left], go[x, y, left] = max(ways)
y, left = 3, turns
for x in range(wide):
    n = go[x, y, left]
    drift(n - y)
    y, left = n, left - (n != y)`
const NEAR = `y = 3
for x in range(23):
    sea = river()
    ways = [n for n in (y, y - 1, y + 1) if 0 <= n < 7]
    n = max(ways, key=lambda n: sea[n][0])
    drift(n - y)
    y = n`
const ISLAND = CODES['ㅍ 끝에서부터 적어 두기'] ?? (await import('../scripts/play-town.ts')).RIDES['ㅍ 끝에서부터 적어 두기']

test('가장 좋은 길은 실제로 탈 수 있고, 어느 날에나 고쳐 볼 거리가 있다', async () => {
  for (const day of days.slice(0, 9)) {
    const river = riverOf(day)
    const perfect = await run(riverTrial(river), PERFECT)
    assert.equal(perfect.problem, null, perfect.problem?.message)
    assert.equal(perfect.score, river.best, day)
    assert.equal(percentOf(perfect.score, river.best), 100)
    assert.equal(perfect.moves.reduce((sum, { lane, shells }, x) => { assert.equal(river.sea[lane][x], shells); return sum + shells }, 0), perfect.score)
    const [first, near] = [await run(riverTrial(river), RIVER_FIRST_CODE), await run(riverTrial(river), NEAR)]
    assert.ok(first.score > 0 && first.score < river.best * 0.7, `${day} ${first.score}`)
    assert.ok(near.score < river.best * 0.91, `${day} ${near.score}/${river.best}`)
  }
  // 한 해 내내 앞만 보는 코드보다 10% 넘게 나아질 자리가 있다.
  for (let i = 0; i < 366; i++) {
    const { day, sea, turns, reach, best } = riverOf(new Date(Date.UTC(2026, 11, 25 + i)).toISOString().slice(0, 10))
    assert.ok(nearRide(sea, turns, reach) <= best * 0.9, day)
  }
  assert.deepEqual(new Set(days.slice(0, 3).map((day) => riverOf(day).kind)), new Set(['calm', 'few', 'wide']))
})

test('섬에서 쓰던 해류 코드가 그대로 돌고, 규칙이 바뀐 날에는 더 나은 길이 남는다', async () => {
  for (const day of days.slice(0, 6)) {
    const river = riverOf(day), { score, problem, endless } = await run(riverTrial(river), ISLAND)
    assert.deepEqual([problem, endless], [null, false], day)
    if (river.kind === 'calm') assert.equal(score, river.best)
    else assert.ok(score > 0 && score < river.best, `${day} ${score}/${river.best}`)
  }
})

test('작은 물길은 처음 코드로도 조개를 건지고, 견주는 코드와 가장 좋은 길로 갈수록 오른다', async () => {
  const near = `y = 1
for x in range(8):
    sea = river()
    if y > 0 and sea[y - 1][0] > sea[y][0]:
        y = y - 1
        drift(-1)
    elif y < 2 and sea[y + 1][0] > sea[y][0]:
        y = y + 1
        drift(1)
    else:
        drift(0)`
  const perfect = PERFECT.replaceAll('range(7)', 'range(3)').replace('y, left = 3, turns', 'y, left = 1, turns')
  let sum = [0, 0]
  for (const day of days) {
    const river = smallRiverOf(day)
    assert.deepEqual([river.sea.length, river.sea[0].length, river.kind], [3, 8, 'small'])
    assert.deepEqual(smallRiverOf(day), river)
    const [first, better, best] = [await run(riverTrial(river), SMALL_FIRST_CODE), await run(riverTrial(river), near), await run(riverTrial(river), perfect)]
    assert.equal(first.problem ?? better.problem ?? best.problem, null, day)
    assert.equal(first.moves.length, 8)
    assert.ok(first.score > 0 && first.score <= river.best * 0.75, `${day}: ${first.score} / ${river.best}`)
    assert.equal(best.score, river.best, day)
    sum = [sum[0] + first.score / river.best, sum[1] + better.score / river.best]
  }
  assert.ok(sum[0] < sum[1], `평균 ${sum.map((each) => Math.round(each / days.length * 100))}`)
})

test('겹쳐 보는 길은 그날의 규칙대로 갈 수 있고, 가장 좋은 길만큼 건진다', () => {
  for (const river of days.flatMap((day) => [riverOf(day), smallRiverOf(day)])) {
    const trial = riverTrial(river), path = bestPath(river)
    let y = (river.sea.length - 1) / 2
    for (const lane of path) { trial.command('drift', [lane - y]); y = lane }
    assert.deepEqual(trial.moves.map((each) => each.lane), path, river.day)
    assert.deepEqual([trial.score(), trial.missed], [river.best, {}], river.day)
  }
  assert.deepEqual([undefined, { tries: 3 }, { tries: 4 }].map(canCompare), [false, false, true])
})

test('작은 물길의 기록은 큰 물길의 기록과 섞이지 않고, 작은 물길이 없던 저장도 그대로 열린다', () => {
  const old = { river: { '2026-12-25': { got: 200, tries: 4 } }, riverCode: 'drift(1)', ship: { number: 2, sentOn: null, best: 5, code: null } }
  const daily = openDaily(old, Date.now())
  recordRiver(daily, '2026-12-25', { score: 40 }, 'small')
  assert.deepEqual(daily, { ...old, small: { '2026-12-25': { got: 40, tries: 1 } }, smallCode: null })
  assert.deepEqual(openDaily(JSON.parse(JSON.stringify(daily)), Date.now()), daily)
})

test('기록은 가장 좋은 것만 남고, 자정을 넘겨도 떠난 날에 적힌다', () => {
  const daily = openDaily(undefined, Date.now())
  assert.equal(recordRiver(daily, '2026-12-25', { score: 200 }), true)
  assert.equal(recordRiver(daily, '2026-12-25', { score: 150 }), false)
  assert.equal(recordRiver(daily, '2026-12-25', { score: 200 }), false)
  assert.deepEqual(daily.river, { '2026-12-25': { got: 200, tries: 3 } })
  assert.equal(percentOf(334, 335), 99)
})

// --- 교역 배 ------------------------------------------------------------

const slowLoad = (number: number) => {
  const { goods, room, most, kind } = shipOrder(number)
  let best = 0
  for (let pick = 0; pick < 1 << goods.length; pick++) {
    const list = goods.filter((_, i) => pick & (1 << i))
    if (list.length > most || list.reduce((sum, each) => sum + each.weight, 0) > room) continue
    best = Math.max(best, kind === 'many' ? list.length : list.reduce((sum, each) => sum + each.price, 0))
  }
  return best
}

const BEST_LOAD = `from itertools import combinations
boxes = goods()
def value(pack):
    return ONE
packs = [p for n in range(most + 1) for p in combinations(boxes, n) if sum(b[3] for b in p) <= room]
for box in max(packs, key=value):
    load(box[0])`

test('교역 배의 가장 좋은 짐은 실제로 실을 수 있고, 적힌 순서대로 싣는 것보다 낫다', async () => {
  let better = 0
  for (let number = 0; number < 12; number++) {
    const order = shipOrder(number)
    assert.equal(order.best, slowLoad(number), `${number}번째`)
    const first = await run(shipTrial(order), SHIP_FIRST_CODE)
    assert.ok(first.score > 0 && first.problem === null)
    better += first.score < order.best ? 1 : 0
    if (number > 2) continue
    const best = await run(shipTrial(order), BEST_LOAD.replace('ONE', order.kind === 'many' ? 'len(pack)' : 'sum(b[2] for b in pack)'))
    assert.equal(best.problem, null, best.problem?.message)
    assert.equal(best.score, order.best)
  }
  assert.ok(better >= 11, `${better}`)
  for (let number = 0; number < 120; number++) { const order = shipOrder(number); assert.ok(easyLoad(order) <= order.best * 0.9, `${number}번째`) }
})

test('배는 보낼 때까지 기다리고, 보내면 사흘 뒤에 다음 주문이 온다', () => {
  const now = at('Asia/Seoul', '2026-12-25T14:59:00Z'), daily = openDaily(null, now)
  assert.ok(shipHere(daily, now) && shipHere(daily, now + 400 * DAY))
  assert.equal(sendShip(daily, now), null, '아무것도 싣지 않고 보낼 수는 없다')
  const { best } = shipOrder(0)
  recordShip(daily, { score: best })
  assert.equal(recordShip(daily, { score: 1 }), false)
  assert.deepEqual(sendShip(daily, now), { id: 'ship-0-2026-12-25', amount: 1000 })
  assert.deepEqual([daily.ship.number, daily.ship.best], [1, 0])
  recordShip(daily, { score: 10 })
  assert.equal(sendShip(daily, now), null)
  // 23시 59분에 보냈으면 이틀하고 2분 뒤가 사흘째 날이다.
  assert.equal(shipHere(daily, now + 2 * DAY), false)
  assert.equal(shipHere(daily, now + 2 * DAY + 2 * 60000), true)
})

test('보상은 섬에서 한 번만 받는다', () => {
  const town = new Town(), daily = openDaily(null, Date.now())
  recordShip(daily, { score: 1 })
  const { id, amount } = sendShip(daily, Date.now())!
  assert.ok(amount > 0)
  assert.equal(town.thank(id, amount), amount)
  assert.equal(town.thank(id, amount), 0)
})

// --- 시계와 저장 --------------------------------------------------------

test('시계를 앞으로 돌렸다 되돌려도 다음 배는 사흘 안에 온다', () => {
  const now = at('Asia/Seoul', '2026-12-25T03:00:00Z'), ahead = now + 3000 * DAY
  const daily = openDaily(null, ahead)
  recordShip(daily, { score: 1 })
  recordRiver(daily, dayOf(ahead), { score: 100 })
  sendShip(daily, ahead)
  const back = openDaily(JSON.parse(JSON.stringify(daily)), now)
  assert.equal(back.ship.sentOn, '2026-12-25')
  assert.equal(shipHere(back, now + SHIP_DAYS * DAY), true)
  assert.deepEqual(back.river, daily.river, '기록은 지우지 않는다')
})

test('저장이 그대로 이어지고, 없거나 깨진 저장은 빈 것으로 연다', () => {
  const now = Date.now(), fresh = openDaily(undefined, now)
  const daily = openDaily(null, now)
  recordRiver(daily, '2026-12-25', { score: 200 })
  recordShip(daily, { score: 3 })
  daily.riverCode = 'drift(0)'
  assert.deepEqual(openDaily(JSON.parse(JSON.stringify(daily)), now), daily)
  for (const broken of [null, 3, '물', [], { river: 3, ship: 'x' }, { river: { 어제: { got: 1, tries: 1 }, '2026-02-31': { got: 1, tries: 1 }, '2026-12-25': null }, ship: null },
    { ship: { number: -1, sentOn: '9999-99-99', best: 'x', code: 3 } }, { riverCode: {}, ship: { number: 1.5, sentOn: 5, best: null } }]) {
    assert.deepEqual(openDaily(broken, now), fresh, JSON.stringify(broken))
  }
  assert.throws(() => riverOf('2026-02-31'))
})

// --- 코드 돌리기 --------------------------------------------------------

test('끝나지 않는 코드, 오류, 잘못 쓴 명령에서도 끝나고 까닭을 알려 준다', async () => {
  const river = () => riverTrial(riverOf('2026-12-25')), ship = () => shipTrial(shipOrder(1))
  assert.equal((await run(river(), 'while True:\n    drift(0)')).endless, false)
  assert.equal((await run(river(), 'while True:\n    river()')).endless, true)
  assert.equal((await run(ship(), 'while True:\n    load(1)')).endless, true)
  assert.match((await run(river(), 'while True:\n    pass')).problem!.message, /./)
  assert.equal((await run(river(), 'drift(0)\ndrift(')).problem!.line, 2)
  assert.equal((await run(river(), 'drift(0)\nprint(x)')).problem!.line, 2)
  for (const code of ['drift()', 'drift(5)', 'drift("위")', 'drift(None)', 'river(1)']) assert.match((await run(river(), code)).problem!.message, /넣/, code)
  for (const code of ['load()', 'load("귤")', 'load(goods()[0])', 'goods(1)']) assert.match((await run(ship(), code)).problem!.message, /넣/, code)
  assert.deepEqual((await run(ship(), 'load(1)\nload(1)\nload(99)\nload(-1)')).missed, { twice: 1, none: 2 })
  for (const why of ['turns', 'heavy', 'most', 'twice', 'none']) assert.ok(DAILY_MISSED[why])
  const short = await run(river(), 'drift(0)\nprint("끝")')
  assert.deepEqual([short.moves.length, short.output], [1, ['끝']])
})

test('섬이 도는 중에 타 봐도 섬의 결과가 달라지지 않는다', async () => {
  const play = async (trial: boolean) => {
    const town = new Town(), game = open(town)
    await game.apply(0, CODES[Object.keys(CODES)[1]])
    for (let i = 0; i < 20; i++) {
      const going = game.advance(3000)
      if (trial) await Promise.all([run(riverTrial(riverOf(days[i])), PERFECT), run(shipTrial(shipOrder(i)), SHIP_FIRST_CODE)])
      await going
    }
    assert.equal(game.runners[0].problem, null)
    return town.save()
  }
  assert.deepEqual(await play(true), await play(false))
})

// --- 글 ----------------------------------------------------------------

test('도감과 힌트의 예시가 돌고, 글이 규칙과 맞는다', async () => {
  const river = riverOf(days.find((day) => riverOf(day).kind === 'wide')!)
  for (const [guide, trial] of [[RIVER_GUIDE, () => riverTrial(river)], [SHIP_GUIDE, () => shipTrial(shipOrder(2))]] as const) {
    const { commands, values } = (trial as () => Trial)()
    assert.deepEqual(guide.map((each) => each.name).sort(), [...commands, ...Object.keys(values)].sort())
    for (const { name, example, text } of guide) {
      const { problem, endless, missed } = await run((trial as () => Trial)(), example)
      assert.deepEqual([problem, endless, missed], [null, false, {}], name)
      assert.ok(text.length <= 32 && example.split('\n').length <= 6, name)
    }
  }
  for (const [texts, trial] of [[RIVER_TEXTS, () => riverTrial(river)], [SHIP_TEXTS, () => shipTrial(shipOrder(1))]] as const) {
    for (const [kind, { hint }] of Object.entries(texts)) {
      assert.equal(hintSteps(hint).length, 3, kind)
      assert.ok(hint.example!.split('\n').length <= 4, kind)
      assert.doesNotMatch(hint.example!, /drift\(|load\(/, '그대로 답이 되는 예시는 주지 않는다')
      const { problem, output } = await run((trial as () => Trial)(), hint.example!)
      assert.equal(problem, null, `${kind}: ${problem?.message}`)
      assert.ok(output.length, kind)
    }
  }
  for (const { name, example } of SMALL_GUIDE) assert.equal((await run(riverTrial(smallRiverOf(days[0])), example)).problem, null, name)
  assert.equal((await run(riverTrial(smallRiverOf(days[0])), RIVER_TEXTS.small.hint.example!)).problem, null)
  const few = riverOf(days.find((day) => riverOf(day).kind === 'few')!)
  assert.equal(few.turns, 6)
  assert.match(RIVER_TEXTS.few.title, /여섯/)
  assert.equal(shipOrder(2).most, 4)
  const texts: string[] = []
  const walk = (value: unknown, key = '') => {
    if (typeof value === 'string') { if (key !== 'example') texts.push(value) } else if (value) for (const [k, each] of Object.entries(value)) walk(each, k)
  }
  walk({ RIVER_TEXTS, SHIP_TEXTS, RIVER_GUIDE, SMALL_GUIDE, SHIP_GUIDE, DAILY_TEXTS, DAILY_MISSED })
  for (const text of texts) {
    assert.equal(text.split('`').length % 2, 1, text)
    assert.ok(text.length <= 150, text)
    // 날마다 오라고 재촉하지 않는다.
    assert.doesNotMatch(text, /틀렸|잘못했|실패|로봇|도토리|다람쥐|연속|출석|놓치지 마|서두르|마감/, text)
  }
})

test('나누는 글에는 날짜와 기록만 있다', () => {
  const { day, kind, best } = riverOf('2026-12-25'), got = best - 1
  const text = shareText({ day, kind, best, got, percent: percentOf(got, best), tries: 4 })
  assert.match(text, /2026-12-25/)
  assert.match(text, /99%, 4번/)
  assert.equal(text.split('🐚').length - 1, 9)
  assert.equal(bestLoad([], 5, 0, 'many') + bestRide([[1], [1], [1], [2], [1], [1], [1]], 0, 1), 2)
})
