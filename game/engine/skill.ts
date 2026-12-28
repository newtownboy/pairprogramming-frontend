// 편지 문제를 푼 기록으로 실력이 늘었는지 보고, 시험 합격 확률을 어림한다. 글은 src/content/skill.ts, 맞는지 보는 것은 scripts/check-skill.ts.
// 기록은 이 브라우저에만 둔다. 사고 능력처럼 잴 수 없는 것에는 점수를 매기지 않는다.

// --- 문제 --------------------------------------------------------------

export type Kind = 'hash' | 'grid' | 'bfs' | 'greedy' | 'dp' | 'code' | 'stack' | 'search'
/** day0: 첫날 측정, day7: 7일 뒤 측정, practice: 연습, mock: 모의고사에만 나오는 문제 */
export type Purpose = 'practice' | 'day0' | 'day7' | 'mock'

/** 문제의 유형과 용도. problems/의 hidden.json과 같다. 유형은 힌트가 되므로 화면에는 그 문제를 푼 뒤에만 보인다. */
export const PROBLEMS: Record<string, [Kind, Purpose]> = {
  'coupon-use': ['hash', 'practice'], 'repeat-call': ['hash', 'day0'], 'card-trade': ['hash', 'day7'], 'stamp-rally': ['hash', 'practice'], 'lunch-tags': ['hash', 'practice'],
  'room-heat': ['grid', 'day0'], 'strong-rival': ['grid', 'day7'], 'office-seats': ['grid', 'practice'], 'sign-board': ['grid', 'practice'],
  'exit-guide': ['bfs', 'day0'], 'meeting-spot': ['bfs', 'day7'], 'slope-walk': ['bfs', 'practice'], 'contact-chain': ['bfs', 'practice'], 'chat-rooms': ['bfs', 'practice'],
  'day-work': ['greedy', 'day0'], 'photo-order': ['greedy', 'day7'], 'fridge-repair': ['greedy', 'practice'], 'gift-wrap': ['greedy', 'practice'],
  'drone-battery': ['dp', 'day0'], 'trip-dinner': ['dp', 'day7'], 'snow-slope': ['dp', 'practice'], 'bundle-price': ['dp', 'practice'],
  'notice-board': ['code', 'day0'], 'parcel-strip': ['code', 'day7'], 'time-sheet': ['code', 'practice'], 'light-sign': ['code', 'practice'], 'drying-ring': ['code', 'practice'],
  'kitchen-board': ['stack', 'day0'], 'market-tags': ['stack', 'day7'], 'roof-lights': ['stack', 'practice'], 'jam-jars': ['stack', 'practice'],
  'stage-carpets': ['search', 'day0'], 'lantern-oil': ['search', 'day7'], 'ferry-wait': ['search', 'practice'], 'radio-songs': ['search', 'practice'],
  'quiz-score': ['code', 'mock'], 'clay-balls': ['stack', 'mock'], 'hall-booking': ['dp', 'mock'], 'village-humming': ['hash', 'mock'],
  'class-photo': ['grid', 'mock'], 'blink-path': ['bfs', 'mock'], 'tea-time': ['greedy', 'mock'], 'bread-jam': ['search', 'mock']
}

/** 다른 문제로 바꾼 옛 문제. 새로 내지 않지만, 이미 푼 기록은 그대로 두고 센다. */
const RETIRED: Record<string, [Kind, Purpose]> = { 'bike-rental': ['stack', 'day0'] }
const KNOWN = { ...PROBLEMS, ...RETIRED }

// --- 가정 --------------------------------------------------------------

/** 가정한 값은 모두 여기에 있다. 사람을 재서 얻은 값이 아니다. 실력과 난이도는 프로그래머스 Lv2쯤을 0으로 본 눈금이다. */
export const ASSUME = {
  /** 시험에 나오는 유형의 비중 */
  weights: { code: 0.24, hash: 0.13, grid: 0.1, bfs: 0.17, greedy: 0.12, dp: 0.08, stack: 0.07, search: 0.09 } as Record<Kind, number>,
  /** levels: 문제마다의 난이도, need: 이만큼 맞히면 합격 */
  exams: { normal: { levels: [-0.8, 0, 0.5, 1.6], need: 2 }, hard: { levels: [-0.5, 0.4, 1.2, 2.2], need: 3 } },
  /** 시험장에서 달라지는 실력 [평균, 퍼짐] */
  nerves: [-0.2, 0.4],
  /** 실력이 1 높을 때 맞힐 확률이 오르는 가파르기 */
  slope: 1.6,
  /** 문제마다 난이도가 눈금에서 벗어나는 정도 */
  spread: 0.6,
  /** 게임 문제가 통째로 시험보다 쉽거나 어려울 수 있는 정도. 기록만으로는 알 수 없어서, 많이 풀어도 이만큼은 범위가 좁아지지 않는다. */
  doubt: 0.5,
  /** 처음 실력 [평균, 퍼짐]과 유형마다의 차이. 어떤 사람인지 모르므로 넓게 잡는다. */
  start: [-1.3, 1.3], uneven: 0.6,
  /** 끝까지 늘 수 있는 폭 [평균, 퍼짐], 느는 데 드는 문제 수, 다른 유형으로 옮겨 쓰는 몫, 시간이 지나도 남는 몫 */
  gain: [2.6, 1.3], pace: [5, 24], carry: [0.1, 0.35], keep: [0.7, 0.95],
  /** 섬에서 코드로 익힌 유형과, 그것을 문제 몇 개로 칠지 */
  taught: ['hash', 'grid', 'bfs', 'greedy', 'dp'] as Kind[], island: 3,
  /** 이 시간 안에 첫 제출로 맞혀야 맞힌 것으로 본다. */
  limitMs: 40 * 60000,
  /** 합격선: 합격 확률이 이만큼일 때 */
  goal: 0.7,
  /** 문제 하나를 풀고 다시 보는 시간(분), 하루에 쓰는 시간(분) */
  minutes: 40, daily: 30
}
export type Exam = keyof typeof ASSUME.exams
export const KINDS = Object.keys(ASSUME.weights) as Kind[]

/** 이만큼 풀기 전에는 확률을 말하지 않는다. scripts/check-skill.ts의 표를 보고 정했다. */
export const LEAST = { problems: 20, kinds: 5 }

// --- 기록 --------------------------------------------------------------

/** 문제 하나의 기록. 때는 1970년부터의 ms이고, 모르는 것은 null이다. */
export type Attempt = {
  opened: number | null
  /** 첫 제출 전까지 문제를 보고 있던 시간(ms). 옛 저장에서 온 기록이면 null */
  spent: number | null
  /** 첫 제출이 맞았는지. 아직 안 냈거나 모르면 null */
  first: boolean | null
  /** 처음 낸 때 */
  sent: number | null
  solved: number | null
}
export type Skill = Record<string, Attempt>

/** 화면을 떠났다고 보는 기준. 이만큼 아무것도 누르지 않으면 그 뒤로는 세지 않는다. */
export const IDLE_MS = 10 * 60000
/** look()을 이보다 뜸하게 부르면 그 사이는 세지 않는다. 컴퓨터가 잠들거나 시계를 바꾼 시간을 거른다. */
export const LONGEST_LOOK = 15000

export function openProblem(skill: Skill, id: string, now: number) {
  skill[id] ??= { opened: now, spent: 0, first: null, sent: null, solved: null }
}

/** 문제 창이 열려 있고 화면이 보이는 동안 몇 초마다 부른다. idle: 마지막으로 누르거나 움직인 뒤 지난 시간, ms: 앞서 부른 뒤 지난 시간 */
export function look(skill: Skill, id: string, ms: number, idle: number) {
  const attempt = skill[id]
  if (!attempt || attempt.spent === null || attempt.sent !== null || attempt.solved !== null) return
  if (ms > 0 && ms <= LONGEST_LOOK && idle < IDLE_MS) attempt.spent += ms
}

/** 채점이 끝났을 때만 부른다. 채점기가 켜지지 않은 것은 제출로 치지 않는다. 첫 제출만 남는다. */
export function judged(skill: Skill, id: string, right: boolean, now: number) {
  openProblem(skill, id, now)
  const attempt = skill[id]
  if (attempt.sent === null && attempt.spent !== null) { attempt.first = right; attempt.sent = now }
  if (right) attempt.solved ??= now
}

/** 잰 것을 지운다. 푼 문제가 새 문제로 다시 재어지지 않게, 열어 본 것과 푼 것은 남긴다. */
export function forgetSkill(skill: Skill) {
  for (const attempt of Object.values(skill)) Object.assign(attempt, { spent: null, first: null, sent: null })
}

const time = (value: unknown, now: number) => (Number.isFinite(value) && (value as number) >= 0 ? Math.min(value as number, now) : null)

/**
 * 저장을 읽는다. mail에만 있는 옛 기록은 아는 것만 옮긴다. 한 번 내고 풀었으면 첫 제출이 맞은 것이지만,
 * 여러 번 낸 것은 채점기가 멈춰 다시 낸 것일 수도 있어 모른다고 적는다. 걸린 시간은 모두 모른다.
 */
export function openSkill(saved: unknown, mail: { opened?: Record<string, number>; tries?: Record<string, number>; solved?: Record<string, number> } | null | undefined, now: number): Skill {
  const skill: Skill = {}
  for (const [id, each] of Object.entries((saved ?? {}) as Skill)) {
    if (!Object.hasOwn(KNOWN, id) || typeof each !== 'object' || !each) continue
    const spent = Number.isFinite(each.spent) && each.spent! >= 0 ? each.spent : null
    const sent = time(each.sent, now), first = typeof each.first === 'boolean' ? each.first : null
    skill[id] = { opened: time(each.opened, now), spent: first !== null && sent === null ? null : spent, first, sent, solved: time(each.solved, now) }
  }
  for (const id of new Set([...Object.keys(mail?.opened ?? {}), ...Object.keys(mail?.solved ?? {})])) {
    if (!Object.hasOwn(KNOWN, id) || skill[id]) continue
    const solved = time(mail!.solved?.[id], now)
    skill[id] = { opened: time(mail!.opened?.[id], now), spent: null, first: solved !== null && mail!.tries?.[id] === 1 ? true : null, sent: null, solved }
  }
  return skill
}

/**
 * 잰 것으로 쓸 수 있는 기록을 푼 차례대로. right는 정한 시간 안에 첫 제출로 맞혔는지.
 * 시간이 다 지나도록 내지 않은 문제도 못 푼 것으로 센다. 빼면 실력이 실제보다 높게 나온다.
 * 옛 기록은 맞은 것만 알 수 있어, 넣으면 높게 나오므로 뺀다.
 */
export type Sample = { id: string; kind: Kind; purpose: Purpose; right: boolean; spent: number }
export function samples(skill: Skill): Sample[] {
  return Object.entries(skill).flatMap(([id, { opened, spent, first, sent }]) => {
    if (!KNOWN[id] || spent === null || (first === null && spent < ASSUME.limitMs)) return []
    const [kind, purpose] = KNOWN[id]
    return [{ id, kind, purpose, right: first === true && spent <= ASSUME.limitMs, spent, at: sent ?? opened ?? 0 }]
  }).sort((a, b) => a.at - b.at || a.id.localeCompare(b.id)).map(({ at: _, ...sample }) => sample)
}

// --- 늘었는지 -----------------------------------------------------------

/** 이보다 크게 달라야 빨라졌거나 느려졌다고 본다. */
const FASTER = 1.5
const LEAST_PAIRS = 5

export type Change = 'better' | 'same' | 'worse'
export type Growth = {
  /** up: 우연으로 보기 어렵게 늘었다. mixed: 견줄 것은 있지만 뚜렷하지 않다. unknown: 아직 모른다. */
  verdict: 'up' | 'mixed' | 'unknown'
  pairs: { kind: Kind; before: Sample; after: Sample; change: Change }[]
  /** verdict를 말하려면 더 있어야 하는 짝의 수 */
  more: number
}

export function compare(before: Sample, after: Sample): Change {
  if (before.right !== after.right) return after.right ? 'better' : 'worse'
  if (!before.right) return 'same'
  return after.spent * FASTER <= before.spent ? 'better' : before.spent * FASTER <= after.spent ? 'worse' : 'same'
}

/** 유형마다 첫날 문제와 7일 뒤 문제를 견준다. 동전을 던져도 스무 번에 한 번은 나올 결과면 늘었다고 말하지 않는다. */
export function growth(list: Sample[]): Growth {
  const pairs = KINDS.flatMap((kind) => {
    const [before, after] = (['day0', 'day7'] as const).map((purpose) => list.find((each) => each.kind === kind && each.purpose === purpose))
    return before && after ? [{ kind, before, after, change: compare(before, after) }] : []
  })
  const better = pairs.filter((each) => each.change === 'better').length, all = pairs.filter((each) => each.change !== 'same').length
  let chance = 0, ways = 1
  for (let n = all; n >= better; n--) { chance += ways / 2 ** all; ways = (ways * n) / (all - n + 1) }
  return { verdict: pairs.length < LEAST_PAIRS ? 'unknown' : chance <= 0.05 ? 'up' : 'mixed', pairs, more: Math.max(0, LEAST_PAIRS - pairs.length) }
}

/** 유형마다 처음 만난 문제를 첫 제출로 풀었는지. taught가 false면 섬에서 익힌 적이 없는 유형이다. 점수로 바꾸지 않고 사실로만 보여 준다. */
export function firstMeets(list: Sample[]) {
  return KINDS.flatMap((kind) => {
    const first = list.find((each) => each.kind === kind)
    return first ? [{ kind, id: first.id, right: first.right, taught: ASSUME.taught.includes(kind) }] : []
  })
}

// --- 합격 확률 -----------------------------------------------------------
// 있을 법한 사람을 많이 만들어 두고, 그 사람이 이 기록을 남길 확률만큼 무게를 준다. 무거운 사람들의 합격 확률이 답의 범위다.

const PEOPLE = 6000
const SEED = 20261225
/** 범위가 담으려는 몫. 양쪽 끝을 10%씩 뗀다. */
const TAIL = 0.1
const PLAN = [0, 10, 20, 30, 40, 60, 80, 100, 130, 160, 200, 250, 300, 400]
const PLAN_PEOPLE = 400

export function rolls(seed: number) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const bell = (mean: number, spread: number) => mean + spread * Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next())
  return { next, bell, between: (low: number, high: number) => low + (high - low) * next() }
}

export type Person = { base: number[]; gain: number; pace: number; carry: number; keep: number }
export function makePerson({ bell, between }: ReturnType<typeof rolls>): Person {
  const start = bell(ASSUME.start[0], ASSUME.start[1])
  return {
    base: KINDS.map(() => bell(start, ASSUME.uneven)), gain: Math.max(0, bell(ASSUME.gain[0], ASSUME.gain[1])),
    pace: between(ASSUME.pace[0], ASSUME.pace[1]), carry: between(ASSUME.carry[0], ASSUME.carry[1]), keep: between(ASSUME.keep[0], ASSUME.keep[1])
  }
}

/** done[유형]: 지금까지 푼 문제 수. 유형마다의 실력 */
export function ability({ base, gain, pace, carry, keep }: Person, done: number[]) {
  const own = done.map((count) => gain * keep * (1 - Math.exp(-count / pace)))
  const spill = (carry * own.reduce((sum, each) => sum + each, 0)) / own.length
  return base.map((each, i) => each + Math.max(own[i], spill))
}
export const freshStart = () => KINDS.map((kind) => (ASSUME.taught.includes(kind) ? ASSUME.island : 0))

/** 문제마다 난이도가 조금씩 다른 것을 평균 낸 가파르기 */
const steep = ASSUME.slope / Math.sqrt(1 + (ASSUME.slope * ASSUME.spread) ** 2 / 2.89)
const chanceOf = (skill: number, level: number) => 1 / (1 + Math.exp(-steep * (skill - level)))

/** 유형은 비중대로 나오고, 그날의 떨림은 세 경우로 나눠 더한다. */
const SHARES = KINDS.map((kind) => ASSUME.weights[kind])
const DAYS = [[-1.732, 1 / 6], [0, 2 / 3], [1.732, 1 / 6]].map(([shift, share]) => [ASSUME.nerves[0] + shift * ASSUME.nerves[1], share])
export function passChance(skills: ArrayLike<number>, exam: Exam) {
  const { levels, need } = ASSUME.exams[exam]
  let total = 0
  for (const [mood, share] of DAYS) {
    // counts[n]: 지금까지의 문제 가운데 n개를 맞힐 확률
    const counts = [1, 0, 0, 0, 0]
    for (let i = 0; i < levels.length; i++) {
      let right = 0
      for (let k = 0; k < SHARES.length; k++) right += SHARES[k] * chanceOf(skills[k] + mood, levels[i])
      for (let n = i + 1; n >= 0; n--) counts[n] = counts[n] * (1 - right) + (n ? counts[n - 1] * right : 0)
    }
    for (let n = need; n <= levels.length; n++) total += share * counts[n]
  }
  return total
}

/** offset: 이 사람이 푼 게임 문제들의 실제 난이도 */
let crowd: (Person & { offset: number })[] | null = null
const people = () => { const roll = rolls(SEED); return (crowd ??= Array.from({ length: PEOPLE }, () => ({ ...makePerson(roll), offset: roll.bell(0, ASSUME.doubt) }))) }

/** 무게를 준 값에서 아래로 shares만큼 되는 자리들. shares는 작은 것부터 */
function quantiles(values: number[], weights: number[], shares: number[]) {
  const order = Uint32Array.from(values.keys()).sort((a, b) => values[a] - values[b]), total = weights.reduce((sum, each) => sum + each, 0)
  let sum = weights[order[0]], i = 0
  return shares.map((share) => {
    while (sum < share * total && i < order.length - 1) sum += weights[order[++i]]
    return values[order[i]]
  })
}
export type Range = { low: number; high: number }
const range = (values: number[], weights: number[]): Range => { const [low, high] = quantiles(values, weights, [TAIL, 1 - TAIL]); return { low, high } }
/** 어림값을 딱 떨어지는 숫자처럼 보이지 않게 5%씩 끊고, 바깥쪽으로 넓힌다. 0%와 100%라고는 말하지 않는다. */
const rounded = ({ low, high }: Range): Range => ({ low: Math.max(0.05, Math.floor(low * 20) / 20), high: Math.min(0.95, Math.ceil(high * 20) / 20) })

export type Estimate = {
  chance: Range
  /** 가운데 값. 검증에만 쓰고 화면에는 내지 않는다. */
  middle: number
  /** 유형마다 이 게임의 처음 보는 문제를 정한 시간 안에 첫 제출로 풀 확률. count: 근거가 된 기록 수. 없으면 range가 null */
  kinds: { kind: Kind; count: number; range: Range | null }[]
  /** 모든 유형을 고르게 풀 때 합격선까지의 문제 수와 주. high가 null이면 PLAN의 끝보다 많을 수 있다. */
  plan: { problems: { low: number; high: number | null }; weeks: { low: number; high: number | null } } | null
}

/** 기록 수를 따지지 않고 어림한다. 화면에서는 forecast()를 쓴다. */
export function estimate(list: Sample[], exam: Exam, planned = true): Estimate {
  const all = people(), counts = KINDS.map((kind) => list.filter((each) => each.kind === kind).length)
  const size = KINDS.length, steps = list.map(({ kind, right }) => ({ k: KINDS.indexOf(kind), right })), logs = new Float64Array(PEOPLE)
  const from = freshStart(), done = new Float64Array(size), own = new Float64Array(size)
  for (let p = 0; p < PEOPLE; p++) {
    const { base, gain, pace, carry, keep, offset } = all[p], full = gain * keep
    let sum = 0, log = 0
    for (let k = 0; k < size; k++) { done[k] = from[k]; sum += own[k] = full * (1 - Math.exp(-from[k] / pace)) }
    for (const { k, right } of steps) {
      const chance = chanceOf(base[k] + Math.max(own[k], (carry * sum) / size), offset)
      log += Math.log(right ? chance : 1 - chance)
      sum -= own[k]
      sum += own[k] = full * (1 - Math.exp(-++done[k] / pace))
    }
    logs[p] = log
  }
  // 이 기록을 남겼을 리 거의 없는 사람은 답에 영향을 주지 않아 뺀다.
  const best = logs.reduce((most, log) => Math.max(most, log), -Infinity)
  const who: typeof all = [], weights: number[] = []
  all.forEach((person, p) => { if (logs[p] > best - 9) { who.push(person); weights.push(Math.exp(logs[p] - best)) } })
  const start = from.map((each, k) => each + counts[k]), now = who.map((person) => ability(person, start))
  const passes = now.map((skills) => passChance(skills, exam))
  return {
    chance: rounded(range(passes, weights)), middle: quantiles(passes, weights, [0.5])[0],
    kinds: KINDS.map((kind, k) => ({ kind, count: counts[k], range: counts[k] ? rounded(range(now.map((skills, p) => chanceOf(skills[k], who[p].offset)), weights)) : null })),
    plan: planned ? plan(who, weights, counts, exam) : null
  }
}

function plan(who: Person[], weights: number[], counts: number[], exam: Exam) {
  // 무게대로 고르게 뽑아 적은 사람으로 줄인다.
  const total = weights.reduce((sum, each) => sum + each, 0), needs: number[] = []
  let sum = 0, p = -1
  for (let n = 0; n < PLAN_PEOPLE; n++) {
    while (sum <= ((n + 0.5) / PLAN_PEOPLE) * total && p < who.length - 1) sum += weights[++p]
    needs.push(needed(who[p], counts, exam))
  }
  const { low, high } = range(needs, needs.map(() => 1)), weeks = (count: number) => Math.ceil((count * ASSUME.minutes) / ASSUME.daily / 7)
  if (low === Infinity) return null
  const top = high === Infinity ? null : high
  return { problems: { low, high: top }, weeks: { low: weeks(low), high: top === null ? null : weeks(top) } }
}

/** 이 사람이 합격선에 닿으려면 더 풀어야 하는 문제 수. PLAN의 끝까지 풀어도 안 되면 Infinity */
export function needed(person: Person, counts: number[], exam: Exam) {
  const start = freshStart()
  return PLAN.find((more) => passChance(ability(person, start.map((count, k) => count + counts[k] + more / KINDS.length)), exam) >= ASSUME.goal) ?? Infinity
}

export type Forecast = { ready: false; count: number; problems: number; kinds: number } | ({ ready: true; count: number } & Omit<Estimate, 'middle'>)

/** 화면에 보일 답. 기록이 모자라면 숫자 대신 문제 몇 개(problems)와 유형 몇 가지(kinds)가 더 있어야 하는지만 준다. */
export function forecast(list: Sample[], exam: Exam): Forecast {
  const problems = Math.max(0, LEAST.problems - list.length), kinds = Math.max(0, LEAST.kinds - new Set(list.map((each) => each.kind)).size)
  if (problems || kinds) return { ready: false, count: list.length, problems, kinds }
  const { middle: _, ...rest } = estimate(list, exam)
  return { ready: true, count: list.length, ...rest }
}

// --- 모의고사 -----------------------------------------------------------

export const MOCK = { problems: 4, minutes: 120 }

/** 모의고사 한 벌씩. 벌마다 난이도와 걸리는 시간이 비슷하다. problems/의 hidden.json에 적은 set과 같다. */
export const MOCK_SETS = [
  ['quiz-score', 'village-humming', 'clay-balls', 'hall-booking'],
  ['class-photo', 'blink-path', 'tea-time', 'bread-jam']
]

/**
 * 한 문제도 열어 보지 않은 첫 벌을 통째로 낸다. 차례에서 난이도를 짐작하지 못하게 섞는다.
 * 측정 문제(day0, day7)를 미리 보이면 늘었는지 견줄 수 없어 쓰지 않는다. 남은 벌이 없으면 null
 */
export function mockExam(skill: Skill, seed: number, sets = MOCK_SETS): string[] | null {
  const fresh = sets.find((ids) => ids.every((id) => !skill[id]))
  if (!fresh) return null
  const { next } = rolls(seed)
  return fresh.map((id) => ({ id, at: next() })).sort((a, b) => a.at - b.at).map(({ id }) => id)
}

/** 이미 본 모의고사에서 첫 제출로 맞히지 못한 유형 */
export const missedInMocks = (skill: Skill): Kind[] =>
  KINDS.filter((kind) => MOCK_SETS.flat().some((id) => PROBLEMS[id][0] === kind && skill[id] && skill[id].first !== true))
