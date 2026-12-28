import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { loadPyodide } from 'pyodide'
import { articles, forgetHabits, HABITS, helped, LABELS, mended, MOST, openHabits, similar, submitted, tally, type Habit, type Label, type Reading } from '../engine/habits.ts'
import { forgetSkill, judged, openProblem, openSkill, PROBLEMS, samples } from '../engine/skill.ts'
import { GUIDE, HABIT_NAMES, MISTAKES, SHELF, SYNTAX, TOWN_GUIDE, TOWN_SYNTAX } from '../src/content/index.ts'

const file = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const python = await loadPyodide({ jsglobals: Object.create(null) as object, env: { PYTHONHASHSEED: '0', HOME: '/home/pyodide' } })
python.FS.writeFile('explain.py', file('../src/content/explain.py'))
python.FS.writeFile('habits.py', file('../engine/python/habits.py'))
const reader = python.runPython('import sys; sys.path.insert(0, "."); import habits; habits')
const read = (code: string, place: string, verdict: string, statement = ''): Reading => JSON.parse(reader.read(code, place, verdict, statement))
const labels = (...from: Parameters<typeof read>) => read(...from).labels.map(({ label, line }) => [label, line])

/** 코드의 모양이 아니라 흔한 오답과 견주어 붙이는 이름표 */
const COMPARED: Label[] = ['near-sighted', 'once-only', 'counts-twice', 'order-missed', 'condition-missed']
const DAY = 86400000, T = Date.UTC(2026, 11, 25)
const reading = (label: Label[], habits: Habit[] = []): Reading => ({ labels: label.map((each) => ({ label: each, line: 1 })), habits })

// --- 이름표 ------------------------------------------------------------

test('실수마다 이름표와 줄이 맞고, 고친 코드에는 붙지 않는다', () => {
  // [이름표, 줄, 곳, 결과, 글, 틀린 코드, 고친 코드]
  const cases: [Label, number, string, string, string, string, string][] = [
    ['no-start', 2, 'farm', 'error', '', 'while harvest():\n    n += 1', 'n = 0\nwhile harvest():\n    n += 1'],
    ['other-island', 1, 'town', 'error', '', 'plant("wheat")', 'give()'],
    ['no-quotes', 1, 'farm', 'error', '', 'plant(carrot)', 'plant("carrot")'],
    ['no-call', 2, 'town', 'running', '', 'while True:\n    orders', 'while True:\n    orders()'],
    ['name-not-price', 2, 'farm', 'running', '', 'cost = prices()\nplant(max(cost))', 'cost = prices()\nplant(max(cost, key=cost.get))'],
    ['shared-rows', 1, 'letter', 'wrong', '', 'a = [[""] * 2] * 3\na[0][1] = "x"', 'a = [[""] * 2 for _ in range(3)]\na[0][1] = "x"'],
    ['returns-early', 5, 'letter', 'wrong', '', 'def solution(a):\n    s = 0\n    for x in a:\n        s += x\n        return s', 'def solution(a):\n    s = 0\n    for x in a:\n        s += x\n    return s'],
    ['edge-missed', 2, 'letter', 'wrong', '무게가 `w` 이하인 상자', 'def solution(a, w):\n    return sum(x < w for x in a)', 'def solution(a, w):\n    return sum(x <= w for x in a)'],
    ['one-way', 4, 'letter', 'wrong', '두 역은 서로 이어져', 'def solution(roads):\n    near = [[] for _ in range(9)]\n    for u, v in roads:\n        near[u].append(v)', 'def solution(roads):\n    near = [[] for _ in range(9)]\n    for u, v in roads:\n        near[u].append(v)\n        near[v].append(u)'],
    ['one-side', 2, 'letter', 'wrong', '밝기의 차이가', 'def solution(a, k):\n    return a[0][1] - a[1][1] <= k', 'def solution(a, k):\n    return abs(a[0][1] - a[1][1]) <= k'],
    ['cut-average', 2, 'letter', 'wrong', '평균보다 큰', 'def solution(a):\n    mean = sum(a) // len(a)', 'def solution(a):\n    mean = sum(a) / len(a)'],
    ['square-only', 4, 'letter', 'wrong', '', 'def solution(a):\n    s = 0\n    for i in range(len(a)):\n        for j in range(len(a)):\n            s += a[i][j]', 'def solution(a):\n    s = 0\n    for i in range(len(a)):\n        for j in range(len(a[0])):\n            s += a[i][j]'],
    ['set-drops-twins', 7, 'letter', 'wrong', '', 'def solution(a):\n    left = set()\n    for x in a:\n        if -x in left:\n            left.remove(-x)\n        else:\n            left.add(x)', 'def solution(a):\n    left = []\n    for x in a:\n        if -x in left:\n            left.remove(-x)\n        else:\n            left.append(x)'],
    ['stops-before-first', 3, 'letter', 'wrong', '', 'def solution(a):\n    s = 0\n    for i in range(len(a) - 1, 0, -1):\n        s += a[i]', 'def solution(a):\n    s = 0\n    for i in range(len(a) - 1, 0, -1):\n        s += a[i] * a[i - 1]'],
    ['late-mark', 8, 'letter', 'slow', '', 'seen = set()\nline = deque([1])\nwhile line:\n    now = line.popleft()\n    seen.add(now)\n    for to in near[now]:\n        if to not in seen:\n            line.append(to)', 'seen = {1}\nline = deque([1])\nwhile line:\n    now = line.popleft()\n    for to in near[now]:\n        if to not in seen:\n            seen.add(to)\n            line.append(to)'],
    ['search-again', 4, 'letter', 'slow', '', 'def solution(a):\n    old = []\n    for x in a:\n        if x not in old:\n            old.append(x)', 'def solution(a):\n    old = set()\n    for x in a:\n        if x not in old:\n            old.add(x)']
  ]
  assert.deepEqual(cases.map(([label]) => label).sort(), LABELS.filter((each) => !COMPARED.includes(each)).sort())
  for (const [label, line, place, verdict, statement, wrong, fixed] of cases) {
    assert.deepEqual(labels(wrong, place, verdict, statement), [[label, line]], label)
    assert.deepEqual(labels(fixed, place, verdict, statement), [], `${label} 고친 것`)
    assert.deepEqual(labels(wrong, place, 'pass', statement), [], `${label} 통과`)
  }
})

test('맞는 풀이와 느린 풀이에는 엉뚱한 이름표가 붙지 않는다', () => {
  for (const id of Object.keys(PROBLEMS)) {
    const statement = file(`../problems/${id}/statement.md`)
    for (const verdict of ['wrong', 'slow', 'error']) assert.deepEqual(labels(file(`../problems/${id}/solution.py`), 'letter', verdict, statement), [], `${id} ${verdict}`)
    assert.deepEqual(labels(file(`../problems/${id}/slow.py`), 'letter', 'wrong', statement), [], `${id} 느린 풀이`)
  }
})

test('읽지 못하는 코드에는 이름표와 버릇을 비운다', () => {
  for (const code of ['while True', '\0', '(' .repeat(300)]) assert.deepEqual(read(code, 'farm', 'error'), { labels: [], habits: [] })
})

test('코드 버릇을 모양으로 센다', () => {
  assert.deepEqual(read('def solution(a):\n    return a', 'letter', 'pass').habits, [])
  assert.deepEqual(read('def near(a):\n    return {x: 1 for x in a}\nfor i in range(len(a)):\n    for j in sorted(a):\n        pass', 'letter', 'pass').habits, ['nested-loop', 'index-loop', 'dict', 'sort', 'own-function'])
})

// --- 기록 --------------------------------------------------------------

test('같은 실수는 한 줄로 모으고, 통과해야 고친 것으로 적는다', () => {
  const record = openHabits(null, T)
  submitted(record, 'exit-guide', reading(['late-mark']), 'slow', T)
  submitted(record, 'exit-guide', reading([]), 'wrong', T + 1)
  helped(record, 'exit-guide', 'late-mark', 2)
  helped(record, 'exit-guide', 'late-mark', 1)
  helped(record, 'exit-guide', 'one-way', 3)
  submitted(record, 'exit-guide', reading(['late-mark']), 'slow', T + 2)
  assert.deepEqual(record.notes, [{ source: 'exit-guide', label: 'late-mark', at: T + 2, times: 2, help: 2, fixed: false }])
  submitted(record, 'exit-guide', reading([], ['queue']), 'pass', T + 3)
  assert.equal(record.notes[0].fixed, true)
  assert.deepEqual(record.styles, [['exit-guide', ['queue']]])
  submitted(record, 'exit-guide', reading(['late-mark']), 'slow', T + 4)
  assert.equal(record.notes.length, 2)
  submitted(record, 'exit-guide', reading([], ['set']), 'pass', T + 5)
  submitted(record, 'day-work', reading([], ['set']), 'pass', T + 6)
  assert.deepEqual([tally(record).problems, tally(record).used.set, tally(record).used.queue], [2, 2, 0])
})

test('기록은 정한 수를 넘지 않고, 오래된 것부터 지운다', () => {
  const record = openHabits(null, T)
  submitted(record, '옛것', reading(['one-way']), 'wrong', T - MOST.days * DAY)
  for (let i = 0; i < MOST.notes + 50; i++) submitted(record, `s${i}`, reading(['no-call'], ['dict']), 'wrong', T + i)
  assert.equal(record.notes.length, MOST.notes)
  assert.equal(record.notes[0].source, 's50')
  for (let i = 0; i < MOST.styles + 5; i++) submitted(record, `s${i}`, reading([], [...HABITS]), 'pass', T + 1000 + i)
  assert.equal(record.styles.length, MOST.styles)
  assert.equal(record.styles[0][0], 's5')
  assert.ok(JSON.stringify(record).length < 40000, `${JSON.stringify(record).length}자`)
})

test('저장했다 열어도 같고, 망가진 저장은 그 줄만 버린다', () => {
  const record = openHabits(null, T)
  submitted(record, 'day-work', reading(['cut-average']), 'wrong', T)
  submitted(record, 'day-work', reading([], ['heap']), 'pass', T)
  assert.deepEqual(openHabits(JSON.parse(JSON.stringify(record)), T), record)
  const good = record.notes[0]
  assert.deepEqual(openHabits({ notes: [null, 3, { ...good, label: 'toString' }, { ...good, at: 'x' }, { ...good, code: 'print(1)' }], styles: [null, ['없는 문제', []], ['day-work', ['heap', '<b>']]] }, T), record)
  for (const broken of [3, 'x', [], { notes: 1, styles: {} }]) assert.deepEqual(openHabits(broken, T), { notes: [], styles: [] })
})

test('고친 실수를 모아 보여 주고, 지우면 남지 않는다', () => {
  const record = openHabits(null, T)
  for (const [i, id] of ['day-work', 'room-heat', 'exit-guide'].entries()) {
    submitted(record, id, reading(i < 2 ? ['shared-rows'] : ['late-mark']), 'wrong', T)
    submitted(record, id, reading([], ['dict']), 'pass', T)
  }
  submitted(record, 'day-work', reading(['one-way']), 'wrong', T)
  assert.deepEqual(mended(record), [{ label: 'shared-rows', times: 2 }, { label: 'late-mark', times: 1 }])
  forgetHabits(record)
  assert.deepEqual(record, openHabits(null, T))
})

test('실력 기록을 지워도 푼 문제가 새 문제로 다시 재어지지 않는다', () => {
  const skill = {}
  openProblem(skill, 'day-work', T)
  judged(skill, 'day-work', true, T)
  assert.equal(samples(skill).length, 1)
  forgetSkill(skill)
  const again = openSkill(JSON.parse(JSON.stringify(skill)), null, T)
  openProblem(again, 'day-work', T)
  judged(again, 'day-work', false, T)
  assert.deepEqual([samples(again).length, again['day-work'].solved, again['day-work'].first], [0, T, null])
})

test('닮은 기록: 같은 실수, 같은 유형, 최근 차례로 3개까지. 닮은 것이 없으면 비운다', () => {
  const record = openHabits(null, T)
  const add = (source: string, label: Label, at: number) => submitted(record, source, reading([label]), 'wrong', at)
  add('exit-guide', 'late-mark', T - 9)
  add('day-work', 'late-mark', T - 8)
  add('meeting-spot', 'edge-missed', T - 7)
  add('contact-chain', 'one-way', T - 6)
  add('bundle-price', 'shared-rows', T - 1)
  add('slope-walk', 'late-mark', T)
  const found = (source: string, ...label: Label[]) => similar(record, source, label).map((each) => each.source)
  assert.deepEqual(found('slope-walk', 'late-mark'), ['exit-guide', 'day-work', 'contact-chain'])
  assert.deepEqual(found('slope-walk'), ['contact-chain', 'meeting-spot', 'exit-guide'])
  assert.deepEqual(found('coupon-use', 'cut-average'), [])
  assert.deepEqual(found('mix', 'shared-rows'), ['bundle-price'])
  submitted(record, 'slope-walk', reading([]), 'pass', T + 1)
  assert.equal(found('slope-walk', 'late-mark')[0], 'slope-walk')
})

test('도감 글은 막힌 까닭에 맞는 것만, 지금 도감에 있는 것만 준다', () => {
  const pick = (id: string, label: Label | null, verdict: 'wrong' | 'slow' | 'error', used: Habit[] = [], hidden = '') => articles(id, label, verdict, used, SHELF, (name) => name !== hidden)
  assert.deepEqual(pick('coupon-use', 'search-again', 'slow'), ['dict', 'set'])
  assert.deepEqual(pick('coupon-use', 'search-again', 'slow', [], 'dict'), ['set'])
  assert.deepEqual(pick('time-sheet', 'edge-missed', 'wrong'), [])
  // 실수를 모르면 아직 쓰지 않은 유형의 도구만
  assert.deepEqual(pick('slope-walk', null, 'wrong'), ['deque'])
  assert.deepEqual(pick('slope-walk', null, 'wrong', ['queue']), [])
  assert.deepEqual(pick('gift-wrap', null, 'wrong', ['sort']), [])
  assert.deepEqual(pick('slope-walk', null, 'error'), [])
  for (const id of ['time-sheet', 'ferry-wait', 'office-seats', 'wheat']) assert.deepEqual(pick(id, null, 'wrong'), [])
})

test('이름표마다 글이 있고, 적힌 도감 글이 정말 있고, 고치는 코드를 말하지 않는다', () => {
  assert.deepEqual(Object.keys(MISTAKES).sort(), [...LABELS].sort())
  assert.deepEqual(Object.keys(HABIT_NAMES).sort(), [...HABITS].sort())
  const names = new Set([...GUIDE, ...SYNTAX, ...TOWN_GUIDE, ...TOWN_SYNTAX].map((each) => each.name))
  for (const name of [...Object.values(SHELF.labels), ...Object.values(SHELF.kinds).map((tools) => tools.map((each) => each.name))].flat()) assert.ok(names.has(name), name)
  for (const { title, why } of Object.values(MISTAKES)) {
    assert.ok(title.length <= 20 && why.length <= 60, title)
    assert.equal(why.split('`').length % 2, 1)
    assert.doesNotMatch(why, /<=|>=|틀렸|잘못했|실패/)
  }
})

test('이름표를 붙이는 규칙이 아는 이름은 여기와 같다', () => {
  const rules = [...file('../engine/python/habits.py').matchAll(/^    \("([\w-]+)", /gm)].map((each) => each[1])
  assert.deepEqual([...new Set(rules)].sort(), [...LABELS.filter((each) => !COMPARED.includes(each)), ...HABITS].sort())
})
