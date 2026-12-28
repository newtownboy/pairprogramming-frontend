import assert from 'node:assert/strict'
import { test } from 'node:test'
import { helped, LABELS, openHabits, submitted, type Label, type Reading } from '../engine/habits.ts'
import { advise, helps, nextLetters } from '../engine/help.ts'
import { PROBLEMS, type Attempt, type Skill } from '../engine/skill.ts'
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
