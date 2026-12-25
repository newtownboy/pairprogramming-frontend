// 도움말 검사. 실행: node --test --test-force-exit src/content/content.check.mjs
// 섬 규칙(engine/session.ts)이 있으면 예시를 섬에서도 돌린다. 다른 폴더의 규칙으로 보려면 ISLAND_GAME에 그 game 폴더를 넣는다.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { loadPyodide } from 'pyodide'
import { GOAL_TEXTS, GUIDE, hintSteps, PYTHON_WORDS, SITUATIONS, SYNTAX, TORI, toriSays } from './index.ts'

const here = fileURLToPath(new URL('.', import.meta.url))
const game = process.env.ISLAND_GAME ?? join(here, '../..')
const explain = readFileSync(join(here, 'explain.py'), 'utf8')
const python = await loadPyodide({ jsglobals: Object.create(null), env: { PYTHONHASHSEED: '0', HOME: '/home/pyodide' } })

const guides = [...GUIDE, ...SYNTAX]
const hints = Object.entries({ ...GOAL_TEXTS, ...SITUATIONS }).map(([id, { hint }]) => [id, hint])

// --- 글 ---------------------------------------------------------------------

test('도감의 칸은 모두 채워져 있고 예시는 3~6줄이다', () => {
  assert.equal(new Set(guides.map((each) => each.name)).size, guides.length)
  for (const each of guides) {
    for (const key of ['name', 'call', 'text', 'when', 'more', 'example']) assert.ok(each[key], `${each.name}: ${key}`)
    const lines = each.example.split('\n').length
    assert.ok(lines >= 3 && lines <= 6, `${each.name}: ${lines}줄`)
    assert.ok(each.text.length <= 32, `${each.name}: 한 줄 설명이 길다`)
    assert.ok(each.example.split('\n').every((line) => line.length <= 48), `${each.name}: 예시 줄이 길다`)
  }
})

test('힌트는 짧은 예시까지만 준다', () => {
  for (const [id, hint] of hints) {
    assert.ok(hintSteps(hint).length === 1 || hintSteps(hint).length === 3, id)
    assert.ok((hint.example ?? '').split('\n').length <= 4, id)
    // while True 안에서 거두면 그대로 답이 된다.
    assert.doesNotMatch(hint.example ?? '', /while True:[\s\S]*harvest/, id)
  }
})

test('코드 글자를 여닫는 백틱이 짝이 맞고, 글이 길거나 재촉하지 않는다', () => {
  const texts = []
  const walk = (value, path) => {
    if (typeof value === 'string') texts.push([path, value])
    else if (value) for (const [key, each] of Object.entries(value)) walk(each, `${path}.${key}`)
  }
  walk({ GUIDE, SYNTAX, GOAL_TEXTS, SITUATIONS, TORI, PYTHON_WORDS }, '')
  for (const [path, text] of texts.filter(([path]) => !path.endsWith('.example'))) {
    assert.equal(text.split('`').length % 2, 1, path)
    assert.ok(text.length <= 150, `${path}: ${text.length}자`)
    assert.doesNotMatch(text, /틀렸|잘못했|실패/, path)
    // 토리는 해달이고 보리와 나리도 로봇이 아니다.
    assert.doesNotMatch(text, /로봇|도토리|다람쥐|활공|수신기|배달부/, path)
  }
  for (const lines of Object.values(TORI)) for (const line of lines) assert.ok(line.length <= 40, line)
})

test('토리의 말은 차례로 돌고 빈자리를 채운다', () => {
  assert.notEqual(toriSays('applied', 0), toriSays('applied', 1))
  assert.equal(toriSays('applied', TORI.applied.length), toriSays('applied', 0))
  assert.match(toriSays('error', 0, { line: 3 }), /^3째 줄/)
})

// --- 문법과 오류 설명 -----------------------------------------------------------

python.FS.mkdirTree('/content')
python.FS.writeFile('/content/explain.py', explain)
python.runPython(`
import sys, builtins
sys.path.insert(0, "/content")
import explain

def _no_input(*_):
    raise explain.NoInput()

def look(code):
    """[줄, 설명]. 문제가 없으면 None. 명령은 흉내만 낸다."""
    try:
        ready = compile(code, "<my code>", "exec")
    except SyntaxError as error:
        return [error.lineno, explain.syntax(error), error.msg]
    space = {
        "harvest": lambda: True, "wait": lambda s=1: None, "goto": lambda x, y=0: True, "plant": lambda kind: True,
        "ripe": lambda: True, "ripe_list": lambda: [(0, 0), (2, 1)], "prices": lambda: {"berry": 10, "wheat": 30},
        "width": 3, "height": 3, "seeds": ["berry", "wheat"], "input": _no_input, "print": lambda *a: None,
    }
    names = [*space, *vars(builtins)]
    try:
        exec(ready, space)
    except BaseException as error:
        line, trace = None, error.__traceback__
        while trace:
            if trace.tb_frame.f_code.co_filename == "<my code>":
                line = trace.tb_lineno
            trace = trace.tb_next
        return [line, explain.runtime(error, [*names, *space]), f"{type(error).__name__}: {error}"]
`)
const look = (code) => {
  const run = python.globals.get('look')
  return run(code)?.toJs() ?? null
}

test('모든 예시가 파이썬 문법에 맞는다', () => {
  const compile = python.runPython('lambda code: compile(code, "<example>", "exec") and None')
  for (const { name, example } of guides) assert.doesNotThrow(() => compile(example), name)
  for (const [id, { example }] of hints) if (example) assert.doesNotThrow(() => compile(example), id)
})

/** [자주 하는 실수, 오류가 난 줄, 설명에 꼭 있어야 할 말, 설명대로 고친 코드] */
const MISTAKES = {
  '콜론 빠짐': ['for x in range(3)\n    goto(x, 0)', 1, '콜론이 빠졌어요', 'for x in range(3):\n    goto(x, 0)'],
  '들여쓰기 안 함': ['x = 0\nif x == 0:\nharvest()', 3, '2째 줄이 `:`로 끝나서', 'x = 0\nif x == 0:\n    harvest()'],
  '들여쓰기가 남음': ['harvest()\n    wait(1)', 2, '윗줄보다 안쪽', 'harvest()\nwait(1)'],
  '들여쓰기 수가 다름': ['if True:\n    harvest()\n  wait(1)', 3, '어느 줄과도 안 맞아요', 'if True:\n    harvest()\n    wait(1)'],
  '탭과 띄어쓰기': ['if True:\n        harvest()\n\twait(1)', 3, '탭과 띄어쓰기', 'if True:\n    harvest()\n    wait(1)'],
  '괄호 안 닫음': ['goto(1, 0\nharvest()', 1, '`)`를 넣어', 'goto(1, 0)\nharvest()'],
  '대괄호 안 닫음': ['stops = [0, 1\nprint(stops)', 1, '`]`를 넣어', 'stops = [0, 1]\nprint(stops)'],
  '괄호가 남음': ['goto(1, 0))', 1, '하나 더 많아요', 'goto(1, 0)'],
  '괄호 모양이 다름': ['stops = [0, 1)', 1, '모양이 달라요', 'stops = [0, 1]'],
  '따옴표 안 닫음': ['plant("wheat)', 1, '따옴표가 안 닫혔어요', 'plant("wheat")'],
  '= 와 ==': ['x = 1\nif x = 1:\n    harvest()', 2, '`==`로', 'x = 1\nif x == 1:\n    harvest()'],
  '쉼표 빠짐': ['goto(1 0)', 1, '쉼표', 'goto(1, 0)'],
  '한글 자판의 기호': ['goto(1，0)', 1, '영어 자판', 'goto(1,0)'],
  'while 오타': ['whlie True:\n    harvest()\n    break', 1, '`while`', 'while True:\n    harvest()\n    break'],
  'for 오타': ['fro x in range(3):\n    goto(x)', 1, '`for`', 'for x in range(3):\n    goto(x)'],
  'else if': ['x = 1\nif x == 1:\n    harvest()\nelse if x == 2:\n    wait(1)', 4, '`elif`', 'x = 1\nif x == 1:\n    harvest()\nelif x == 2:\n    wait(1)'],
  '++': ['x = 0\nx++', 2, '`x += 1`', 'x = 0\nx += 1'],
  'def 괄호 빠짐': ['def work:\n    harvest()', 1, '함수 이름 뒤에', 'def work():\n    harvest()'],
  'print 괄호 빠짐': ['print width', 1, '`print(값)`', 'print(width)'],
  '숫자로 시작하는 이름': ['2nd = 3', 1, '글자로 시작', 'nd = 3'],
  '함수 밖 return': ['return 3', 1, '함수 밖', 'def three():\n    return 3'],
  '반복 밖 break': ['break', 1, '반복 밖', 'while True:\n    break'],
  '이름 오타': ['harvset()', 1, '`harvest`로', 'harvest()'],
  '모르는 이름': ['total += 1', 1, '값을 먼저', 'total = 0\ntotal += 1'],
  '세는 변수에 처음 값이 없음': ['for x in range(3):\n    i += 1', 2, '위에 `i = 0`처럼', 'i = 0\nfor x in range(3):\n    i += 1'],
  '내장 이름과 조금 닮은 이름': ['cnt += 1', 1, '값을 먼저', 'cnt = 0\ncnt += 1'],
  '내장 이름 오타': ['pritn(3)', 1, '`print`로', 'print(3)'],
  '소문자 true': ['while true:\n    harvest()', 1, '`True`로', 'while True:\n    harvest()\n    break'],
  '씨앗 이름에 따옴표 없음': ['plant(wheat)', 1, '따옴표가 필요', 'plant("wheat")'],
  '새 씨앗에 따옴표 없음': ['plant(sunflower)', 1, '따옴표가 필요', 'plant("sunflower")'],
  '함수 안에서 바깥 변수': ['turn = 0\ndef work():\n    turn += 1\nwork()', 3, '`global turn`', 'turn = 0\ndef work():\n    global turn\n    turn += 1\nwork()'],
  '목록 번호 넘침': ['print(seeds[2])', 1, '0부터', 'print(seeds[len(seeds) - 1])'],
  '없는 키': ['print(prices()["weat"])', 1, '철자', 'print(prices()["wheat"])'],
  '숫자를 되풀이': ['for x in width:\n    goto(x)', 1, '`range(숫자)`', 'for x in range(width):\n    goto(x)'],
  '명령을 부르지 않음': ['for x, y in ripe_list:\n    goto(x, y)', 1, '`()`를 붙여', 'for x, y in ripe_list():\n    goto(x, y)'],
  '값에 괄호': ['print(width())', 1, '괄호를 떼고', 'print(width)'],
  '글자와 숫자 더하기': ['print("칸 " + 3)', 1, '쉼표로 나눠', 'print("칸", 3)'],
  '나눗셈으로 만든 번호': ['for x in range(width / 2):\n    goto(x)', 1, '`//`', 'for x in range(width // 2):\n    goto(x)'],
  '값의 개수': ['goto()', 1, '개수가 안 맞아요', 'goto(0)'],
  '이름 하나 더': ['for x, y, z in ripe_list():\n    goto(x, y)', 1, '이름 두 개', 'for x, y in ripe_list():\n    goto(x, y)'],
  '목록에 add': ['seeds.add("grape")', 1, '`.append()`', 'seeds.append("grape")'],
  '빈 목록의 최댓값': ['print(max([]))', 1, '빈 목록', 'print(max([1]))'],
  '0으로 나눔': ['print(1 / 0)', 1, '0으로', 'print(1 / 1)'],
  '끝없이 자기를 부름': ['def work():\n    work()\nwork()', 2, '`while`', 'def work():\n    harvest()\nwork()'],
  'input 쓰기': ['x = input()', 1, '값을 바로', 'x = 1'],
  '값을 안 돌려준 함수': ['def best():\n    "wheat"\nprint(best()[0])', 3, '`return`', 'def best():\n    return "wheat"\nprint(best()[0])']
}

test('자주 하는 실수마다 줄 번호와 고치는 법이 맞고, 그대로 고치면 돈다', () => {
  const wrong = []
  for (const [name, [code, line, says, fixed]] of Object.entries(MISTAKES)) {
    const found = look(code)
    if (!found) { wrong.push(`${name}: 오류가 안 남`); continue }
    if (found[0] !== line || !found[1].includes(says)) wrong.push(`${name}: ${JSON.stringify(found)}`)
    if (found[1].split('`').length % 2 !== 1) wrong.push(`${name}: 백틱 짝`)
    const again = look(fixed)
    if (again) wrong.push(`${name}: 고친 뒤 ${JSON.stringify(again)}`)
  }
  assert.deepEqual(wrong, [])
})

// --- 섬에서 -------------------------------------------------------------------

const island = existsSync(join(game, 'engine/session.ts'))
const load = (path) => import(pathToFileURL(join(game, path)).href)

test('섬의 명령, 업그레이드, 목표와 id가 같고 예시가 섬에서 돈다', { skip: !island && '섬 규칙이 아직 없음' }, async () => {
  const { pythonPlayer } = await load('engine/python-player.ts')
  const { COMMANDS, Session } = await load('engine/session.ts')
  const { UPGRADES } = await load('engine/numbers.ts')
  const { World } = await load('engine/world.ts')
  const { GOALS } = await load('engine/goals.ts')
  assert.deepEqual(GUIDE.filter((each) => each.kind === 'function').map((each) => each.name).sort(), [...COMMANDS].sort())
  assert.deepEqual(Object.keys(GOAL_TEXTS), GOALS.map((each) => each.id))
  for (const { name, needs } of guides) {
    const opens = UPGRADES.find((each) => each.commands?.includes(name))
    if (opens) assert.equal(needs, opens.id, name)
    if (needs) assert.ok(UPGRADES.some((each) => each.id === needs), name)
  }

  const folder = join(game, 'engine/python')
  const files = Object.fromEntries(readdirSync(folder).filter((name) => name.endsWith('.py')).map((name) => [name, readFileSync(join(folder, name), 'utf8')]))
  python.runPython('sys.modules.pop("explain")')
  const player = pythonPlayer(python, { ...files, 'explain.py': explain })
  /** 그 업그레이드와 먼저 사야 할 것만 산 섬 */
  const run = async (code, wants) => {
    const world = new World()
    world.coins = 1e6
    const session = new Session(world, player)
    const buy = async (id) => {
      if (world.owned.has(id)) return
      for (const before of UPGRADES.find((each) => each.id === id).needs ?? []) await buy(before)
      assert.ok(await session.buy(id), id)
    }
    for (const id of wants) await buy(id)
    await session.apply(0, code)
    await session.advance(60000)
    const { problem, working, output } = session.runners[0]
    await session.stop(0)
    return { problem, working, output, counts: world.counts }
  }
  for (const { name, needs, example } of guides) {
    const { problem, working, output, counts } = await run(example, needs ? [needs] : [])
    assert.equal(problem, null, `${name}: ${problem?.message}`)
    assert.equal(working, example.includes('while True') ? 'running' : 'done', name)
    if (example.includes('harvest()')) assert.ok(counts.harvests > 0, `${name}: 거둔 것이 없음`)
    if (example.includes('plant(')) assert.ok(counts.plants > 0, `${name}: 심은 것이 없음`)
    if (example.includes('print(')) assert.ok(output.length, `${name}: 적은 것이 없음`)
    assert.ok(!counts.bumps && !counts.blocked, `${name}: 갈 수 없거나 심을 수 없는 칸`)
  }
  const all = UPGRADES.map((each) => each.id)
  for (const [id, { example }] of hints) if (example) assert.equal((await run(example, all)).problem, null, id)
  // 오류 설명이 섬에서도 같은 줄로 나온다.
  const { problem } = await run('harvest()\nharvset()', [])
  assert.equal(problem.line, 2)
  assert.match(problem.message, /`harvest`로/)
})
