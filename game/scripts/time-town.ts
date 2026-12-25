// 갈림길 섬의 시간표. 정해 둔 코드를 사람이 할 만한 간격으로 넣어, 무엇을 몇 분에 사고 어디서 할 일이 없는지 본다.
// node scripts/time-town.ts good    잘하는 사람: 단계마다 나은 코드를 짠다
// node scripts/time-town.ts slow    서툰 사람: 오래 걸리고, 고르기와 동적 계획은 끝내 못 짠다
// 코드를 짜는 시간(think)은 어림한 값이다. 사람이 정말 얼마나 걸리는지는 재지 못한다.
import { passGoals } from '../engine/island.ts'
import { Town, town as kind } from '../engine/town.ts'
import { open } from './node-engine.ts'
import { BEGINNER, CODES, RIDES } from './play-town.ts'

type Step = { name: string; code: string; think: number; need?: string[]; robot?: number }
/** 맡은 집의 소포만 고르게 한다. */
const share = (code: string, homes: string) => code.replace('orders()', `[order for order in orders() if order[1] in "${homes}"]`)
/** 부두에 올 때마다 탈 수 있으면 해류를 탄다. */
const withRide = (code: string, ride: string) => {
  const [before, loop] = ride.split('while True:\n')
  const body = loop.replace(/    if not sea:\n(?: {8}.*\n)+/, '')
  const [setup, main] = body.split(/(?<=sea = river\(\)\n)/)
  const go = `def ride():\n    sea = river()\n    if not sea:\n        return\n${setup.replace('    sea = river()\n', '')}${main}\n`
  return `${before}${go}\n${code.replace('while True:\n', 'while True:\n    ride()\n')}`
}
const PICK = CODES['6 골라 담고 가까운 집부터'], BAGS = CODES['5 가방에 온 순서로'], SHORT = CODES['3 가장 짧은 길']
const PLAN = RIDES['ㅍ 끝에서부터 적어 두기'], NEAR = RIDES['ㅌ 바로 앞이 큰 쪽으로']

const players: Record<string, { steps: Step[]; order: string[] }> = {
  good: {
    steps: [
      { name: 'A에 한 번', code: BEGINNER['ㄱ A에 한 번(for 없이)'], think: 60 },
      { name: 'A만 되풀이', code: BEGINNER['ㄷ A만, for로'], think: 40 },
      { name: 'A, B, C', code: BEGINNER['ㅁ A, B, C'], think: 90 },
      { name: '길 적어 두기', code: CODES['2 찾은 길을 적기'], think: 180, need: ['town2'] },
      { name: '가장 짧은 길', code: SHORT, think: 300, need: ['map'] },
      { name: '이득이 큰 것부터', code: CODES['4 이득이 큰 것부터'], think: 120, need: ['map'] },
      { name: '가방에 골라 담기', code: PICK, think: 180, need: ['bag'] },
      { name: '보리와 집 나누기', code: share(PICK, 'ACEGIKM'), think: 60, need: ['bori'] },
      { name: '보리 코드', code: share(PICK, 'BDFHJLN'), think: 20, need: ['bori'], robot: 1 },
      { name: '해류도 타기', code: withRide(share(PICK, 'ACEGIKM'), PLAN), think: 300, need: ['raft'] },
      { name: '보리도 해류', code: withRide(share(PICK, 'BDFHJLN'), PLAN), think: 20, need: ['raft'], robot: 1 },
      { name: '셋이 나누기: 나리', code: withRide(share(PICK, 'CFILN'), PLAN), think: 60, need: ['nari'], robot: 2 },
      { name: '셋이 나누기: 토리', code: withRide(share(PICK, 'ADGJM'), PLAN), think: 20, need: ['nari'] },
      { name: '셋이 나누기: 보리', code: withRide(share(PICK, 'BEHK'), PLAN), think: 20, need: ['nari'], robot: 1 }
    ],
    order: ['town2', 'map', 'shoes', 'bag', 'postbox', 'bori', 'flowerbridge', 'town3', 'vane', 'raft', 'nari', 'belltower']
  },
  slow: {
    steps: [
      { name: 'A에 한 번', code: BEGINNER['ㄱ A에 한 번(for 없이)'], think: 150 },
      { name: '그것을 while로', code: BEGINNER['ㄴ 그것을 while로'], think: 90 },
      { name: 'A와 B', code: BEGINNER['ㄹ A와 B'], think: 180 },
      { name: 'A, B, C', code: BEGINNER['ㅁ A, B, C'], think: 240 },
      { name: '길 적어 두기', code: CODES['2 찾은 길을 적기'], think: 600, need: ['town2'] },
      { name: '가장 짧은 길', code: SHORT, think: 900, need: ['map'] },
      { name: '가방에 온 순서로', code: BAGS, think: 420, need: ['bag'] },
      { name: '보리도 같은 코드', code: BAGS, think: 60, need: ['bori'], robot: 1 },
      { name: '집 나누기: 토리', code: share(BAGS, 'ACEGIKM'), think: 240, need: ['bori'] },
      { name: '집 나누기: 보리', code: share(BAGS, 'BDFHJLN'), think: 30, need: ['bori'], robot: 1 },
      { name: '해류도 타기(바로 앞만)', code: withRide(share(BAGS, 'ACEGIKM'), NEAR), think: 480, need: ['raft'] },
      { name: '보리도 해류', code: withRide(share(BAGS, 'BDFHJLN'), NEAR), think: 30, need: ['raft'], robot: 1 },
      { name: '나리도 같은 코드', code: withRide(share(BAGS, 'CFILN'), NEAR), think: 90, need: ['nari'], robot: 2 }
    ],
    // 보이는 것 가운데 싼 것부터 산다.
    order: []
  }
}

const who = process.argv[2] ?? 'good', most = Number(process.argv[3] ?? 180)
const { steps: plan, order } = players[who]
const game = open(new Town())
const { world } = game
const at = (ms: number) => { const s = Math.round(ms / 1000); return `${String(Math.floor(s / 60)).padStart(3)}:${String(s % 60).padStart(2, '0')}` }
const say = (text: string) => console.log(at(world.time), text)
const gaps: string[] = []
let ready = -1, last = 0
/** 할 일이 생기거나 끝난 때. 앞의 것과 3분 넘게 벌어지면 빈 구간이다. 코드를 짜는 동안은 빈 시간이 아니다. */
const alive = () => {
  if (bell === Infinity && world.time - last > 180000) gaps.push(`${at(last)} ~${at(world.time)}  ${((world.time - last) / 60000).toFixed(1)}분`)
  last = world.time
}
/** 종탑을 울린 때. 남은 목표가 있으면 10분 더 본다. */
let bell = Infinity
while (world.time < most * 60000 && world.goal < kind.goals.length && world.time < bell + 600000) {
  for (const id of passGoals(world, kind.goals)) { alive(); say(`  목표 ${id}`) }
  // 사람은 5초에 하나쯤 산다.
  if (world.time % 5000 === 0) {
    const shop = world.shop()
    const next = order.length ? shop.find((each) => each.id === order.find((id) => !world.owned.has(id))) : shop[0]
    if (next?.affordable) { const rate = world.rate(); await game.buy(next.id); alive(); if (next.id === 'belltower') bell = world.time; say(`산 것 ${next.name}(${next.cost})  분당 ${rate}`) }
  }
  const i = plan.findIndex((step) => (step.need ?? []).every((id) => world.owned.has(id)))
  if (i >= 0) {
    if (ready < 0) { alive(); ready = world.time + plan[i].think * 1000 }
    last = world.time
    if (world.time >= ready) {
      const [step] = plan.splice(i, 1)
      const robot = step.robot ?? 0, rate = world.rate()
      await game.apply(robot, step.code)
      say(`코드 ${step.name}  분당 ${rate}`)
      ready = -1
    }
  }
  await game.advance(1000)
  const broken = game.runners.find((each) => each.problem)
  if (broken) throw new Error(`${broken.problem!.message} (${broken.problem!.line}번째 줄)\n${broken.code}`)
}
if (bell === Infinity) alive()
say(`끝. 목표 ${world.goal}/${kind.goals.length}, 분당 ${world.rate()}, 조개 ${world.coins}`)
console.log(gaps.length ? `3분 넘게 새로 할 일이 없는 구간:\n${gaps.join('\n')}` : '3분 넘게 새로 할 일이 없는 구간: 없음')
