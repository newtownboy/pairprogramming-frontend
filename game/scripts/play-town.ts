// 갈림길 섬의 수입을 잰다. 플레이어가 짤 만한 코드를 토리 혼자 돌린다. 사람의 재미는 재지 못한다.
// node scripts/play-town.ts [마을 크기 0~2] [분] [지도 수] [이름의 첫 글자들]
import { Town } from '../engine/town.ts'
import { BAG } from '../engine/town-numbers.ts'
import { SEED } from '../engine/numbers.ts'
import { open } from './node-engine.ts'

/** 첫 마을에서 화면을 보고 적는 코드 */
const once = `for id, home, price, weight in orders():
    if home == "A":
        pick(id)
        break
step(1, 0)
step(2, 0)
step(3, 0)
step(4, 0)
give()
step(3, 0)
step(2, 0)
step(1, 0)
step(0, 0)`
const indent = (code: string) => code.replace(/^/gm, '    ')
const loops = (homes: string) => `while True:
    for id, home, price, weight in orders():
        if home == "A":
            pick(id)
            for x in range(1, 5):
                step(x, 0)
            give()
            for x in range(3, -1, -1):
                step(x, 0)
${homes.includes('B') ? `        if home == "B":
            pick(id)
            for y in range(1, 5):
                step(0, y)
            give()
            for y in range(3, -1, -1):
                step(0, y)
` : ''}${homes.includes('C') ? `        if home == "C":
            pick(id)
            for y in range(1, 5):
                step(0, y)
            for x in range(1, 5):
                step(x, 4)
            give()
            for x in range(3, -1, -1):
                step(x, 4)
            for y in range(3, -1, -1):
                step(0, y)
` : ''}`
const SEARCH = `def search(home):
    seen = {(0, 0)}
    trail = [(0, 0)]
    while sign() != home:
        ways = [spot for spot in paths() if spot not in seen]
        if ways:
            seen.add(ways[0])
            trail.append(ways[0])
        else:
            trail.pop()
        step(*trail[-1])
    return trail

def back(trail):
    for spot in trail[-2::-1]:
        step(*spot)
`
const BFS = `from collections import deque

def look():
    global rows, homes
    rows = town()
    homes = {}
    for y in range(len(rows)):
        for x in range(len(rows[y])):
            if rows[y][x] not in ".#~":
                homes[rows[y][x]] = (x, y)

def bfs(start):
    before = {start: None}
    queue = deque([start])
    while queue:
        x, y = queue.popleft()
        for nx, ny in ((x + 1, y), (x, y + 1), (x - 1, y), (x, y - 1)):
            if 0 <= ny < len(rows) and 0 <= nx < len(rows[0]) and rows[ny][nx] not in "#~" and (nx, ny) not in before:
                before[nx, ny] = (x, y)
                queue.append((nx, ny))
    return before

def route(before, goal):
    way = []
    while goal is not None:
        way.append(goal)
        goal = before[goal]
    return way[::-1]

def walk(way):
    for spot in way[1:]:
        step(*spot)
`
const ROUTES = `ways = {
    "A": [(1, 0), (2, 0), (3, 0), (4, 0)],
    "B": [(0, 1), (0, 2), (0, 3), (0, 4)],
    "C": [(0, 1), (0, 2), (0, 3), (0, 4), (1, 4), (2, 4), (3, 4), (4, 4)],
    "D": [(1, 0), (2, 0), (3, 0), (4, 0), (4, 1), (4, 2), (5, 2), (6, 2), (6, 3), (6, 4)],
}
while True:
    for id, home, price, weight in orders():
        if home in ways:
            pick(id)
            for x, y in ways[home]:
                step(x, y)
            give()
            for x, y in ways[home][-2::-1]:
                step(x, y)
            step(0, 0)`
export const BEGINNER = {
  'ㄱ A에 한 번(for 없이)': once,
  'ㄴ 그것을 while로': `while True:\n${indent(once)}`,
  'ㄷ A만, for로': loops('A'),
  'ㄹ A와 B': loops('AB'),
  'ㅁ A, B, C': loops('ABC'),
  'ㅅ 네 집 길을 딕셔너리에': ROUTES,
  'ㅂ 소포를 안 보고 A로만': `while True:\n    pick(orders()[0][0])\n${indent(once.split('\n').slice(4).join('\n'))}`
}
export const CODES = {
  '1 헤매며 찾기': `${SEARCH}
while True:
    id, home, price, weight = orders()[0]
    pick(id)
    trail = search(home)
    give()
    back(trail)`,
  '2 찾은 길을 적기': `${SEARCH}
known = {}
while True:
    id, home, price, weight = orders()[0]
    pick(id)
    if home in known:
        for spot in known[home][1:]:
            step(*spot)
    else:
        known[home] = search(home)
    give()
    back(known[home])`,
  '3 가장 짧은 길': `${BFS}
while True:
    look()
    id, home, price, weight = orders()[0]
    pick(id)
    way = route(bfs((0, 0)), homes[home])
    walk(way)
    give()
    walk(way[::-1])`,
  '4 이득이 큰 것부터': `${BFS}
while True:
    look()
    before = bfs((0, 0))
    ways = {home: route(before, homes[home]) for home in homes}
    id, home, price, weight = max(orders(), key=lambda order: order[2] / (len(ways[order[1]]) + 3))
    pick(id)
    walk(ways[home])
    give()
    walk(ways[home][::-1])`,
  '5 가방에 온 순서로': `${BFS}
while True:
    look()
    room, todo = ${BAG}, []
    for id, home, price, weight in orders():
        if weight <= room:
            pick(id)
            room -= weight
            todo.append(home)
    here = (0, 0)
    for home in todo:
        walk(route(bfs(here), homes[home]))
        here = homes[home]
        give()
    walk(route(bfs(here), (0, 0)))`,
  '6 골라 담고 가까운 집부터': `${BFS}
while True:
    look()
    start = bfs((0, 0))
    far = {home: len(route(start, homes[home])) for home in homes}
    room, todo = ${BAG}, set()
    for id, home, price, weight in sorted(orders(), key=lambda order: -order[2] / (order[3] * (far[order[1]] + 6))):
        if weight <= room:
            pick(id)
            room -= weight
            todo.add(home)
    here = (0, 0)
    while todo:
        before = bfs(here)
        home = min(todo, key=lambda each: len(route(before, homes[each])))
        walk(route(before, homes[home]))
        give()
        here = homes[home]
        todo.remove(home)
    walk(route(bfs(here), (0, 0)))`,
  '7 (4번에 가방만 더함)': `${BFS}
while True:
    look()
    start = bfs((0, 0))
    far = {home: len(route(start, homes[home])) for home in homes}
    room, todo = ${BAG}, []
    for id, home, price, weight in sorted(orders(), key=lambda order: -order[2] / (far[order[1]] + 3)):
        if weight <= room:
            pick(id)
            room -= weight
            todo.append(home)
    here = (0, 0)
    for home in todo:
        walk(route(bfs(here), homes[home]))
        here = homes[home]
        give()
    walk(route(bfs(here), (0, 0)))`
}

/** 해류만 되풀이해 타는 코드. 배달은 하지 않는다. */
export const RIDES = {
  'ㅊ 가만히 떠내려가기': `while True:
    drift(0)`,
  'ㅋ 왔다 갔다': `while True:
    drift(1)
    drift(-1)`,
  'ㅌ 바로 앞이 큰 쪽으로': `while True:
    y = 3
    sea = river()
    if not sea:
        step(0, 1)
        step(0, 0)
        continue
    for x in range(len(sea[0])):
        turn = max((0, -1, 1), key=lambda turn: sea[y + turn][x] if 0 <= y + turn < 7 else -1)
        y += turn
        drift(turn)`,
  'ㅍ 끝에서부터 적어 두기': `def plan(sea):
    high, wide = len(sea), len(sea[0])
    best = [[0] * (wide + 1) for y in range(high)]
    for x in range(wide - 1, -1, -1):
        for y in range(high):
            best[y][x] = max(sea[n][x] + best[n][x + 1] for n in (y - 1, y, y + 1) if 0 <= n < high)
    return best

while True:
    sea = river()
    if not sea:
        step(0, 1)
        step(0, 0)
        continue
    best = plan(sea)
    y = 3
    for x in range(len(sea[0])):
        ways = [n for n in (y, y - 1, y + 1) if 0 <= n < len(sea)]
        to = max(ways, key=lambda n: sea[n][x] + best[n][x + 1])
        drift(to - y)
        y = to`
}

/** 이 크기의 마을에서 돌려 분당 조개를 잰다. 가방은 5와 6에만 준다. */
export async function earn(name: string, code: string, size: number, minutes: number, seed = SEED) {
  const town = new Town(seed)
  town.coins = 1e9
  for (const id of ['town2', 'map', 'bag', 'town3', 'raft'].slice(0, [0, 3, 5][size])) town.buy(id)
  // 순서대로 사야 큰 마을이 열리니 산 뒤에 뺀다.
  if (!/^[567]/.test(name)) town.owned.delete('bag')
  if (size === 0) for (const id of ['map', 'bag']) if (id === 'map' || /^[567]/.test(name)) town.owned.add(id)
  const game = open(town)
  await game.apply(0, code)
  await game.advance(minutes * 60000)
  const { problem } = game.runners[0]
  if (problem) throw new Error(`${name}: ${problem.message} (${problem.line}번째 줄)`)
  return { rate: town.earned / minutes, counts: town.counts, town }
}

if (process.argv[1]?.endsWith('play-town.ts')) {
  const [size, minutes, maps] = [0, 30, 1].map((usual, i) => Number(process.argv[i + 2] ?? usual))
  const only = process.argv[5]
  for (const [name, code] of Object.entries({ ...BEGINNER, ...CODES, ...(size === 2 && RIDES) })) {
    if (only && !only.includes(name[0])) continue
    const rates: number[] = []
    let counts = {}
    for (let i = 0; i < maps; i++) {
      const got = await earn(name, code, size, minutes, SEED + i)
      rates.push(got.rate)
      if (!i) counts = got.counts
    }
    const mean = rates.reduce((sum, rate) => sum + rate, 0) / maps
    console.log(`마을 ${size + 1}  ${name}: 분당 ${mean.toFixed(0)} (${rates.map((rate) => rate.toFixed(0)).join(' ')})`, JSON.stringify(counts))
  }
}
