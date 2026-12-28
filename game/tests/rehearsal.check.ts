import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { loadPyodide } from 'pyodide'
import { Rehearsal, type Did, type Scene } from '../engine/rehearsal.ts'
import { Town } from '../engine/town.ts'
import { World } from '../engine/world.ts'

type Step = { line: number; in: string; kind?: string; did?: Did[]; scene?: Scene; out?: string; values: [string, number][] }

const python = await loadPyodide({ jsglobals: Object.create(null) as object, env: { PYTHONHASHSEED: '0', HOME: '/home/pyodide' } })
python.FS.mkdirTree('/engine')
for (const [name, from] of [['tracer.py', '../engine/python/tracer.py'], ['player.py', '../engine/python/player.py'], ['rehearse.py', '../engine/python/rehearse.py'], ['explain.py', '../src/content/explain.py']]) python.FS.writeFile(`/engine/${name}`, readFileSync(new URL(from, import.meta.url), 'utf8'))
python.runPython('import sys; sys.path.insert(0, "/engine")')
const run = python.pyimport('rehearse').rehearse

function rehearse(code: string, world: World | Town = new World()) {
  const steps: Step[] = [], saved = world.save(), before = JSON.stringify(saved)
  const end = JSON.parse(run(code, new Rehearsal(saved, 0), (text: string) => steps.push(JSON.parse(text))))
  assert.equal(JSON.stringify(world.save()), before)
  assert.equal(JSON.stringify(saved), before)
  return { steps, end, did: steps.flatMap((each) => each.did ?? []) }
}

test('함수 밖의 줄을 따라가며 명령으로 일어난 일을 남기고, 섬은 그대로 둔다', () => {
  const { steps, end, did } = rehearse('count = 0\nwhile True:\n    if harvest():\n        count += 1\n    wait(1)\n')
  assert.equal(end.end, 'steps')
  assert.equal(steps.length, 200)
  assert.deepEqual(steps.slice(0, 5).map(({ line }) => line), [1, 2, 3, 4, 5])
  assert.deepEqual([did[0].name, did[0].gives], ['harvest', 'True'])
  assert.ok(did[0].earned >= 10)
  assert.ok(did.some(({ fail }) => fail === 'unripe'))
  assert.ok(steps.every(({ values }) => values.every(([name]) => name === 'count')))
})

test('명령만 되풀이하는 한 줄과, 멈춤을 삼키는 코드도 끝난다', () => {
  assert.equal(rehearse('while True: harvest()').end.end, 'steps')
  assert.equal(rehearse('while True:\n    try:\n        harvest()\n    except:\n        pass\n').end.end, 'steps')
  assert.equal(rehearse('n = 0\nwhile True:\n    n = 1 - n\n').end.end, 'steps')
})

test('끝까지 한 코드, 함수, print, 오류를 섬과 같은 말로 알린다', () => {
  const made = rehearse('def work(n):\n    for i in range(n):\n        harvest()\n    return n\nprint(work(2))\n')
  assert.equal(made.end.end, 'done')
  assert.ok(made.steps.some((each) => each.kind === 'call' && each.in === 'work'))
  assert.equal(made.steps.at(-1)!.out, '2\n')
  for (const [code, line, word] of [['harvest()\ngoto(1, 0)', 2, '배우지 않았어요'], ['a = [1]\na[3]', 2, ''], ['while True\n', 1, ''], ['harvest', 1, '괄호'], ['import os', 1, '']] as const) {
    const { end } = rehearse(code)
    assert.deepEqual([end.end, end.line], ['error', line], code)
    assert.ok(end.message.includes(word), end.message)
  }
})

test('갈림길 섬도 같은 길로 돈다', () => {
  const { did, steps, end } = rehearse('for number, home, price, weight in orders():\n    pick(number)\n    for spot in paths():\n        step(*spot)\n        sign()\n    break\n', new Town())
  assert.equal(end.end, 'done', JSON.stringify(end))
  assert.deepEqual(did.slice(0, 2).map(({ name }) => name), ['orders', 'pick'])
  assert.ok((steps.find(({ scene }) => scene && 'held' in scene && scene.held.length)))
})
