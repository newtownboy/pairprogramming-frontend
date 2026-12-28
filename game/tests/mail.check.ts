import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { DAY_MS, openMail, openPost, passGoals, POSTS, solvePost, tryPost, waiting, type Mail } from '../src/mail.ts'
import { PROBLEMS } from '../engine/skill.ts'
import { LETTERS } from '../src/content/letters.ts'

const START = Date.parse('2026-12-25T21:00:00+09:00')
const ids = (mail: Mail, now: number) => waiting(mail, now).map((each) => each.id)
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('단계를 끝낸 날 첫날 문제가 오고, 그 문제를 푼 7일 뒤에 다음 문제가 온다', () => {
  const pairs = POSTS.filter((each) => each.days === 7)
  assert.equal(pairs.length, 8)
  for (const { id: later, after } of pairs) {
    const first = (after as { solved: string }).solved
    const begin = POSTS.find((each) => each.id === first)!.after
    const mail = openMail(null, START)
    assert.deepEqual(waiting(mail, START), [])
    if ('goal' in begin) passGoals(mail, [begin.goal], START)
    else solvePost(mail, begin.solved, START)
    assert.ok(ids(mail, START).includes(first), first)

    // 단계를 끝낸 지 오래돼도 첫날 문제를 풀기 전에는 오지 않는다.
    const solved = START + 20 * DAY_MS
    assert.ok(!ids(mail, solved).includes(later), later)
    solvePost(mail, first, solved)
    assert.ok(!ids(mail, solved + 7 * DAY_MS - 1).includes(later), `${later}: 7일 되기 1ms 전`)
    assert.ok(ids(mail, solved + 7 * DAY_MS).includes(later), `${later}: 꼭 7일`)
    assert.ok(ids(mail, solved + 300 * DAY_MS).includes(later), `${later}: 늦게 열어도 기다림`)
    assert.ok(!ids(mail, solved + 7 * DAY_MS).includes(first), `${first}: 푼 편지는 사라짐`)
    solvePost(mail, later, solved + 8 * DAY_MS)
    assert.ok(!ids(mail, solved + 9 * DAY_MS).includes(later))
  }
})

test('연습 편지의 남은 하나는 3일 뒤에 온다', () => {
  const mail = openMail(null, START)
  passGoals(mail, ['map'], START)
  assert.deepEqual(ids(mail, START), ['room-heat', 'office-seats'])
  assert.deepEqual(ids(mail, START + 3 * DAY_MS - 1), ['room-heat', 'office-seats'])
  assert.deepEqual(ids(mail, START + 3 * DAY_MS), ['room-heat', 'office-seats', 'sign-board'])
})

test('이어지는 연습 편지는 앞 문제를 푼 다음 날에 온다', () => {
  const after = POSTS.filter((each) => each.kind === 'order' && 'solved' in each.after)
  assert.ok(after.length)
  for (const { id, after: from } of after) {
    const mail = openMail(null, START), before = (from as { solved: string }).solved
    assert.equal(PROBLEMS[before][1], 'practice', id)
    assert.equal(PROBLEMS[before][0], PROBLEMS[id][0], id)
    solvePost(mail, before, START)
    assert.ok(!ids(mail, START + DAY_MS - 1).includes(id), id)
    assert.ok(ids(mail, START + DAY_MS).includes(id), id)
  }
})

test('heapq는 선물 상자에서 먼저 배우고, 그 문제를 푼 뒤에 측정 문제가 온다', () => {
  const mail = openMail(null, START)
  passGoals(mail, ['choose'], START)
  assert.deepEqual(ids(mail, START), ['fridge-repair'])
  passGoals(mail, ['full'], START + DAY_MS)
  assert.deepEqual(ids(mail, START + DAY_MS), ['fridge-repair', 'gift-wrap'])
  assert.deepEqual(ids(mail, START + 90 * DAY_MS), ['fridge-repair', 'gift-wrap'], '풀지 않으면 측정 문제가 오지 않음')
  solvePost(mail, 'gift-wrap', START + 2 * DAY_MS)
  assert.deepEqual(ids(mail, START + 2 * DAY_MS), ['fridge-repair', 'day-work'])

  // 이미 지난 목표를 한꺼번에 넘겨도 순서는 같다.
  const late = openMail(null, START)
  passGoals(late, ['choose', 'full'], START)
  assert.deepEqual(ids(late, START), ['fridge-repair', 'gift-wrap'])

  assert.match(LETTERS['gift-wrap'].body, /heapq/)
  for (const { id } of POSTS.filter((each) => each.kind === 'bottle'))
    assert.doesNotMatch(Object.values(LETTERS[id]).join() + read(`../problems/${id}/statement.md`) + read(`../problems/${id}/problem.json`), /heap|힙(?!니)/i, id)
})

test('섬에서 배우지 않은 도구는 연습 편지에서 알려 준 뒤에 측정 문제가 온다', () => {
  for (const [goal, first, tool, bottle] of [['three', 'time-sheet', 'split', 'notice-board'], ['split', 'jam-jars', 'heapq', 'kitchen-board'], ['belltower', 'ferry-wait', 'bisect_left', 'stage-carpets']]) {
    const mail = openMail(null, START)
    passGoals(mail, [goal], START)
    assert.deepEqual(ids(mail, START), [first])
    assert.ok(LETTERS[first].body.includes(tool), first)
    solvePost(mail, first, START)
    assert.deepEqual(ids(mail, START), [bottle])
  }
})

test('같은 일을 다시 알려도 날을 새로 세지 않는다', () => {
  const mail = openMail(null, START)
  passGoals(mail, ['parcel', 'memo'], START)
  passGoals(mail, ['parcel', 'memo', 'map'], START + 5 * DAY_MS)
  assert.equal(mail.goals.memo, START)
  solvePost(mail, 'repeat-call', START)
  solvePost(mail, 'repeat-call', START + 6 * DAY_MS)
  assert.ok(ids(mail, START + 7 * DAY_MS).includes('card-trade'))
})

test('저장했다 열어도 이어지고, 빈 저장과 옛 저장도 열린다', () => {
  const mail = openMail(undefined, START)
  passGoals(mail, ['drift'], START)
  openPost(mail, 'drone-battery', START)
  tryPost(mail, 'drone-battery')
  tryPost(mail, 'drone-battery')
  solvePost(mail, 'drone-battery', START + 1000)
  mail.drafts['snow-slope'] = 'x = 1'
  const again = openMail(JSON.parse(JSON.stringify(mail)), START + 2000)
  assert.deepEqual(again, mail)
  assert.equal(again.tries['drone-battery'], 2)
  assert.deepEqual(openMail({ goals: { memo: START } }, START).solved, {})
})

test('시계가 앞서 있던 때의 기록 때문에 편지가 영영 안 오지 않는다', () => {
  const mail = openMail(null, START)
  passGoals(mail, ['full'], START + 900 * DAY_MS)
  solvePost(mail, 'day-work', START + 900 * DAY_MS)
  const fixed = openMail(mail, START)
  assert.ok(!ids(fixed, START).includes('photo-order'))
  assert.ok(ids(fixed, START + 7 * DAY_MS).includes('photo-order'))
})

test('바뀐 문제를 이미 푼 사람에게는 7일 뒤 편지가 제때 오고, 새 문제도 온다', () => {
  const mail = openMail(null, START)
  passGoals(mail, ['split'], START)
  solvePost(mail, 'jam-jars', START)
  solvePost(mail, 'bike-rental', START)
  assert.ok(ids(mail, START).includes('kitchen-board'))
  assert.ok(ids(mail, START + 7 * DAY_MS).includes('market-tags'))
  solvePost(mail, 'kitchen-board', START + 6 * DAY_MS)
  assert.ok(ids(mail, START + 7 * DAY_MS).includes('market-tags'))
  assert.equal(openMail(mail, START + 7 * DAY_MS).solved['bike-rental'], START)
})

test('편지마다 용도와 유형이 맞는 문제가 있고, 모든 문제를 한 번씩 쓴다', () => {
  const hidden = (id: string) => JSON.parse(read(`../problems/${id}/hidden.json`)) as { type: string; purpose: string }
  const folders = readdirSync(new URL('../problems/', import.meta.url), { withFileTypes: true }).filter((each) => each.isDirectory() && each.name !== '__pycache__').map((each) => each.name)
    // 모의고사 문제는 편지로 오지 않는다.
    .filter((name) => hidden(name).purpose !== 'mock')
  // 쿠폰은 첫 섬의 급한 주문이라 배와 함께 온다.
  assert.deepEqual([...POSTS.map((each) => each.id), 'coupon-use'].sort(), folders.sort())
  assert.deepEqual(Object.keys(LETTERS).sort(), POSTS.map((each) => each.id).sort())
  for (const { id, kind, after, days } of POSTS) {
    assert.equal(hidden(id).purpose, kind === 'order' ? 'practice' : days ? 'day7' : 'day0', id)
    if ('solved' in after) assert.equal(hidden(id).type, hidden(after.solved).type, id)
  }
  // 한 단계에서 오는 편지는 모두 같은 유형
  for (const goal of ['three', 'memo', 'map', 'short', 'full', 'split', 'drift', 'belltower']) assert.equal(new Set(POSTS.filter((each) => 'goal' in each.after && each.after.goal === goal).map((each) => hidden(each.id).type)).size, 1, goal)
})

test('편지 글에 유형이 보이지 않는다', () => {
  const spoilers = new RegExp(read('../problems/check.py').match(/SPOILERS = re\.compile\(r"([^"]+)"/)![1], 'i')
  for (const [id, text] of Object.entries(LETTERS)) assert.doesNotMatch(Object.values(text).join('\n'), spoilers, id)
})
