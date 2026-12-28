import assert from 'node:assert/strict'
import { test } from 'node:test'
import { helped, LABELS, openHabits, submitted, type Label, type Reading } from '../engine/habits.ts'
import { advise, helps, lookBack, nextLetters } from '../engine/help.ts'
import { forecast, growth, judged, look, openProblem, PROBLEMS, samples, type Attempt, type Skill } from '../engine/skill.ts'
import { helpSteps, KIND_NAMES, LETTERS, MISTAKES, TOWN_SYNTAX, WHY_TEXTS } from '../src/content/index.ts'
import { POSTS } from '../src/mail.ts'

const DAY = 86400000, T = Date.UTC(2026, 11, 25)
const reading = (...labels: Label[]): Reading => ({ labels: labels.map((label, i) => ({ label, line: i + 3 })), habits: [] })
/** 그 문제에서 실수를 하고 도움을 step까지 본 뒤 고친다. */
const mend = (record: ReturnType<typeof openHabits>, id: string, label: Label, step: 0 | 1 | 2 | 3, at: number) => {
  submitted(record, id, reading(label), 'wrong', at)
  helped(record, id, label, step)
  submitted(record, id, reading(), 'pass', at)
}

// --- 도움말 ------------------------------------------------------------

test('도움은 연습 편지에서만, 낸 답이 맞지 않았을 때만 준다', () => {
  const record = openHabits(null, T)
  for (const [id, [, purpose]] of Object.entries(PROBLEMS)) assert.equal(advise(record, id, 'wrong', reading('one-way')) !== null, purpose === 'practice', id)
  assert.equal(advise(record, 'slope-walk', 'pass', reading()), null)
  assert.equal(advise(record, 'mix', 'wrong', reading()), null)
  // 유리병 편지는 "도움말 없이 혼자 풀어 보는 문제"라고 적혀 있다.
  for (const { id, kind } of POSTS) assert.equal(helps(id), kind === 'order', id)
})

test('실수가 여럿이면 전에 자주 한 것부터 말하고, 전에 통한 단계까지 열어 둔다', () => {
  const record = openHabits(null, T)
  assert.deepEqual(advise(record, 'slope-walk', 'wrong', reading('shared-rows', 'one-side')), { verdict: 'wrong', hidden: false, label: 'shared-rows', line: 3, wrong: null, past: null, start: 1 })
  mend(record, 'contact-chain', 'one-side', 3, T)
  mend(record, 'office-seats', 'one-side', 2, T + 1)
  assert.deepEqual(advise(record, 'slope-walk', 'wrong', reading('shared-rows', 'one-side')), { verdict: 'wrong', hidden: false, label: 'one-side', line: 4, wrong: null, past: 'office-seats', start: 2 })
  mend(record, 'sign-board', 'one-side', 0, T + 2)
  assert.equal(advise(record, 'slope-walk', 'wrong', reading('one-side'))!.start, 1)
  assert.deepEqual(advise(record, 'slope-walk', 'slow', reading()), { verdict: 'slow', hidden: false, label: null, line: null, wrong: null, past: null, start: 1 })
})

test('도움말은 세 단계이고, 묻는 말로 시작하고, 고치는 코드를 말하지 않는다', () => {
  const guide = TOWN_SYNTAX.slice(0, 2), titleOf = (id: string) => LETTERS[id]?.title ?? null
  for (const label of [...LABELS, null]) for (const verdict of ['wrong', 'slow', 'error'] as const) for (const hidden of [false, true]) {
    const steps = helpSteps('slope-walk', { verdict, hidden, label, line: label && 7, wrong: null, past: null, start: 1 }, titleOf, guide)
    assert.equal(steps.length, 3)
    assert.match(steps[0], /\?/)
    assert.equal(steps[0].startsWith('7째 줄'), Boolean(label))
    for (const step of steps.slice(0, 2)) {
      assert.ok(step.length <= 120, step)
      assert.doesNotMatch(step, /<=|>=|abs\(|return |틀렸|잘못했|실패|null|undefined/)
    }
    for (const step of steps) assert.equal(step.split('`').length % 2, 1, step)
  }
  const past = helpSteps('slope-walk', { verdict: 'wrong', hidden: false, label: 'one-side', line: 7, wrong: null, past: 'office-seats', start: 1 }, titleOf, [])
  assert.deepEqual([past.length, past[1]], [2, `${MISTAKES['one-side'].why} 전에 "${LETTERS['office-seats'].title}"에서도 같은 실수를 고쳤어요.`])
})

test('예시를 모두 맞힌 뒤에는 예시를 다시 보라고 하지 않는다', () => {
  for (const verdict of ['wrong', 'error'] as const) {
    const [shown, hidden] = [false, true].map((each) => helpSteps('time-sheet', advise(openHabits(null, T), 'time-sheet', verdict, reading(), each)!, () => null, []))
    assert.doesNotMatch(hidden.join(), /한 단계씩 보기|답이 다른 예시/)
    assert.match(hidden[0], /^예시/)
    assert.notDeepEqual(shown, hidden)
  }
})

// --- 돌아보기 ----------------------------------------------------------

test('유리병 편지는 두 번 막혀 닫거나 다 푼 뒤에만 실수를 돌아본다', () => {
  const edge = reading('edge-missed'), twice = reading('counts-twice'), unknown = reading()
  const back = (...from: Parameters<typeof lookBack>) => lookBack(...from).map((each) => each.label)
  assert.deepEqual(back('exit-guide', [], false, false), [])
  assert.deepEqual(back('exit-guide', [edge], false, false), [], '한 번 막힌 뒤에는 아직')
  assert.deepEqual(back('exit-guide', [twice, edge], false, false), ['edge-missed'], '마지막 답의 실수만')
  assert.deepEqual(back('exit-guide', [edge], true, false), ['edge-missed'], '전에 막힌 적이 있으면 두 번째다')
  assert.deepEqual(back('exit-guide', [], true, false), [], '이번에 내지 않았으면 보일 것이 없다')
  assert.deepEqual(back('exit-guide', [edge, unknown], false, false), [], '모르면 비운다')
  assert.deepEqual(back('exit-guide', [edge], false, true), ['edge-missed'])
  assert.deepEqual(back('exit-guide', [edge, twice, edge, unknown], false, true), ['edge-missed', 'counts-twice'], '최근 것부터 한 번씩')
  assert.deepEqual(back('exit-guide', [], false, true), [])
  // 연습 편지에는 도움말이 따로 있고, 모의고사는 결과 화면에서 보인다.
  for (const [id, [, purpose]] of Object.entries(PROBLEMS)) assert.equal(back(id, [edge, edge], false, true).length > 0, purpose === 'day0' || purpose === 'day7', id)
})

test('실수를 돌아본 뒤에 낸 답은 실력, 합격 어림, 늘었는지를 바꾸지 않는다', () => {
  const skill: Skill = {}
  const first = (id: string, right: boolean, at: number) => { openProblem(skill, id, at); look(skill, id, 5000, 0); judged(skill, id, right, at) }
  first('exit-guide', false, T)
  judged(skill, 'exit-guide', false, T + 1)
  // 두 번 막혔으니 여기부터 실수를 볼 수 있다. 첫 제출은 이미 적혔다.
  assert.ok(lookBack('exit-guide', [reading('edge-missed'), reading('edge-missed')], false, false).length)
  const seen = () => structuredClone([samples(skill), forecast(samples(skill), 'normal'), growth(samples(skill))])
  const before = seen()
  look(skill, 'exit-guide', 5000, 0)
  judged(skill, 'exit-guide', false, T + 2)
  judged(skill, 'exit-guide', true, T + 3)
  assert.deepEqual(seen(), before)
  assert.deepEqual([skill['exit-guide'].first, skill['exit-guide'].solved], [false, T + 3])
  // 7일 뒤 문제는 처음 보는 문제라 그 첫 제출로 새로 잰다.
  first('meeting-spot', true, T + 7 * DAY)
  assert.deepEqual(samples(skill).map(({ id, right }) => [id, right]), [['exit-guide', false], ['meeting-spot', true]])
})

// --- 다음 편지 ---------------------------------------------------------

const attempt = (first: boolean, at: number, solved = true): Attempt => ({ opened: at, spent: 1, first, sent: at, solved: solved ? at : null })
const order = (ids: string[], skill: Skill, later: string[] = [], now = T) => nextLetters(ids.map((id) => ({ id })), skill, later, now).map(({ post, why }) => (why ? `${post.id}:${why}` : post.id))

test('기록이 없으면 온 차례 그대로 권한다', () => {
  assert.deepEqual(order(['exit-guide', 'slope-walk', 'office-seats'], {}), ['exit-guide', 'slope-walk', 'office-seats'])
  assert.deepEqual(order([], {}), [])
})

test('7일 뒤 문제, 약한 유형, 오래된 유형 차례로 권하고, 나중에 하기로 한 것은 뒤로 간다', () => {
  const skill = { 'exit-guide': attempt(false, T - 8 * DAY), 'room-heat': attempt(true, T - 9 * DAY), 'repeat-call': attempt(true, T) }
  const ids = ['stamp-rally', 'office-seats', 'slope-walk', 'card-trade']
  assert.deepEqual(order(ids, skill), ['card-trade:week', 'slope-walk:weak', 'office-seats:fade', 'stamp-rally'])
  assert.deepEqual(order(ids, skill, ['card-trade', 'slope-walk']), ['office-seats:fade', 'stamp-rally', 'card-trade:week', 'slope-walk:weak'])
  assert.deepEqual(order(['slope-walk'], skill), ['slope-walk'])
})

test('같은 유형의 재는 문제가 와 있으면 연습을 당기지 않고, 방금 푼 약한 유형은 쉬어 간다', () => {
  const skill = { 'contact-chain': attempt(false, T - DAY), 'repeat-call': attempt(true, T) }
  assert.deepEqual(order(['office-seats', 'exit-guide', 'slope-walk'], skill), ['office-seats', 'exit-guide', 'slope-walk'])
  assert.deepEqual(order(['office-seats', 'slope-walk'], skill), ['slope-walk:weak', 'office-seats'])
  assert.deepEqual(order(['office-seats', 'slope-walk'], { 'contact-chain': attempt(false, T) }), ['office-seats', 'slope-walk'])
})

test('권하는 까닭에 유형의 이름을 적지 않는다', () => {
  for (const text of Object.values(WHY_TEXTS)) for (const name of Object.values(KIND_NAMES)) assert.ok(!text.includes(name))
})
