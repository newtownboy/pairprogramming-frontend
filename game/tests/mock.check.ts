import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fromMocks, mended, openHabits, similar, tally, unmended, type Reading } from '../engine/habits.ts'
import { advise } from '../engine/help.ts'
import { answer, finishMock, openMock, passTime, review, settled, startMock } from '../engine/mock.ts'
import { LONGEST_LOOK, MOCK, openProblem, PROBLEMS, type Skill } from '../engine/skill.ts'

const T = Date.UTC(2026, 11, 25), begin = (skill: Skill = {}) => startMock(skill, 1)!

const SHARED: Reading = { labels: [{ label: 'shared-rows', line: 3 }], habits: ['dict'] }

test('보고 있던 시간만 줄고, 0 밑으로 내려가지 않는다', () => {
  const mock = begin()
  passTime(mock, 1000)
  passTime(mock, LONGEST_LOOK + 1)
  passTime(mock, -5000)
  assert.equal(mock.left, MOCK.minutes * 60000 - 1000)
  mock.left = 400
  passTime(mock, 1000)
  assert.equal(mock.left, 0)
})

test('답은 처음 것만 남고, 열어 보고 안 낸 문제는 못 푼 것으로, 열지 않은 문제는 처음 보는 것으로 남는다', () => {
  const skill: Skill = {}, mock = begin(), [a, b, c, d] = mock.ids
  for (const id of [a, b, c]) openProblem(skill, id, T)
  answer(mock, a, true)
  answer(mock, a, false)
  answer(mock, b, false)
  finishMock(mock, skill, openHabits(null, T), T + 1000)
  assert.deepEqual(mock.sent, { [a]: true, [b]: false })
  assert.equal(skill[c].first, false)
  assert.equal(skill[d], undefined)
  assert.deepEqual(new Set(review(mock)), new Set([b, c, d].map((id) => PROBLEMS[id][0])))
  answer(mock, d, true)
  assert.equal(mock.sent[d], undefined, '끝난 뒤에는 바뀌지 않는다')
})

test('닫았다 열어도 남은 시간, 코드, 낸 답이 그대로이고, 이상하거나 없어진 문제의 저장은 버린다', () => {
  const mock = begin()
  passTime(mock, 5000)
  Object.assign(mock, { at: 2, drafts: { [mock.ids[0]]: 'x = 1' } })
  answer(mock, mock.ids[1], true, SHARED)
  assert.deepEqual(openMock(JSON.parse(JSON.stringify(mock))), mock)
  for (const odd of [null, 3, {}, { ...mock, ids: mock.ids.slice(1) }, { ...mock, ids: [...mock.ids.slice(1), 'gone'] }, { ...mock, ids: [...mock.ids.slice(1), 'room-heat'] }, { ...mock, left: 'x' }, { ...mock, ids: mock.ids.map(() => mock.ids[0]) }]) assert.equal(openMock(odd), undefined)
  assert.equal(openMock({ ...mock, left: 1e12, at: 9 })!.left, MOCK.minutes * 60000)
})

test('모의고사 중에는 도움도 실수 이름도 없고, 끝난 뒤에만 기록에 남는다', () => {
  const skill: Skill = { 'room-heat': { opened: T, spent: 1, first: true, sent: T, solved: T } }, habits = openHabits(null, T), mock = begin(skill), [a, b] = mock.ids
  for (const id of [a, b]) openProblem(skill, id, T)
  answer(mock, a, false, SHARED)
  answer(mock, b, true, { labels: [], habits: ['dict'] })
  assert.deepEqual(habits, openHabits(null, T))
  for (const id of mock.ids) assert.equal(advise(habits, id, 'wrong', SHARED), null)
  // 실력 창과 편지 권하기에는 모의고사를 뺀 기록을 준다.
  assert.deepEqual(Object.keys(settled(skill, mock)), ['room-heat'])
  finishMock(mock, skill, habits, T + 1)
  finishMock(mock, skill, habits, T + 2)
  assert.equal(settled(skill, mock), skill)
  assert.deepEqual(habits.notes, [{ source: a, label: 'shared-rows', at: T + 1, times: 1, help: 0, fixed: false }])
  assert.equal(tally(habits).used.dict, 1)
  assert.deepEqual([fromMocks(habits), mended(habits), unmended(habits)], [[{ label: 'shared-rows', times: 1 }], [], 0])
  assert.equal(similar(habits, 'day-work', ['shared-rows'])[0].source, a)
})
