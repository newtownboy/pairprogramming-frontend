import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Town, town as kind } from '../engine/town.ts'
import { open } from '../scripts/node-engine.ts'
import { hintSteps, PYTHON_WORDS, TOWN_FAILS, TOWN_FIRSTS, TOWN_GOAL_TEXTS, TOWN_GUIDE, TOWN_SITUATIONS, TOWN_SYNTAX } from '../src/content/index.ts'

const guides = [...TOWN_GUIDE, ...TOWN_SYNTAX]
const hints = Object.entries({ ...TOWN_GOAL_TEXTS, ...TOWN_SITUATIONS }).map(([id, { hint }]) => ({ id, hint }))

async function run(code: string, needs: string | null, all = false) {
  const island = new Town()
  while (all ? island.shop().length : needs && !island.owned.has(needs)) {
    island.coins = 1e6
    island.buy(island.shop().find((each) => all || (each.group !== 'dream' && each.group !== 'decor'))!.id)
  }
  const game = open(island)
  await game.apply(0, code)
  await game.advance(20000)
  return { ...game.runners[0], fails: Object.keys(island.counts).filter((name) => name.startsWith('fail-')) }
}

test('갈림길 섬의 도감과 문법 예시는 부두에서 바로 돌고, 헛일을 하지 않는다', async () => {
  assert.equal(new Set(guides.map((each) => each.name)).size, guides.length)
  for (const { name, text, more, when, example, needs } of guides) {
    assert.ok(text.length <= 32 && more && when, name)
    const lines = example.split('\n')
    assert.ok(lines.length <= 6 && lines.every((line) => line.length <= 60), name)
    const { problem, working, output, fails } = await run(example, needs)
    assert.equal(problem, null, `${name}: ${problem?.message}`)
    assert.equal(working, 'done', name)
    if (example.includes('print(')) assert.ok(output.length, name)
    // give는 집이 아닌 곳에서 False가 나오는 것을 보여 준다.
    if (name !== 'give') assert.deepEqual(fails, [], name)
  }
})

test('heapq 예시는 가장 비싼 소포를 꺼내고, 자동완성에도 나온다', async () => {
  const { example, needs } = TOWN_SYNTAX.find((each) => each.name === 'heapq')!
  const most = Math.max(...new Town().board().map((each) => each.price))
  assert.equal(needs, null)
  assert.ok((await run(example, needs)).output[0].endsWith(` ${most}`))
  for (const word of ['heapq', 'heappush', 'heappop']) assert.ok(PYTHON_WORDS[word], word)
})

test('힌트는 질문, 방향, 작은 예시이고 완성된 코드가 아니다', async () => {
  for (const { id, hint } of hints) {
    assert.ok(hintSteps(hint).length === 1 || hint.way, id)
    if (!hint.example) continue
    assert.ok(hint.example.split('\n').length <= 4, id)
    // 소포를 건네거나 지도에서 길을 찾아 주는 예시는 그대로 답이 된다.
    assert.doesNotMatch(hint.example, /give\(|while line|drift\(/, id)
    const { problem } = await run(hint.example, null, true)
    assert.equal(problem, null, `${id}: ${problem?.message}`)
  }
})

test('갈림길 섬의 글은 짧고, 코드 글자의 백틱이 짝이 맞고, 숫자가 규칙과 같다', () => {
  const texts: [string, string][] = []
  const walk = (value: unknown, path: string) => {
    if (typeof value === 'string') texts.push([path, value])
    else if (value) for (const [key, each] of Object.entries(value)) walk(each, `${path}.${key}`)
  }
  walk({ TOWN_GUIDE, TOWN_SYNTAX, TOWN_GOAL_TEXTS, TOWN_SITUATIONS, TOWN_FAILS, TOWN_FIRSTS }, '')
  for (const [path, text] of texts.filter(([path]) => !path.endsWith('.example'))) {
    assert.equal(text.split('`').length % 2, 1, path)
    assert.ok(text.length <= 150, `${path}: ${text.length}자`)
    assert.doesNotMatch(text, /틀렸|잘못했|실패|로봇|도토리|수신기|배달부|harvest|wait\(|goto/, path)
  }
  for (const id of ['town2', 'map', 'belltower']) assert.match(TOWN_GOAL_TEXTS[id].text, new RegExp(`${kind.upgrades.find((each) => each.id === id)!.cost.toLocaleString('ko-KR')}조개`))
  const town = new Town()
  const need = (id: string) => kind.goals.find((each) => each.id === id)!.count!(town)[1]
  assert.match(TOWN_GOAL_TEXTS.choose.title, new RegExp(`${need('choose')} `))
  for (const [id, word] of [['again', '여섯'], ['three', '세'], ['memo', '세'], ['short', '열'], ['ebb', '다섯'], ['split', '열'], ['drift', '세']]) {
    assert.equal(need(id), { 세: 3, 다섯: 5, 여섯: 6, 열: 10 }[word], id)
    assert.match(TOWN_GOAL_TEXTS[id].title, new RegExp(`${word} `), id)
  }
})
