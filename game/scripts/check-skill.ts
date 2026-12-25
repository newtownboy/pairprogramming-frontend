// 합격 확률 어림이 맞는지 본다. 실력을 아는 가짜 사람에게 게임을 시키고, 기록만 보고 어림한 범위와 그 사람의 실제 합격 비율을 견준다.
// node scripts/check-skill.ts [사람 수] [세상 번호들]   예: node scripts/check-skill.ts 200 0,1
// 계산이 둔 가정과 똑같은 사람만 쓰면 맞는 것이 당연해서, 가정과 다른 세상도 만든다.
import {
  ability, ASSUME, estimate, freshStart, growth, KINDS, makePerson, needed, rolls, type Kind, type Person, type Sample
} from '../engine/skill.ts'

type Roll = ReturnType<typeof rolls>
type World = { name: string; slope?: number; spread?: number; level?: number; change?: (person: Person, roll: Roll) => void }
const shift = (by: number) => (person: Person) => { person.base = person.base.map((each) => each + by) }
export const WORLDS: World[] = [
  { name: '가정 그대로' },
  { name: '훨씬 서툰 사람', change: shift(-1.3) },
  { name: '이미 잘하는 사람', change: shift(1.3) },
  { name: '풀어도 안 느는 사람', change: (person) => { person.gain = 0 } },
  { name: '두 배 빨리 느는 사람', change: (person) => { person.pace /= 2; person.gain += 1 } },
  { name: '문제 난이도가 들쭉날쭉', spread: 1.2 },
  { name: '유형마다 실력이 크게 다름', change: (person, { bell }) => { person.base = person.base.map((each) => bell(each, 0.9)) } },
  { name: '운이 많이 섞인 채점', slope: 1 },
  // 아래 둘은 기록만으로는 알아챌 수 없는 어긋남이다.
  { name: '게임 문제가 생각보다 쉬움', level: -0.7 },
  { name: '게임 문제가 생각보다 어려움', level: 0.7 }
]
export const COUNTS = [5, 10, 20, 40]

const g = (kinds: string): Kind[] => kinds.split(' ') as Kind[]
/** 게임에서 푸는 차례와 비슷하게. 20개까지는 지금 있는 유형 다섯, 그 뒤는 새 유형 셋과 모의고사 */
const ORDER = [...g('hash hash grid grid bfs grid bfs hash greedy greedy bfs greedy dp dp grid hash dp bfs greedy dp'),
  ...g('code code stack stack search search code stack search code stack search'), ...g('code bfs hash greedy code dp grid search')]

const right = (skill: number, level: number, world: World, roll: Roll) =>
  roll.next() < 1 / (1 + Math.exp(-(world.slope ?? ASSUME.slope) * (skill - level - roll.bell(0, world.spread ?? ASSUME.spread))))

export function live(person: Person, world: World, roll: Roll) {
  const done = freshStart(), met: Partial<Record<Kind, number>> = {}
  return ORDER.map((kind, i): Sample => {
    const k = KINDS.indexOf(kind), skill = ability(person, done)[k], order = (met[kind] = (met[kind] ?? 0) + 1)
    done[k]++
    return { id: `p${i}`, kind, purpose: order === 1 ? 'day0' : order === 4 ? 'day7' : 'practice', right: right(skill, world.level ?? 0, world, roll), spent: 60000 * 20 * Math.exp(-0.25 * skill + roll.bell(0, 0.4)) }
  })
}

/** 시험을 실제로 여러 번 보게 한 합격 비율. 엔진의 계산식을 쓰지 않는다. */
export function sit(person: Person, done: number[], world: World, roll: Roll, times = 600) {
  const skills = ability(person, done), { levels, need } = ASSUME.exams.normal
  let passed = 0
  for (let n = 0; n < times; n++) {
    const today = roll.bell(ASSUME.nerves[0], ASSUME.nerves[1])
    let got = 0
    for (const level of levels) {
      let pick = roll.next(), k = 0
      while (k < KINDS.length - 1 && (pick -= ASSUME.weights[KINDS[k]]) > 0) k++
      if (right(skills[k] + today, level, world, roll)) got++
    }
    if (got >= need) passed++
  }
  return passed / times
}

export type Row = { said: number; real: number; low: number; high: number; plan: boolean; open: boolean }
export function measure(world: World, people: number, seed = 7, sizes = COUNTS, planned = true) {
  const roll = rolls(seed), rows = sizes.map(() => [] as Row[])
  let grew = 0
  for (let n = 0; n < people; n++) {
    const person = makePerson(roll)
    world.change?.(person, roll)
    const list = live(person, world, roll)
    if (growth(list).verdict === 'up') grew++
    sizes.forEach((count, c) => {
      const seen = list.slice(0, count), counts = KINDS.map((kind) => seen.filter((each) => each.kind === kind).length)
      const { chance, middle, plan } = estimate(seen, 'normal', planned), need = needed(person, counts, 'normal')
      const inPlan = plan ? need >= plan.problems.low && need <= (plan.problems.high ?? Infinity) : need === Infinity
      rows[c].push({ said: middle, real: sit(person, freshStart().map((each, k) => each + counts[k]), world, roll), ...chance, plan: inPlan, open: !plan || plan.problems.high === null })
    })
  }
  return { rows, grew: grew / people }
}
export const mean = (values: number[]) => values.reduce((sum, each) => sum + each, 0) / values.length
export const inside = ({ real, low, high }: Row) => (real >= low || low <= 0.05) && (real <= high || high >= 0.95)

if (process.argv[1]?.endsWith('check-skill.ts')) {
  const people = Number(process.argv[2] ?? 200), picked = process.argv[3]?.split(',').map(Number) ?? WORLDS.map((_, i) => i)
  const percent = (value: number) => `${Math.round(value * 100)}%`
  for (const i of picked) {
    const started = performance.now(), { rows, grew } = measure(WORLDS[i], people)
    console.log(`\n${WORLDS[i].name} (늘었다고 말한 사람 ${percent(grew)}, ${((performance.now() - started) / 1000).toFixed(0)}초)`)
    rows.forEach((row, c) => {
      const bands = [[0, 0.25], [0.25, 0.5], [0.5, 0.75], [0.75, 1.01]].map(([from, to]) => {
        const band = row.filter(({ said }) => said >= from && said < to)
        return band.length < 8 ? '-' : `${percent(mean(band.map((each) => each.said)))}→${percent(mean(band.map((each) => each.real)))}`
      })
      console.log(`${COUNTS[c]}개 | 어림 ${percent(mean(row.map((each) => each.said)))} 실제 ${percent(mean(row.map((each) => each.real)))} | 어긋남 ${percent(mean(row.map((each) => Math.abs(each.said - each.real))))}`
        + ` | 담음 ${percent(mean(row.map((each) => Number(inside(each)))))} | 폭 ${percent(mean(row.map((each) => each.high - each.low)))} | 계획 담음 ${percent(mean(row.map((each) => Number(each.plan))))}, 끝을 모름 ${percent(mean(row.map((each) => Number(each.open))))} | ${bands.join(' ')}`)
    })
  }
}
