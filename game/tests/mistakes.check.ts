import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { loadPyodide } from 'pyodide'
import type { Reading } from '../engine/habits.ts'
import { PROBLEMS } from '../engine/skill.ts'
import { backText, helpSteps, MISTAKES } from '../src/content/index.ts'
import { KNOWN, MEASURED } from '../src/content/mistakes.ts'

const ALL = { ...KNOWN, ...MEASURED }
const file = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const python = await loadPyodide({ jsglobals: Object.create(null) as object })
python.FS.writeFile('explain.py', file('../src/content/explain.py'))
for (const name of ['habits.py', 'judge.py', 'mistakes.py']) python.FS.writeFile(name, file(`../engine/python/${name}`))
python.runPython('import sys; sys.path.insert(0, ".")')
const compare = python.pyimport('mistakes').read, run = python.pyimport('judge').judge

const code = (id: string, name: string) => file(`../problems/${id}/${name}`)
const problemOf = (id: string) => JSON.parse(code(id, 'problem.json'))
const filesOf = (id: string) => JSON.stringify({ 'cases.py': file('../problems/cases.py'), ...Object.fromEntries(['generate.py', 'solution.py', 'wrong_1.py', 'wrong_2.py'].map((name) => [name, code(id, name)])) })
const labels = (id: string, source: string, verdict = 'wrong') =>
  (JSON.parse(compare(source, verdict, code(id, 'statement.md'), 'solution', JSON.stringify(problemOf(id).examples), filesOf(id), JSON.stringify(ALL[id].map((each) => each.label)))) as Reading).labels
const judged = (id: string, source: string) => JSON.parse(run(source, 'solution', JSON.stringify(problemOf(id).examples), filesOf(id), () => {}))

const SHEET = (compared: string, rest = 'worked // 240 * 30') => `def solution(records):
    total = 0
    for record in records:
        a, b = [int(t[:2]) * 60 + int(t[3:]) for t in record.split("-")]
        if ${compared}:
            b += 1440
        worked = b - a
        total += worked - ${rest}
    return f"{total // 60}:{total % 60:02d}"
`

test('연습 문제마다 흔한 실수 둘의 글이 있고, 묻는 말로 시작하고, 고치는 코드를 말하지 않는다', () => {
  assert.deepEqual(Object.keys(KNOWN).sort(), Object.keys(PROBLEMS).filter((id) => PROBLEMS[id][1] === 'practice').sort())
  for (const [id, both] of Object.entries(KNOWN)) for (const [i, { label, look, why }] of both.entries()) {
    assert.ok(MISTAKES[label], id)
    assert.match(look, /\?/)
    assert.ok(look.length <= 90 && why.length <= 60, `${id} ${look} ${why}`)
    assert.doesNotMatch(look + why, /<=|>=|abs\(|return |틀렸|잘못했|실패/)
    const steps = helpSteps(id, { verdict: 'wrong', hidden: true, label, line: null, wrong: i + 1 as 1 | 2, past: null, start: 1 }, () => null, [])
    assert.deepEqual(steps, [look, why])
  }
})

test('재는 문제마다 돌아볼 실수 둘의 글이 있고, 고치는 코드를 말하지 않는다', () => {
  assert.deepEqual(Object.keys(MEASURED).sort(), Object.keys(PROBLEMS).filter((id) => ['day0', 'day7'].includes(PROBLEMS[id][1])).sort())
  for (const [id, both] of Object.entries(MEASURED)) for (const [i, { label, why }] of both.entries()) {
    assert.ok(why.length <= 60, `${id} ${why}`)
    assert.doesNotMatch(why, /<=|>=|abs\(|return |틀렸|잘못했|실패/)
    assert.deepEqual(backText(id, { label, line: 3, wrong: i + 1 as 1 | 2 }), { title: MISTAKES[label].title, why })
  }
  assert.equal(backText('exit-guide', { label: 'edge-missed', line: 3 }).why, MISTAKES['edge-missed'].why)
})

test('흔한 오답은 저마다 자기 이름표로 알아보고, 맞는 풀이에는 아무것도 붙이지 않는다', () => {
  for (const [id, both] of Object.entries(ALL)) {
    both.forEach(({ label }, i) => assert.deepEqual(labels(id, code(id, `wrong_${i + 1}.py`)).map((each) => [each.label, each.wrong]), [[label, i + 1]], id))
    for (const name of ['solution.py', 'slow.py']) assert.deepEqual(labels(id, code(id, name)), [], `${id} ${name}`)
  }
})

test('같거나 이른 것을 이른 것으로만 견주면 그 줄을 알려 준다', () => {
  assert.deepEqual(labels('time-sheet', SHEET('b < a')), [{ label: 'edge-missed', line: 5, wrong: 1 }])
  assert.deepEqual(labels('time-sheet', SHEET('b <= a')), [])
})

test('실수가 섞였거나 처음 보는 실수면 모른다고 한다', () => {
  assert.deepEqual(labels('time-sheet', SHEET('b < a', '(30 if worked >= 240 else 0)')), [])
  assert.deepEqual(labels('time-sheet', SHEET('b <= a', '0')), [])
  // "서로 다른"은 서로 이어졌다는 말이 아니다.
  assert.deepEqual(labels('stamp-rally', 'def solution(visits, k):\n    seen = {}\n    for who, where in visits:\n        if who not in seen:\n            seen[who] = []\n        seen[who].append(where)\n    return []\n'), [])
})

test('바꾸면 끝나지 않는 코드와 읽지 못하는 코드에서도 멈추지 않는다', () => {
  const began = Date.now()
  assert.deepEqual(labels('time-sheet', 'def solution(records):\n    i = 0\n    while i < 0:\n        i += 0\n    return ""\n'), [])
  assert.deepEqual(labels('time-sheet', 'def solution(records):\n    while True:\n        pass\n'), [])
  assert.deepEqual(labels('time-sheet', 'def solution(records:', 'error'), [])
  assert.ok(Date.now() - began < 15000)
})

test('예시는 모두 맞고 다른 입력에서 막힌 것을 가려낸다', () => {
  assert.deepEqual([judged('time-sheet', SHEET('b < a')).verdict, judged('time-sheet', SHEET('b < a')).hidden], ['wrong', true])
  assert.deepEqual([judged('time-sheet', SHEET('b <= a', '0')).verdict, judged('time-sheet', SHEET('b <= a', '0')).hidden], ['wrong', false])
  assert.equal(judged('time-sheet', SHEET('b <= a').replace('worked = b - a', 'worked = b - a if b - a < 1440 else 1 // 0')).hidden, true)
})
