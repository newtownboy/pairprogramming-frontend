// 정해 둔 풀이를 사람이 할 만한 간격으로 넣어 20분 놀이의 시간표를 잰다. 사람의 재미는 재지 못한다.
// node scripts/play.ts        좋은 풀이로 계속 고치는 사람
// node scripts/play.ts stay   밀까지 배운 뒤 코드를 고치지 않는 사람
import { GOALS } from '../engine/goals.ts'
import { passGoals } from '../engine/island.ts'
import { open } from './node-engine.ts'

const FIRST = 'harvest()'
const LOOP = 'while True:\n    harvest()'
const ROW = 'while True:\n    for x in range(3):\n        goto(x, 0)\n        harvest()'
const GRID = 'while True:\n    for y in range(3):\n        for x in range(3):\n            goto(x, y)\n            harvest()'
const WHEAT = 'while True:\n    for y in range(height):\n        for x in range(width):\n            goto(x, y)\n            harvest()\n            plant("wheat")'
const RIPE = 'while True:\n    for y in range(height):\n        for x in range(width):\n            goto(x, y)\n            if ripe():\n                harvest()\n                plant("wheat")'
const TURNS = `kinds = ["wheat", "carrot", "pumpkin"]
turn = 0
while True:
    for y in range(height):
        for x in range(width):
            goto(x, y)
            if ripe():
                harvest()
                plant(kinds[turn % len(kinds)])
                turn += 1`
const LIST = TURNS.replace(/while True:[\s\S]*/, `def work():
    global turn
    for x, y in ripe_list():
        goto(x, y)
        if ripe():
            harvest()
            plant(kinds[turn % len(kinds)])
            turn += 1

while True:
    work()
    wait(0.5)`)
const PRICE = (seeds: string) => `def best():
    price = prices()
    return max(${seeds}, key=price.get)

while True:
    for x, y in ripe_list():
        goto(x, y)
        if ripe():
            harvest()
            plant(best())
    wait(0.5)`

type Step = { need?: string[]; code: string; robot?: number; think: number; name: string }
const steps: Step[] = [
  { name: '첫 줄', code: FIRST, think: 10 },
  { name: 'while True', code: LOOP, think: 20 },
  { name: 'for 한 줄', code: ROW, need: ['walk'], think: 40 },
  { name: '두 겹 for', code: GRID, need: ['field2'], think: 45 },
  { name: '밀 심기', code: WHEAT, need: ['wheat'], think: 40 },
  { name: 'if ripe', code: RIPE, need: ['magnifier'], think: 40 },
  { name: '번갈아 심기(목록)', code: TURNS, need: ['pumpkin'], think: 80 },
  { name: '보리도 같은 코드', code: TURNS, robot: 1, need: ['robot2'], think: 15 },
  { name: '익은 칸만(함수)', code: LIST, need: ['lookout'], think: 90 },
  { name: '보리도 익은 칸만', code: LIST, robot: 1, need: ['lookout', 'robot2'], think: 10 },
  { name: '시세 보고 심기', code: PRICE('seeds'), need: ['market'], think: 90 },
  { name: '보리도 시세', code: PRICE('seeds'), robot: 1, need: ['market', 'robot2'], think: 10 },
  { name: '나리도 시세', code: PRICE('seeds'), robot: 2, need: ['robot3'], think: 15 }
]
const stay = process.argv[2] === 'stay'
const plan = stay ? steps.slice(0, 5) : steps
const order = ['walk', 'hands1', 'field2', 'flowers', 'legs1', 'wheat', 'magnifier', 'field3', 'carrot', 'pumpkin', 'bench', 'lookout', 'robot2',
  'market', 'grape', 'hands2', 'legs2', 'lamps', 'sunflower', 'field4', 'robot3', 'sheep', 'lighthouse']

const game = open()
const { world } = game
const clock = () => { const s = Math.round(world.time / 1000); return `${String(Math.floor(s / 60)).padStart(2)}:${String(s % 60).padStart(2, '0')}` }
let ready = 0
let first = false
let bought = 0
let feast = ''
for (let second = 0; second <= 1500; second++) {
  if (!first && world.counts.harvests) { first = true; console.log(clock(), '첫 수확') }
  const guest = world.feast()?.kind ?? ''
  if (guest !== feast) { feast = guest; if (guest) console.log(clock(), `손님 배: ${guest}`) }
  for (const id of passGoals(world, GOALS)) console.log(clock(), `목표: ${id}`)
  // 사람은 5초에 하나쯤 산다.
  if (second % 5 === 0) {
    const next = order.find((id) => world.shop().some((each) => each.id === id))
    if (next && await game.buy(next)) console.log(clock(), `산 것 ${++bought}: ${next}`, `분당 ${world.rate()}`)
  }
  const step = plan[0]
  if (step && (step.need ?? []).every((id) => world.owned.has(id))) {
    ready ||= second + step.think
    if (second >= ready) {
      const before = world.rate()
      await game.apply(step.robot ?? 0, step.code)
      const problem = game.runners[step.robot ?? 0].problem
      if (problem) throw new Error(problem.message)
      console.log(clock(), `코드: ${step.name}`, `분당 ${before}`)
      plan.shift()
      ready = 0
    }
  }
  if (second && second % 60 === 0) {
    console.log(clock(), `    분당 ${world.rate()}  코인 ${world.coins}  살 수 있는 것 ${world.shop().filter((each) => each.affordable).length}/${world.shop().length}  시세 ${JSON.stringify(world.prices())}`)
  }
  await game.advance(1000)
}
for (const { problem } of game.runners) if (problem) console.log(problem)
