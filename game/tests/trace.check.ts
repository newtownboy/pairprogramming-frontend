import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { loadPyodide } from 'pyodide'

type Shape = { as: string; text?: string; rows?: string[][]; items?: unknown[]; size?: unknown }
type Step = { line: number; deep: number; kind?: string; gives?: string; full?: string; miss?: unknown; out?: string; outCut?: boolean; spots: unknown[][]; values: Record<string, Shape> }

const python = await loadPyodide({ jsglobals: Object.create(null) as object, env: { PYTHONHASHSEED: '0', HOME: '/home/pyodide' } })
python.FS.mkdirTree('/engine')
for (const [name, from] of [['tracer.py', '../engine/python/tracer.py'], ['explain.py', '../src/content/explain.py']]) python.FS.writeFile(`/engine/${name}`, readFileSync(new URL(from, import.meta.url), 'utf8'))
python.runPython('import sys; sys.path.insert(0, "/engine")')
const run = python.pyimport('tracer').trace

function trace(code: string, ...args: unknown[]) {
  const pool: Shape[] = [], steps: Step[] = []
  const end = JSON.parse(run(code, 'solution', JSON.stringify(args), (text: string) => {
    const { fresh, values, ...step } = JSON.parse(text)
    pool.push(...fresh)
    steps.push({ ...step, values: Object.fromEntries(values.map(([name, i]: [string, number]) => [name, pool[i]])) })
  }))
  return { steps, end, last: steps.at(-1)! }
}

test('값의 모양을 고르고 모르는 것은 글자로 둔다', () => {
  const { last, end } = trace(`from collections import deque, defaultdict
class Seat:
    def __repr__(self): raise ValueError
def solution(board, names):
    line = [1, 2]; queue = deque([(0, 1)]); seen = {3, 1}; table = defaultdict(int); table["a"] = 5
    seat = Seat()
    corner = board[0][1]
    return corner`, ['P.', '#E'], ['mina', 'joon'])
  assert.equal(end.gives, "'.'")
  const { board, names, line, queue, seen, table, seat } = last.values
  assert.deepEqual(board.rows, [['P', '.'], ['#', 'E']])
  // 두 번 이어 번호를 붙이지 않은 글자 목록은 지도로 그리지 않는다.
  assert.equal(names.as, 'row')
  assert.equal(line.as, 'row')
  assert.deepEqual(queue.items, ['(0, 1)'])
  assert.deepEqual(seen.items, ['1', '3'])
  assert.deepEqual(table.items, [["'a'", '5']])
  assert.deepEqual(seat, { as: 'text', text: '<Seat>' })
})

test('줄이 실제로 읽은 칸만 짚는다', () => {
  const { steps } = trace(`def solution(board):
    for y in (0, -1):
        if 0 <= y and board[y][1] == 2:
            board[y][0] = 9
    if y == 5 or board[-1][0]:
        return board`, [[1, 2], [3, 4]])
  assert.deepEqual(steps.filter(({ line }) => line === 3).map(({ spots }) => spots), [[['board', 0, 1]], []])
  const wrote = steps.find(({ line }) => line === 4)!
  assert.deepEqual(wrote.spots, [['board', 0, 0]])
  assert.equal(wrote.values.board.rows![0][0], '9')
  assert.deepEqual(steps.find(({ line }) => line === 5)!.spots, [['board', 1, 0]])
})

test('목록 밖을 찾으면 어디를 찾았는지 남긴다', () => {
  const miss = (body: string, ...args: unknown[]) => trace(`def solution(a, i):\n    ${body.replaceAll('\n', '\n    ')}`, ...args).steps.filter((step) => step.miss).map((step) => step.miss)
  assert.deepEqual(miss('return a[i]', [1, 2], 2), [{ name: 'a', path: [], at: 2, size: 2 }])
  assert.deepEqual(miss('a[i] = 1', [], -1), [{ name: 'a', path: [], at: -1, size: 0 }])
  assert.deepEqual(miss('return a[1][i + 1]', [[1], [2, 3]], 1), [{ name: 'a', path: [1], at: 2, size: 2 }])
  // 오른쪽을 먼저 읽는다.
  assert.deepEqual(miss('b = [0]\na[5] = b[i]', [1], 3), [{ name: 'b', path: [], at: 3, size: 1 }])
  // 잡은 오류도 그 줄에 남고, 다음 줄에는 남지 않는다.
  assert.deepEqual(miss('try:\n    a[i]\nexcept IndexError:\n    i = 0\nreturn a[i]', [1], 4), [{ name: 'a', path: [], at: 4, size: 1 }])
  // 번호와 상관없는 오류, 닿지 않은 자리, 안쪽 함수의 오류는 짚지 않는다.
  assert.deepEqual(miss('return [].pop() + a[i]', [1], 4), [])
  assert.deepEqual(miss('return i < 1 and a[i]', [1], 4), [])
  assert.deepEqual(miss('def f(): return ()[1]\nreturn f() + a[i]', [1], 4), [])
})

test('print로 쓴 것은 쓴 단계에 붙고, 길면 앞부분만 남는다', () => {
  const outs = (body: string) => trace(`def solution(n):\n    ${body.replaceAll('\n', '\n    ')}`, 3).steps.filter((step) => step.out).map(({ line, out, outCut }) => [line, out, outCut])
  assert.deepEqual(outs('print(n, "개", sep="")\nfor i in range(2): print(i, end=",")\nreturn n'), [[2, '3개\n', undefined], [3, '0,', undefined], [3, '1,', undefined]])
  assert.deepEqual(outs('print("줄\\n" * 9)\nreturn n')[0].slice(1), ['줄\n'.repeat(9) + '\n', undefined])
  const [[, lines, cut]] = outs('for i in [print(x) for x in range(50)]: pass\nreturn n')
  assert.deepEqual([(lines as string).split('\n').length <= 11, cut], [true, true])
  const [[, long, much]] = outs('print("가" * 10**6)\nprint("끝")\nreturn n')
  assert.deepEqual([(long as string).length, much], [400, true])
  assert.equal(trace('def solution(n):\n    print(1 / 0)', 1).end.end, 'error')
})

test('한 줄로 만드는 목록은 한 단계다', () => {
  const { steps } = trace('def solution(n):\n    made = [[x * y for x in range(n)] for y in range(n)]\n    x = 1\n    return x', 4)
  assert.deepEqual(steps.map(({ line }) => line), [1, 2, 3, 4])
})

test('재귀는 깊이와 돌려준 값을 남긴다', () => {
  const { steps, end } = trace('def solution(n):\n    if n < 2:\n        return n\n    return solution(n - 1) + solution(n - 2)', 4)
  assert.equal(end.value, 3)
  assert.equal(Math.max(...steps.map(({ deep }) => deep)), 3)
  assert.equal(steps.filter(({ kind }) => kind === 'call').length, steps.filter(({ kind }) => kind === 'return').length)
})

test('끝나지 않거나 오류가 나도 거기까지 남긴다', () => {
  const long = trace('def solution(n):\n    while True:\n        n += 1', 0)
  assert.deepEqual([long.end.end, long.steps.length, long.last.full], ['steps', 600, 'steps'])
  assert.equal(trace('def solution(n):\n    while True: pass', 0).end.end, 'time')
  const broken = trace('def solution(a):\n    b = 1\n    return a[b]', [1])
  assert.deepEqual([broken.end.end, broken.end.line, broken.steps.length], ['error', 3, 3])
  assert.match(broken.end.message, /번호/)
  assert.equal(trace('def solution(a)\n    return 1', 0).end.line, 1)
  assert.equal(trace('def other(a):\n    return 1', 0).end.end, 'error')
  // 앞의 답이 끝나지 않았어도 다음 답은 처음부터 돈다.
  assert.equal(trace('def solution(a):\n    return a', 7).end.value, 7)
})

test('큰 값은 앞부분만 보내고 진짜 크기를 알린다', () => {
  const { last } = trace('def solution(n):\n    big = [[0] * n for _ in range(n)]\n    row = list(range(n))\n    return 0', 300)
  assert.deepEqual([last.values.big.rows!.length, last.values.big.rows![0].length, last.values.big.size], [24, 24, [300, 300]])
  assert.deepEqual([last.values.row.items!.length, last.values.row.size], [48, 300])
})
