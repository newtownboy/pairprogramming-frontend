import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  ability, ASSUME, compare, estimate, firstMeets, forecast, freshStart, growth, IDLE_MS, judged, KINDS, LEAST, look, missedInMocks, MOCK, MOCK_SETS, mockExam, openProblem, openSkill,
  passChance, PROBLEMS, samples, type Kind, type Purpose, type Sample, type Skill
} from '../engine/skill.ts'
import { inside, live, mean, measure, sit, WORLDS } from '../scripts/check-skill.ts'
import { makePerson, rolls } from '../engine/skill.ts'
import { CHANGE_TEXTS, EXAM_TEXTS, forecastText, growthText, KIND_NAMES, MOCK_TEXTS, rangeText, SKILL_TEXTS } from '../src/content/index.ts'

const MINUTE = 60000, T = Date.UTC(2026, 11, 25)
const sample = (kind: Kind, right: boolean, minutes = 20, purpose: Purpose = 'practice'): Sample => ({ id: 'x', kind, purpose, right, spent: minutes * MINUTE })
const many = (count: number, right: (i: number) => boolean, kinds = 5) => Array.from({ length: count }, (_, i) => sample(ASSUME.taught[i % kinds], right(i)))

// --- 기록 --------------------------------------------------------------

test('유형과 용도가 problems/와 같고, 비중을 더하면 1이다', () => {
  const root = new URL('../problems/', import.meta.url)
  const real = readdirSync(root, { withFileTypes: true }).filter((each) => each.isDirectory() && !each.name.startsWith('_')).map(({ name }) => {
    const { type, purpose } = JSON.parse(readFileSync(new URL(`${name}/hidden.json`, root), 'utf8'))
    return [name, [type, purpose]]
  })
  assert.deepEqual(PROBLEMS, Object.fromEntries(real), '문제를 더했으면 engine/skill.ts의 PROBLEMS에도 넣는다')
  assert.ok(Math.abs(Object.values(ASSUME.weights).reduce((sum, each) => sum + each, 0) - 1) < 1e-9)
})

test('다른 문제로 바꾼 문제의 기록도 그대로 남고, 새 문제와 따로 센다', () => {
  const old = { opened: T, spent: 10 * MINUTE, first: true, sent: T + 1, solved: T + 1 }
  const skill = openSkill({ 'bike-rental': old, 'kitchen-board': { ...old, sent: T + 2 } }, null, T + 9)
  assert.deepEqual(skill['bike-rental'], old)
  assert.deepEqual(samples(skill).map(({ id, purpose }) => [id, purpose]), [['bike-rental', 'day0'], ['kitchen-board', 'day0']])
})

test('보고 있던 시간만 세고, 떠나 있거나 잠든 시간은 빼고, 첫 제출 뒤로는 세지 않는다', () => {
  const skill: Skill = {}
  openProblem(skill, 'room-heat', T)
  look(skill, 'room-heat', 5000, 0)
  look(skill, 'room-heat', 5000, IDLE_MS - 1)
  look(skill, 'room-heat', 5000, IDLE_MS)
  look(skill, 'room-heat', 8 * 3600000, 0)
  look(skill, 'room-heat', -3600000, 0)
  assert.equal(skill['room-heat'].spent, 10000)
  judged(skill, 'room-heat', false, T + 60000)
  look(skill, 'room-heat', 5000, 0)
  judged(skill, 'room-heat', true, T + 120000)
  judged(skill, 'room-heat', true, T + 180000)
  openProblem(skill, 'room-heat', T + 200000)
  assert.deepEqual(skill['room-heat'], { opened: T, spent: 10000, first: false, sent: T + 60000, solved: T + 120000 })
  assert.deepEqual(samples(skill).map(({ kind, purpose, right }) => [kind, purpose, right]), [['grid', 'day0', false]])
})

test('옛 저장에서는 아는 것만 읽고, 모르는 값은 null이다', () => {
  const mail = { opened: { 'repeat-call': T, 'card-trade': T, 'room-heat': T, 'exit-guide': T }, tries: { 'repeat-call': 1, 'card-trade': 3, 'room-heat': 2 }, solved: { 'repeat-call': T + 5, 'card-trade': T + 9 } }
  const skill = openSkill(undefined, mail, T + 100)
  assert.deepEqual(skill['repeat-call'], { opened: T, spent: null, first: true, sent: null, solved: T + 5 })
  assert.deepEqual([skill['card-trade'].first, skill['room-heat'].first, skill['exit-guide'].first], [null, null, null])
  // 맞은 것만 알 수 있는 기록을 넣으면 실력이 높게 나온다.
  assert.deepEqual(samples(skill), [])
  judged(skill, 'exit-guide', true, T + 200)
  assert.deepEqual([skill['exit-guide'].first, skill['exit-guide'].solved], [null, T + 200])
})

test('저장이 그대로 이어지고, 깨진 칸은 버린다', () => {
  const skill: Skill = {}
  judged(skill, 'day-work', true, T)
  assert.deepEqual(openSkill(JSON.parse(JSON.stringify(skill)), { opened: { 'day-work': 1 }, solved: { 'day-work': 1 } }, T), skill)
  for (const broken of [null, 3, [], '물', { 'day-work': null, 없는문제: {}, 'room-heat': 3 }]) assert.deepEqual(openSkill(broken, null, T), {})
  assert.deepEqual(openSkill({ 'day-work': { opened: T + 9e9, spent: -4, first: 'x', sent: 'x', solved: NaN } }, null, T)['day-work'], { opened: T, spent: null, first: null, sent: null, solved: null })
})

test('시간이 다 지나도록 못 낸 문제와 늦게 맞힌 문제는 못 푼 것으로 센다', () => {
  const at = { opened: T, sent: T, solved: null }
  const list = samples({ 'day-work': { ...at, spent: ASSUME.limitMs, first: null, sent: null }, 'gift-wrap': { ...at, spent: 5, first: null, sent: null }, 'room-heat': { ...at, spent: ASSUME.limitMs + 1, first: true }, 'exit-guide': { ...at, spent: ASSUME.limitMs, first: true } })
  assert.deepEqual(Object.fromEntries(list.map(({ id, right }) => [id, right])), { 'day-work': false, 'room-heat': false, 'exit-guide': true })
})

// --- 늘었는지 -----------------------------------------------------------

test('유형마다 첫날과 7일 뒤를 견주고, 기록이 적거나 엇갈리면 늘었다고 하지 않는다', () => {
  const pair = (kind: Kind, before: boolean, after: boolean) => [sample(kind, before, 20, 'day0'), sample(kind, after, 20, 'day7')]
  const five = (after: boolean[]) => ASSUME.taught.flatMap((kind, i) => pair(kind, false, after[i]))
  assert.deepEqual([growth([]).verdict, growth([]).more], ['unknown', 5])
  assert.equal(growth(five([true, true, true, true, true]).slice(0, 8)).verdict, 'unknown')
  assert.equal(growth(five([true, true, true, true, true])).verdict, 'up')
  assert.equal(growth(five([true, true, true, true, false])).verdict, 'mixed')
  assert.equal(growth([...five([true, true, true, true, true]), ...pair('code', true, false)]).verdict, 'mixed')
  assert.equal(compare(sample('dp', true, 30), sample('dp', true, 20)), 'better')
  assert.equal(compare(sample('dp', true, 30), sample('dp', true, 25)), 'same')
  assert.equal(compare(sample('dp', false, 30), sample('dp', false, 5)), 'same')
})

test('처음 만난 유형은 첫 문제만 보고, 섬에서 배웠는지를 함께 알려 준다', () => {
  assert.deepEqual(firstMeets([sample('hash', false), sample('hash', true), sample('stack', true)]).map(({ kind, right, taught }) => [kind, right, taught]), [['hash', false, true], ['stack', true, false]])
})

// --- 합격 확률 -----------------------------------------------------------

test('기록이 모자라면 숫자를 내지 않는다', () => {
  assert.deepEqual(forecast([], 'normal'), { ready: false, count: 0, problems: LEAST.problems, kinds: LEAST.kinds })
  assert.deepEqual(forecast(many(LEAST.problems - 1, () => true), 'normal'), { ready: false, count: LEAST.problems - 1, problems: 1, kinds: 0 })
  assert.deepEqual(forecast(many(LEAST.problems, () => true, 2), 'normal'), { ready: false, count: LEAST.problems, problems: 0, kinds: 3 })
})

test('같은 기록이면 같은 답이고, 잘 풀수록 높다', () => {
  const [none, half, all] = [() => false, (i: number) => i % 2 === 0, () => true].map((right) => forecast(many(20, right), 'normal'))
  assert.ok(none.ready && half.ready && all.ready)
  assert.ok(none.chance.high < half.chance.high && half.chance.low < all.chance.low)
  assert.ok(none.plan === null || none.plan.problems.low > all.plan!.problems.low)
  assert.deepEqual(forecast(many(20, () => true), 'normal'), all)
  const hard = forecast(many(20, () => true), 'hard')
  assert.ok(hard.ready && hard.chance.low < all.chance.low)
  assert.ok(!('middle' in all), '가운데 값 하나로 말하지 않는다')
  assert.equal(all.kinds.find((each) => each.kind === 'code')!.range, null)
})

test('어림하는 동안 화면이 멈춘 것처럼 보이지 않게 가볍다', () => {
  // 시간을 바로 재면 PC가 바쁠 때 떨어진다. 같은 때 번갈아 잰 기준 계산과 견준다. 기준은 한가한 PC에서 0.08초쯤이라, 4배면 0.3초쯤이다.
  const spend = (work: () => void) => { const from = performance.now(); work(); return performance.now() - from }
  const basis = () => { let sum = 0; for (let i = 1; i <= 2e6; i++) sum += 1 / (1 + Math.exp(-sum / i)); assert.ok(sum > 0) }
  const list = many(40, (i) => i % 3 > 0), work = () => { forecast(list, 'hard') }
  work()
  basis()
  const rounds = Array.from({ length: 5 }, () => [spend(work), spend(basis)])
  const [forecasts, bases] = [0, 1].map((side) => Math.min(...rounds.map((each) => each[side])))
  assert.ok(forecasts < bases * 4, `어림 ${forecasts}ms, 기준 ${bases}ms`)
})

test('계산식의 합격 확률이 시험을 실제로 여러 번 보게 한 비율과 같다', () => {
  const roll = rolls(3)
  for (let n = 0; n < 12; n++) {
    const person = makePerson(roll)
    assert.ok(Math.abs(passChance(ability(person, freshStart()), 'normal') - sit(person, freshStart(), WORLDS[0], roll, 4000)) < 0.035)
  }
})

test('가짜 사람의 실제 합격 비율이 범위에 든다', () => {
  // 큰 표는 scripts/check-skill.ts로 본다. 여기서는 20개일 때 크게 어긋나지 않는지만 본다.
  for (const world of [WORLDS[0], WORLDS[3], WORLDS[6]]) {
    const row = measure(world, 40, 11, [20], false).rows[0]
    assert.ok(mean(row.map((each) => Number(inside(each)))) >= 0.7, world.name)
    assert.ok(Math.abs(mean(row.map((each) => each.said - each.real))) < 0.1, world.name)
  }
  assert.equal(live(makePerson(rolls(1)), WORLDS[0], rolls(1)).length, 40)
  assert.ok(estimate([], 'normal').chance.high > estimate(many(20, () => false), 'normal').chance.high)
})

// --- 모의고사와 글 --------------------------------------------------------

test('모의고사는 한 문제도 보지 않은 벌을 통째로 낸다', () => {
  const root = new URL('../problems/', import.meta.url)
  const real = Object.keys(PROBLEMS).filter((id) => PROBLEMS[id][1] === 'mock').map((id) => {
    const of = (file: string) => JSON.parse(readFileSync(new URL(`${id}/${file}.json`, root), 'utf8'))
    return { id, ...of('hidden') as { set: number; level: number }, minutes: of('problem').solve_minutes as number }
  })
  assert.equal(MOCK_SETS.flat().length, real.length, '모의고사 문제를 더했으면 MOCK_SETS에도 넣는다')
  MOCK_SETS.forEach((ids, i) => {
    const mine = real.filter((each) => each.set === i + 1)
    assert.deepEqual([...ids].sort(), mine.map(({ id }) => id).sort())
    assert.deepEqual(mine.map(({ level }) => level).sort(), [1, 2, 2, 3])
    assert.equal(new Set(ids.map((id) => PROBLEMS[id][0])).size, MOCK.problems)
    assert.ok(mine.reduce((sum, { minutes }) => sum + minutes, 0) <= MOCK.minutes)
  })
  const skill: Skill = {}
  for (const ids of MOCK_SETS) {
    const orders = new Set<string>()
    for (let seed = 0; seed < 50; seed++) {
      const exam = mockExam(skill, seed)!
      assert.deepEqual(mockExam(skill, seed), exam)
      assert.deepEqual([...exam].sort(), [...ids].sort())
      orders.add(exam.join())
    }
    assert.ok(orders.size > 10, '차례가 늘 같으면 난이도를 짐작할 수 있다')
    openProblem(skill, ids[2], T)
  }
  assert.equal(mockExam(skill, 1), null)
})

test('모의고사에서 맞히지 못한 유형만 다시 보라고 한다', () => {
  const skill: Skill = {}
  for (const id of ['quiz-score', 'clay-balls', 'bread-jam', 'room-heat']) openProblem(skill, id, T)
  judged(skill, 'quiz-score', true, T + 1)
  judged(skill, 'clay-balls', false, T + 1)
  judged(skill, 'clay-balls', true, T + 2)
  judged(skill, 'room-heat', false, T + 1)
  assert.deepEqual(missedInMocks(skill), ['stack', 'search'])
})

test('화면 글은 확률을 범위로 말하고, 겁주거나 보장하지 않는다', () => {
  assert.equal(rangeText({ low: 0.3, high: 0.55 }), '30%~55%')
  assert.equal(rangeText({ low: 0.05, high: 0.2 }), '20% 아래')
  assert.equal(rangeText({ low: 0.8, high: 0.95 }), '80% 위')
  assert.equal(forecastText(forecast(many(12, () => true), 'normal')).note, '문제 8개를 더 풀면 어림할 수 있어요.')
  const shown = [0, 1, 2, 3].map((n) => forecastText(forecast(many(24, (i) => i % 4 < n + 1 && n > 0), 'normal')))
  for (const { chance, note, plan } of shown) assert.ok(chance && plan && /24개/.test(note) && /보장하지 않아요/.test(note))
  const plans = [null, { problems: { low: 0, high: 0 }, weeks: { low: 0, high: 0 } }, { problems: { low: 0, high: 40 }, weeks: { low: 0, high: 8 } }, { problems: { low: 20, high: null }, weeks: { low: 4, high: null } }, { problems: { low: 0, high: null }, weeks: { low: 0, high: null } }, { problems: { low: 20, high: 60 }, weeks: { low: 4, high: 12 } }]
  const said = plans.map((plan) => forecastText({ ready: true, count: 20, chance: { low: 0.3, high: 0.5 }, kinds: [], plan }).plan!)
  assert.equal(new Set(said).size, plans.length)
  assert.match(said[5], /20~60개 .*4~12주/)
  const texts: string[] = [...said, ...shown.map((each) => each.note), ...(['up', 'mixed', 'unknown'] as const).map((verdict) => growthText({ verdict, more: 3 })), MOCK_TEXTS.done(2), MOCK_TEXTS.after([]), MOCK_TEXTS.after(Object.values(KIND_NAMES))]
  const walk = (value: unknown) => { if (typeof value === 'string') texts.push(value); else if (value && typeof value === 'object') Object.values(value).forEach(walk) }
  walk({ KIND_NAMES, EXAM_TEXTS, SKILL_TEXTS, CHANGE_TEXTS, MOCK_TEXTS })
  for (const text of texts) {
    assert.ok(text.length <= 150, text)
    assert.doesNotMatch(text, /틀렸|잘못했|실패|탈락|불합격|부족|증명|로봇|서두르/, text)
  }
  assert.match(SKILL_TEXTS.how[0], new RegExp(`${ASSUME.limitMs / MINUTE}분`))
  assert.ok(said[5].includes(`${ASSUME.goal * 100}%`) && said[5].includes(`${ASSUME.daily}분`))
  assert.ok(MOCK_TEXTS.text.includes(`${MOCK.minutes}분`) && MOCK_TEXTS.text.includes(`${MOCK.problems}문제`))
})
