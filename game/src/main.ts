import type { IslandKind, Saved } from '../engine/island.ts'
import { openDaily, shipHere } from '../engine/daily.ts'
import { ISLANDS, openIsland } from '../engine/islands.ts'
import { josa } from '../engine/josa.ts'
import { AWAY, CROPS, DAY, type Kind } from '../engine/numbers.ts'
import { RIVER } from '../engine/town-numbers.ts'
import type { TownStatus } from '../engine/town.ts'
import type { FarmSaved } from '../engine/world.ts'
import { LARGEST, pack, unpack } from './backup.ts'
import { again } from './again.ts'
import { Coach } from './coach.ts'
import { DAILY_TEXTS, GOAL_TEXTS, GUIDE, helpSteps, hintSteps, LETTERS, SHELF, SITUATIONS, SYNTAX, toriSays, TOWN_FAILS, TOWN_FIRSTS, TOWN_GOAL_TEXTS, TOWN_GUIDE, TOWN_SITUATIONS, TOWN_SYNTAX, WHY_TEXTS, type Entry, type Hint, type ToriMoment } from './content/index.ts'
import { Editor } from './editor.ts'
import { Engine, type EngineState } from './engine.ts'
import { cropName, opened } from './guide.ts'
import { isolate } from './isolate.ts'
import { articles, forgetHabits, helped, openHabits, submitted, type Reading, type Verdict } from '../engine/habits.ts'
import { advise, nextLetters } from '../engine/help.ts'
import { openMock, settled, startMock } from '../engine/mock.ts'
import { forgetSkill, judged, look, mockExam, openProblem, openSkill } from '../engine/skill.ts'
import { wanted } from '../engine/wanted.ts'
import { Letter } from './letter.ts'
import { MockExam } from './mock.ts'
import { openMail, openPost, passGoals, POSTS, solvePost, tryPost, waiting, type Waiting } from './mail.ts'
import type { FromWorker, Status } from './messages.ts'
import { Pier, record, type PierTab } from './pier.ts'
import { loadPaper } from './papers.ts'
import { keepAside, lostSaves, wrapLost } from './rescue.ts'
import type { IslandEvent } from './shared/island.ts'
import { createSound } from './sound/index.ts'
import { clear, emptyIsland, load, save } from './store.ts'
import {
  createBubble, createRiver, icon, createCodePanel, createGoal, createGuide, createHud, createLayout, createLetter, createSettings, createShop, createSkill, createToasts, createWelcome,
  type CodeState, type IconName, type ToriMood
} from './ui/index.ts'
import { createIslandView } from './view/index.ts'
import './play.css'

/** 열지 못한 저장. kept가 false면 따로 남기지도 못했다. */
let lost: { ids: string[]; text: string; kept: boolean } | null = null
const store = load((ids, text) => { lost = { ids, text, kept: keepAside(text) } })
/** 한 번이라도 거뒀거나 다른 섬에 가 본 사람은 다시 온 사람이다. */
const returning = Boolean(lost || Object.keys(store.islands).length > 1 || (store.islands.farm.world as FarmSaved | null)?.counts?.harvests)
if (!returning) Object.assign(store, { now: 'farm', islands: { farm: emptyIsland() } })
const mail = store.mail = openMail(store.mail, Date.now())
const skill = store.skill = openSkill(store.skill, store.mail, Date.now())
const habits = store.habits = openHabits(store.habits, Date.now())
store.mock = openMock(store.mock)
const daily = store.daily = openDaily(store.daily, Date.now())
/** 지금 있는 섬의 저장과 규칙 */
/** 지금 섬에서만 쓰는 것. 다른 섬으로 건너가면 모두 처음으로 돌린다. */
const freshIsland = () => ({
  status: null as Status | null,
  coach: new Coach(),
  /** 지금 보이는 도움말과, 거기서 연 단계 수 */
  tipShown: null as string | null,
  tipSteps: 0,
  /** 지금 코드 바로 전에 잘 돌던 코드 */
  previous: [] as (string | null)[],
  /** 방금 적용하기 전에 돌던 코드 */
  before: [] as (string | null)[],
  /** 새 코드를 넣은 뒤 분당 수입이 어떻게 바뀌었는지 */
  compared: null as { before: number; after: number | null; until: number } | null,
  history: [] as { value: number; applied?: boolean }[],
  nextPoint: 0,
  /** 다음 점에 "코드를 바꿈" 표시를 할지 */
  flagged: false,
  /** 거뒀지만 아직 위쪽 숫자로 날아가는 중인 코인 */
  flying: 0,
  /** 친구마다 마지막으로 무언가 한 섬 시각 */
  acted: [] as number[],
  rides: [] as (Ride | undefined)[],
  failures: [] as string[],
  guest: undefined as string | undefined,
  ownedShown: '',
  newCommands: new Set<string>()
})
const game = {
  /** 지금 있는 섬의 저장과 규칙 */
  here: store.islands[store.now],
  kind: ISLANDS[store.now] ?? ISLANDS.farm,
  /** 코드 칸에 보이는 친구 */
  tab: 0,
  /** 첫 화면을 지나 섬에 들어왔는지 */
  started: false,
  /** 건너가는 중인 섬 */
  going: null as IslandKind | null,
  /** 적용한 코드의 답을 기다리는지 */
  sending: false,
  /** 문제지를 펴는 중이거나 풀고 있는지 */
  reading: false,
  size: { width: 0, height: 0 },
  ...freshIsland()
}

/** 화면의 단추가 부르는 일. 화면을 만드는 쪽이 하는 일을 몰라도 되게, 아래에서 한꺼번에 채운다. */
const act = {} as {
  apply(): void; stop(): void; revert(): void; show(robot: number): void
  hint(): void; tip(): void; travel(): void; pier(): void
  letter(): void; later(): void; skill(): void; exam(what: 'start' | 'go' | 'result'): void
  enter(): void; startOver(): void; keep(): void; forget(): void
  saveFile(): void; saveLost(): void; lookFile(file: File): Promise<string | null>; useFile(): boolean
}
const view = createIslandView(document.getElementById('island')!)
const sound = createSound(store.settings.volume)
const hud = createHud({ revert: () => act.revert() })
const goalBox = createGoal({ hint: () => act.hint(), tip: () => act.tip() })
/** 섬마다 다른 글 */
const words = () => game.kind.id === 'town'
  ? { goals: TOWN_GOAL_TEXTS, guide: TOWN_GUIDE, syntax: TOWN_SYNTAX, situations: TOWN_SITUATIONS, fails: TOWN_FAILS }
  : { goals: GOAL_TEXTS, guide: GUIDE, syntax: SYNTAX, situations: SITUATIONS, fails: Object.fromEntries(Object.entries(SITUATIONS).map(([id, { say }]) => [id, say])) }
const shop = createShop({ buy: (id) => engine.tell({ type: 'buy', id }), travel: () => act.travel() })
const panel = createCodePanel({ apply: () => act.apply(), stop: () => act.stop(), revert: () => act.revert(), tab: (id) => act.show(Number(id)), jump: () => editor.focus(), guide: () => guide.open(), settings: () => settings.open(), pier: () => act.pier(), key: (text) => editor.type(text) })
const guide = createGuide({ insert(code) { editor.value = code; guide.close(); editor.focus() } })
const envelope = createLetter({ accept: () => act.letter(), later: () => act.later() })
const bubble = createBubble()
const river = createRiver()
const welcome = createWelcome({ motion: () => { store.settings.motion = 'full'; settings.set(store.settings); act.keep() }, start: () => act.enter(), fresh: () => act.startOver(), back: () => act.enter() })
const settings = createSettings({ change(value) { store.settings = value; sound.setVolume(value.volume); act.keep() }, tryVolume: () => sound.play('harvest'), reset: () => act.startOver(), skill: () => act.skill(), forget: () => act.forget(), backup: { save: () => act.saveFile(), saveLost: lost || lostSaves().length ? () => act.saveLost() : undefined, look: (file) => act.lookFile(file), use: () => act.useFile() } })
const skillView = createSkill({ mock: (what) => act.exam(what) })
const toasts = createToasts()
const layout = createLayout({
  hud: hud.el, goal: goalBox.el, shop: shop.el, code: panel.el, guide: guide.el, letter: envelope.el, envelope: envelope.notice,
  river: river.el, bubble: bubble.el, welcome: welcome.el, settings: settings.el, toasts: toasts.el
})
document.body.append(layout.el, skillView.el)
panel.editor.classList.add('editor')

const editor = new Editor(panel.editor, '토리에게 줄 코드 쪽지')
const letter = new Letter(store.letter)
const engine = new Engine(() => new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' }))

let problemShown = ''

// --- 코드 -----------------------------------------------------------------

function show(robot: number) {
  game.tab = robot
  game.here.drafts[robot] ??= game.here.running[0] ?? game.here.drafts[0]
  editor.value = game.here.drafts[robot]
  problemShown = ''
  drawCode()
}

function apply() {
  const code = editor.value
  if (engine.state !== 'ready') {
    // 아직 깨우는 중이면 깨어나자마자 이 코드로 시작한다.
    game.here.running[game.tab] = engine.codes[game.tab] = code
    drawCode()
    return
  }
  game.before[game.tab] = game.here.running[game.tab] ?? null
  if (game.before[game.tab] && game.before[game.tab] !== code) game.previous[game.tab] = game.before[game.tab]
  game.here.running[game.tab] = code
  engine.apply(game.tab, code)
  game.compared = null
  game.flagged = game.sending = true
  problemShown = ''
  sound.play('apply')
  game.tipSteps = 0
  drawCode()
  keep()
}

function stop() {
  game.here.running[game.tab] = null
  engine.stop(game.tab)
}

function revert() {
  if (!game.previous[game.tab]) return
  editor.value = game.previous[game.tab]!
  apply()
}

function typed(code: string) {
  game.here.drafts[game.tab] = code
  editor.showLine(null)
  drawCode()
}

const WAITING: Record<EngineState, string> = {
  loading: '토리를 깨우고 있어요', ready: '', restarting: '섬을 다시 켜고 있어요. 진행은 그대로예요', retrying: '연결을 다시 해 보고 있어요. 진행은 그대로예요', unsupported: '이 브라우저에서는 섬을 켤 수 없어요. 크롬이나 엣지 최신 버전으로 열어 주세요'
}

function drawCode() {
  const robots = game.status?.robots ?? [{ name: game.kind.friends[0], working: 'empty' as const, problem: null, line: null, output: [] }]
  const { name, working, line, output, ...rest } = robots[game.tab] ?? robots[0]
  // 지난번에 멈춘 이유는 코드를 고치거나 다시 넣을 때까지 보여 준다.
  const last = working === 'empty' ? game.here.stopped[game.tab] : null
  const problem = rest.problem ?? (last?.code === game.here.drafts[game.tab] ? last.problem : null)
  const clean = game.here.drafts[game.tab] === game.here.running[game.tab]
  const live = engine.state === 'ready'
  editor.showLine(live && clean && working === 'running' ? line : null)
  const key = JSON.stringify([game.tab, problem])
  if (key !== problemShown) {
    problemShown = key
    editor.showProblem(problem)
  }
  // 깨우는 중에도 적용을 눌러 예약할 수 있어야 한다.
  let state: CodeState = !live ? (engine.state === 'loading' && !clean ? 'edited' : 'loading') : game.sending ? 'sending' : problem ? 'stopped' : clean && working === 'running' ? 'same' : 'edited'
  let message: string | undefined
  if (!live) message = game.going ? '배를 타고 건너가고 있어요' : game.here.running[game.tab] && clean && engine.state === 'loading' ? '깨어나면 바로 시작해요' : WAITING[engine.state]
  else if (problem) message = working === 'running' ? `고칠 때까지 ${name}는 이전 코드로 일해요` : `${name}가 멈춰서 기다려요`
  else if (clean && working === 'done') message = `${name}가 코드를 끝까지 하고 쉬고 있어요`
  else if (working !== 'running') message = '적용을 누르면 시작해요'
  else if (clean && game.status?.town?.rafts?.[game.tab]?.next && game.here.running[game.tab]?.includes('drift(') && game.status.time - (game.acted[game.tab] ?? 0) > 2500) message = `${name}가 물살을 기다려요. ${Math.ceil(game.status.town.rafts[game.tab].next / 1000)}초 뒤에 탈 수 있어요`
  else if (clean && game.status?.town && !game.status.town.held[game.tab]?.length && game.status.time - (game.acted[game.tab] ?? 0) > 2500 && shipNews(game.status.town).out.length) message = `${name}가 다음 배를 기다려요. ${Math.ceil(game.status.town.nextShip / 1000)}초 뒤에 와요`
  else if (clean) message = `${name}가 이 코드로 일하고 있어요`
  if (engine.state === 'unsupported') state = 'stopped'
  panel.set({
    tabs: robots.map((each, i) => ({ id: String(i), name: each.name, edited: game.here.running[i] != null && game.here.drafts[i] !== game.here.running[i] })),
    active: String(game.tab), state, message, error: problem && { line: problem.line, text: game.kind.id === 'town' ? problem.message.replace('`harvest()`나 `wait(1)`', '`step(1, 0)`이나 `sign()`') : problem.message },
    output: output.slice(-12).join('\n'), canStop: live && working === 'running', canRevert: Boolean(game.previous[game.tab]) && game.previous[game.tab] !== editor.value
  })
}

// --- 섬 형편 ----------------------------------------------------------------

const money = (): IconName => game.kind.id === 'town' ? 'shell' : 'coin'
const coin = (amount: number) => ({ icon: money(), name: game.kind.money, amount })

/** 부두의 소포를 집마다 모은 것. 이름 순서 */
const homes = ({ homes, orders }: TownStatus) => homes.map((name) => [name, orders.filter((each) => each.home === name)] as const)

/** 소포가 다 나간 집과 다음 배가 올 때까지 남은 시간. 기다리는 토리가 고장 난 것처럼 보이지 않게 한다. */
function shipNews(town: TownStatus) {
  const out = homes(town).filter(([, parcels]) => !parcels.length).map(([name]) => name)
  const left = `${Math.ceil(town.nextShip / 1000)}초 뒤`
  return { out, text: out.length ? `${out.length > 3 ? `${out[0]} 등 집 ${out.length}곳` : out.join(', ')}의 소포가 다 나갔어요. 다음 배는 ${left}` : `다음 배는 ${left}에 소포를 싣고 와요` }
}
/** 지금 탭의 친구가 다시 해류를 탈 때까지 */
function riverNews({ rafts }: TownStatus) {
  const raft = rafts?.[game.tab]
  return !raft ? '' : raft.riding ? ' · 해류 타는 중' : raft.next ? ` · 물살 ${Math.ceil(raft.next / 1000)}초 뒤` : ' · 물살이 세요'
}

/** 친구마다 이번에 해류를 탄 기록. 부두에 닿는 순간 규칙은 다음 물길로 넘어가므로, 마지막 모습은 여기 남은 것으로 보인다. */
type Ride = { sea: number[][] | null; path: number[]; got: number; ended: number | null }

function drift(robot: number, lane: number, amount: number) {
  let ride = game.rides[robot]
  if (!ride || ride.ended) ride = game.rides[robot] = { sea: null, path: [], got: 0, ended: null }
  ride.path.push(lane)
  ride.got += amount
  if (ride.path.length !== RIVER.length) return
  ride.ended = performance.now() + 2500
  if (game.here.hints.daily) return
  game.here.hints.daily = 1
  toasts.show('부두에 오늘의 물길도 열렸어요. 이 코드를 그대로 써 볼 수 있어요.', { icon: 'boat', action: { name: '보기', act: () => openPier('river') } })
}

function drawRiver(next: Status) {
  const now = performance.now()
  next.town?.rafts?.forEach(({ riding, x, y, got, sea }, i) => {
    let ride = game.rides[i]
    if (riding) {
      // 물 위에서 저장한 섬을 다시 열면 지나온 물길을 모른다. 지금 물길로 채운다.
      if (!ride || ride.path.length < x) ride = game.rides[i] = { sea, path: Array(x).fill(y), got, ended: null }
      ride.sea = sea
    } else if (ride && !ride.ended) ride.ended = now + 2500
    if (ride?.ended && now > ride.ended) game.rides[i] = undefined
  })
  view.setAway(game.rides.flatMap((ride, i) => ride && !ride.ended ? [i] : []))
  const who = game.rides[game.tab] ? game.tab : game.rides.findIndex(Boolean), ride = game.rides[who]
  river.set(ride?.sea ? {
    name: game.kind.friends[who], face: ([undefined, 'bori', 'nari'] as const)[who], sea: ride.sea, path: ride.path, x: ride.path.length - 1, y: ride.path.at(-1)!,
    got: ride.got, need: RIVER.good, done: Boolean(ride.ended)
  } : null)
}

function drawHud(next: Status) {
  const { prices = {}, fullPrices = {}, feast } = next.farm ?? {}
  hud.set({
    names: next.town && { rate: '분당 조개', prices: '소포' }, news: next.town ? { icon: 'boat', text: shipNews(next.town).text + riverNews(next.town) } : null,
    resources: [coin(Math.max(0, next.coins - game.flying))], perMinute: next.rate || null, resting: !next.robots.some((each) => each.working === 'running'), history: game.history, compare: game.compared && { before: game.compared.before, after: game.compared.after },
    prices: next.town ? homes(next.town).map(([name, parcels]) => ({
      icon: 'letter', name: `${name}×${parcels.length}`, price: parcels.length ? Math.max(...parcels.map((each) => each.price)) : null,
      hint: `부두에 집 ${name}의 소포가 ${parcels.length}개 있어요. 숫자는 그 가운데 가장 비싼 값이에요.`
    })) : Object.keys(prices).map((crop) => ({
      icon: crop as Kind, name: cropName(crop), price: prices[crop], low: prices[crop] < fullPrices[crop] * 0.6,
      high: feast?.kind === crop ? { left: Math.ceil(feast.left / 1000) } : undefined,
      hint: `코드에서는 "${crop}". 많이 팔면 값이 떨어지고, 쉬면 돌아와요.`
    }))
  })
}
/** 코인 그림이 닿을 때 숫자를 올린다. */
function landCoin(amount: number) {
  game.flying = Math.max(0, game.flying - amount)
  if (game.status) drawHud(game.status)
  hud.land()
}

/** 목표에 필요한 물건이 아직 가게에 없으면, 이것을 사야 나온다고 알린다. */
function wantedText(id: string, needed: ReturnType<typeof wanted>) {
  const later = needed.find(({ item, target }) => item.id === id && target.id !== id)
  return later && `이것을 사면 목표에 필요한 ${josa(`"${later.target.name}"`, '이', '가')} 나와요.`
}

function draw(next: Status) {
  game.status = next
  next.robots.forEach(({ working, problem }, i) => {
    // 다 끝났거나 오류로 멈춘 코드는 다시 왔을 때 저절로 돌리지 않는다.
    if (!game.sending && working !== 'empty') game.here.stopped[i] = working === 'error' && problem ? { code: engine.codes[i] ?? game.here.stopped[i]?.code ?? game.here.drafts[i], problem } : null
    if (!game.sending && (working === 'done' || working === 'error')) game.here.running[i] = engine.codes[i] = working === 'done' ? game.here.running[i] : null
  })
  if (game.compared && performance.now() > game.compared.until) game.compared = null
  if (next.time >= game.nextPoint) {
    game.nextPoint = next.time + 10000
    game.history = [...game.history.slice(-29), { value: next.rate, applied: game.flagged }]
    game.flagged = false
  }
  drawHud(next)
  drawRiver(next)
  const needed = wanted(game.kind, next.owned, next.goal)
  shop.set(next.shop.map(({ id, name, text, cost, group }) => ({
    id, name, effect: wantedText(id, needed) ?? text, wanted: needed.some((each) => each.item.id === id), icon: ICONS[id] ?? (id as IconName), tone: TONES[group], price: [{ icon: money(), name: game.kind.money, need: cost, have: next.coins }]
  })))
  shop.setTravel(nextIsland()?.name ?? null)
  drawGoal()
  const owned = next.owned.join()
  if (owned !== game.ownedShown) {
    game.ownedShown = owned
    editor.owned = next.owned
    editor.guide = words().guide
    editor.names = next.town ? homes(next.town).map(([name]) => ({ label: name, detail: '집' }))
      : Object.keys(next.farm?.prices ?? {}).map((label) => ({ label, detail: '씨앗' }))
    drawGuide()
  }
  drawPier()
  if (next.town) drawMail()
  else envelope.set(next.farm?.order !== 'here' ? null : {
    from: '급한 주문 배의 선장', title: '쿠폰 정산이 급해요', state: 'reading', reward: [coin(next.farm.orderReward)],
    body: '손님이 몰려서 할인한 금액을 셀 수가 없어요. 함수 하나만 짜 주면 사례하고, 섬에 걸 깃발도 줄게요.\n\n안 해도 손해는 없어요. 섬은 그동안에도 계속 일해요.'
  })
  drawCode()
}

const ICONS: Record<string, IconName> = {
  legs1: 'fast', legs2: 'fast', hands1: 'hands', hands2: 'hands', flowers: 'decor', field2: 'field', field3: 'field', field4: 'field', robot2: 'bori', robot3: 'nari',
  town2: 'field', town3: 'field', map: 'guide', shoes: 'fast', bag: 'letter', postbox: 'letter', flowerbridge: 'decor', vane: 'vane', raft: 'boat', belltower: 'bell'
}
const TONES = { command: 'sea', field: 'soil', robot: 'sea', crop: 'leaf', decor: 'leaf', dream: 'coral' } as const

function drawGoal() {
  const goal = game.kind.goals[game.status?.goal ?? game.here.world?.goal ?? 0]
  const tip = drawTip()
  const other = nextIsland()
  if (!goal && other && game.kind.id === 'farm') return goalBox.set({ tip, title: '다음 섬으로 가는 길이 열렸어요', detail: `아래의 "${other.name}으로"를 누르면 배를 타고 건너가요. 언제든 돌아올 수 있어요.` })
  if (!goal) return goalBox.set({ tip, title: game.kind.id === 'farm' ? '다음 섬이 보여요' : '세 번째 섬이 보여요', detail: game.kind.id === 'farm' ? '바다 건너에 바위로 길이 막힌 섬이 있어요. 등대를 켜면 갈 수 있어요.' : '종소리에 안개가 걷혔어요. 세 번째 섬은 아직 만들고 있어요. 이 섬은 계속 키울 수 있어요.' })
  const { title, text, hint } = words().goals[goal.id]
  const hints = steps(hint)
  const seen = game.here.hints[goal.id] ?? 0
  goalBox.set({ title, detail: text, open: game.kind.goals.indexOf(goal) < 3, hints: hints.slice(0, seen), moreHints: seen < hints.length, tip,
    progress: game.status?.progress ? { now: game.status.progress[0], need: game.status.progress[1] } : undefined })
}

/** 여러 줄 코드는 코드 덩어리로 보이게 백틱으로 감싼다. */
const steps = (hint: Hint) => hintSteps(hint).map((each) => each === hint.example ? `\`${each}\`` : each)

function nextTip() {
  game.tipSteps++
  drawGoal()
}

function drawTip() {
  if (!game.coach.tip) return undefined
  const { say, hint } = words().situations[game.coach.tip]
  const all = steps(hint)
  return { say, steps: all.slice(0, game.tipSteps), more: game.tipSteps < all.length }
}

function hint() {
  const goal = game.kind.goals[game.status?.goal ?? game.here.world?.goal ?? 0]
  if (!goal) return
  game.here.hints[goal.id] = (game.here.hints[goal.id] ?? 0) + 1
  drawGoal()
  keep()
}

const GROUPS: Record<Entry['kind'], string> = { function: '토리에게 시키는 말', variable: '섬이 알려 주는 값', syntax: '파이썬 문법' }

function drawGuide() {
  const owned = game.status?.owned ?? game.here.world?.owned ?? []
  guide.set([...words().guide, ...words().syntax].map((each) => ({
    id: each.name, group: GROUPS[each.kind], name: each.call, what: `${each.text} ${each.when}\n${each.more}`, example: each.example,
    isNew: game.newCommands.has(each.name), locked: opened(each, owned) ? undefined : `업그레이드에서 ${josa(`"${game.kind.upgrades.find((up) => up.id === each.needs)!.name}"`, '을', '를')} 사면 열려요.`
  })))
}

function openLetter() {
  envelope.close()
  measure(letter, 'coupon-use')
  document.body.append(letter.el)
  letter.open(skill['coupon-use'].sent === null)
}
/** 실력은 처음 보는 문제의 첫 제출로만 잰다. */
function measure(paper: Letter, id: string) {
  openProblem(skill, id, Date.now())
  paper.onLook = (ms, idle) => look(skill, id, ms, idle)
  paper.onJudged = (verdict, reading) => { judged(skill, id, verdict === 'pass', Date.now()); submitted(habits, id, reading, verdict, Date.now()); keep(); return aidFor(id, verdict, reading) }
}
/** 연습 편지에서 막혔을 때 하나씩 여는 도움말 */
function aidFor(id: string, verdict: Verdict, reading: Reading) {
  const advice = advise(habits, id, verdict, reading)
  if (!advice) return null
  const { guide, syntax } = words(), shelf = [...guide, ...syntax]
  const names = articles(id, advice.label ? [advice.label] : [], SHELF, (name) => shelf.some((each) => each.name === name))
  return {
    steps: helpSteps(advice, (past) => LETTERS[past]?.title ?? null, names.map((name) => shelf.find((each) => each.name === name)!)), start: advice.start,
    onOpen(step: number) { if (advice.label) { helped(habits, id, advice.label, step as 1 | 2 | 3); keep() } }
  }
}

// --- 갈림길 섬의 편지 -----------------------------------------------------------

/** 처음 풀 때 한 번 주는 조개 */
const THANKS = { order: 150, bottle: 300 }
/** 나중에 하기로 한 편지. 다른 편지가 있으면 그것부터 보인다. */
let putOffs: string[] = []
let post: Waiting | null = null

/** 온 편지는 여럿이어도 한 통만 보인다. */
function drawMail() {
  const all = waiting(mail, Date.now())
  const next = nextLetters(all, settled(skill, store.mock), putOffs, Date.now())[0]
  post = next?.post ?? null
  envelope.set(post && {
    label: post.kind === 'order' ? '급한 주문' : '유리병 편지', note: all.length > 1 ? `온 편지 ${all.length}통` : undefined,
    from: post.from, title: post.title, body: next.why ? `${WHY_TEXTS[next.why]}\n\n${post.body}` : post.body, state: 'reading', reward: [coin(THANKS[post.kind])]
  })
}

function putOff() {
  envelope.close()
  if (!post || game.kind.id === 'farm') return
  putOffs = [...putOffs.filter((id) => id !== post!.id), post.id]
  drawMail()
}

const openNews = () => game.kind.id === 'farm' ? openLetter() : void openPaper()

async function openPaper() {
  if (!post || game.reading) return
  const { id, kind: sort } = post
  game.reading = true
  try {
    const paper = new Letter(mail.drafts[id] ?? null, await loadPaper(id, sort))
    envelope.close()
    openPost(mail, id, Date.now())
    measure(paper, id)
    paper.onDraft = (code) => { mail.drafts[id] = code }
    paper.onTry = () => { tryPost(mail, id); keep() }
    paper.onPass = () => { solvePost(mail, id, Date.now()); keep(); drawMail(); thank(id) }
    paper.onClose = () => { game.reading = false; keep() }
    document.body.append(paper.el)
    paper.open(skill[id].sent === null)
    keep()
  } catch {
    game.reading = false
    toasts.show('편지를 펴지 못했어요. 연결을 보고 새로 고친 뒤 다시 열어 주세요.', { kind: 'bad', action: { name: '새로 고침', act: () => location.reload() } })
  }
}

const thank = (id: string) => { const amount = THANKS[POSTS.find((each) => each.id === id)!.kind]; engine.tell({ type: 'mail-done', id, amount }) }

/** 섬을 열 때, 이미 지난 목표의 편지를 부르고 받지 못한 사례를 받는다. 두 번 불러도 처음만 남는다. */
function checkMail() {
  if (game.kind.id !== 'town') return
  if (store.owed) engine.tell({ type: 'mail-done', ...store.owed })
  passGoals(mail, game.kind.goals.slice(0, game.here.world?.goal ?? 0).map((each) => each.id), Date.now())
  for (const id of Object.keys(mail.solved)) if (POSTS.some((each) => each.id === id)) thank(id)
}

// --- 내 실력과 모의고사 ---------------------------------------------------------

function openSkillView() {
  const { mock } = store
  skillView.open(settled(skill, mock), habits, { fresh: mockExam(skill, 0) !== null, left: mock && !mock.over ? Math.ceil(mock.left / 60000) : null, seen: Boolean(mock?.over) })
}

function forget() {
  forgetSkill(skill)
  forgetHabits(habits)
  if (store.mock?.over) delete store.mock
  keep()
}

async function openMockExam(what: 'start' | 'go' | 'result') {
  if (game.reading || pier) return
  const mock = what === 'start' ? startMock(skill, Date.now()) : store.mock
  if (!mock) return
  game.reading = true
  try {
    const papers = await Promise.all(mock.ids.map((id) => loadPaper(id, 'mock')))
    store.mock = mock
    const exam = new MockExam(mock, skill, habits, papers, { keep, close: () => { game.reading = false; editor.focus() } })
    document.body.append(exam.el)
    exam.open()
  } catch {
    game.reading = false
    toasts.show('모의고사를 펴지 못했어요. 연결을 보고 새로 고친 뒤 다시 열어 주세요.', { kind: 'bad', action: { name: '새로 고침', act: () => location.reload() } })
  }
}

// --- 부두: 오늘의 물길과 교역 배 ------------------------------------------------

let pier: Pier | null = null
/** 다녀온 사이에 번 것을 먼저 읽도록, 배 알림은 이때부터 한다. */
let shipFrom = 0
const holdShip = (seconds: number) => { shipFrom = performance.now() + seconds * 1000 }

/** 첫 섬의 작은 물길은 목표 row를 끝낸 뒤, 물길은 뗏목을 산 뒤, 배는 목표 full을 끝낸 뒤에 열린다. */
function pierTabs(): PierTab[] {
  if (!game.status) return []
  if (game.kind.id === 'farm') return game.status.goal > game.kind.goals.findIndex((each) => each.id === 'row') ? ['small'] : []
  if (game.kind.id !== 'town') return []
  const full = game.kind.goals.findIndex((each) => each.id === 'full')
  return [...game.status.owned.includes('raft') ? ['river' as const] : [], ...game.status.goal > full ? ['ship' as const] : []]
}

function drawPier() {
  const tabs = pierTabs(), ship = tabs.includes('ship') && shipHere(daily, Date.now())
  panel.setPier(tabs.length > 0, ship)
  if (tabs[0] === 'small' && game.started && !game.here.hints.small) {
    game.here.hints.small = 1
    toasts.show(DAILY_TEXTS.smallOpen, { icon: 'boat', action: { name: '보기', act: () => openPier('small') } })
  }
  // 배마다 한 번만 알린다.
  if (!ship || !game.started || performance.now() < shipFrom || game.here.hints.ship === daily.ship.number + 1) return
  game.here.hints.ship = daily.ship.number + 1
  toasts.show('교역 배가 부두에 왔어요. 바쁘면 그냥 두어도 기다려 줘요.', { icon: 'boat', action: { name: '보기', act: () => openPier('ship') } })
}

function openPier(tab?: PierTab) {
  const tabs = pierTabs()
  if (pier || game.reading || !tabs.length) return
  bubble.hide()
  pier = new Pier(daily, tab ?? tabs[0], {
    run: (message) => engine.try(message), open: pierTabs, keep,
    islandCode: () => [...game.here.running, ...game.here.drafts].find((code) => code?.includes('drift(')) ?? null,
    send(sent) {
      if (engine.state !== 'ready') return false
      store.owed = sent
      engine.tell({ type: 'mail-done', ...sent })
      return true
    },
    close: () => { pier = null; editor.focus() }
  })
  document.body.append(pier.el)
  pier.focus()
}
const lostTry = () => pier ? pier.lost() : toasts.show('부두에서 돌리던 코드가 끝나지 않아 섬을 다시 켰어요.', { kind: 'bad' })

// --- 섬에서 온 소식 -----------------------------------------------------------

function hear(message: FromWorker) {
  if (message.type === 'beat') {
    if (message.state) view.setState(message.state)
    if (message.events.length) {
      for (const { type, amount = 0 } of message.events) if (type === 'harvest' || type === 'give') game.flying += amount
      view.play(message.events)
      note(message.events)
    }
    if (message.saved) game.here.world = message.saved
    // 사례가 섬의 저장에 남은 것을 보고 나서야 잊는다.
    if (store.owed && (message.saved as { counts?: Record<string, number> } | undefined)?.counts?.[`letter-${store.owed.id}`]) delete store.owed
    if (message.state) game.size = message.state
    watch(message.events, message.status)
    draw(message.status)
  } else if (message.type === 'applied') {
    game.sending = false
    game.coach.applied(game.status?.time ?? 0, game.here.running)
    if (message.ok) { talk('applied'); view.read(message.robot) }
    if (!message.ok) game.here.running[message.robot] = engine.codes[message.robot] = game.before[message.robot]
    if (!message.ok) sound.play('fail')
  } else if (message.type === 'tried') {
    const better = record(daily, message)
    keep()
    pier?.hear(message, better)
  } else if (message.type === 'left') arrive(message.saved)
  else if (message.type === 'ready') {
    checkMail()
    game.coach.applied(game.here.world?.time ?? 0, game.here.running)
    if (game.going) landed(message.awayCoins)
    else if (message.awayCoins > 0) game.started ? tellBack(message.awayCoins) : showBack(message.awayCoins)
    else if (!game.started) welcome.awake('토리가 깨어났어요.')
  } else if (message.type === 'bought') bought(message.id)
  else if (message.type === 'passed') {
    if (game.kind.id === 'town') { passGoals(mail, message.ids, Date.now()); keep() }
    toasts.show(`해냈어요! ${message.ids.map((id) => words().goals[id].title).join(', ')}`, { kind: 'good', icon: 'up' })
    sound.play('goal')
    if (message.ids.some((id) => id !== 'first')) protect()
    if (message.ids.includes('first')) talk('firstHarvest', { must: true, mood: 'happy' })
    else talk('goal', { mood: 'happy' })
    view.celebrate()
  } else if (message.type === 'compared') compare(message)
  else if (message.type === 'rewarded') {
    const farm = game.kind.id === 'farm', ship = message.id?.startsWith('ship-')
    toasts.show(farm ? `선장이 ${count(message.amount)}코인과 깃발을 두고 갔어요.` : ship ? `${DAILY_TEXTS.sent} ${count(message.amount)}조개를 받았어요.` : `편지에 답했어요! 사례로 ${count(message.amount)}조개를 받았어요.`, { kind: 'good', icon: farm || ship ? 'boat' : 'letter', ...!farm && !ship && { action: { name: '내 실력', act: () => openSkillView() } } })
    sound.play('record')
    if (farm) talk('letterDone', { must: true, mood: 'happy' })
    else view.celebrate()
  } else if (message.type === 'woke') toasts.show(`쉬는 동안 ${count(message.coins)}${josa(game.kind.money, '을', '를')} 모았어요.`, { icon: money() })
}

const count = (value: number) => Math.round(value).toLocaleString('ko-KR')

function bought(id: string) {
  const { name, text, commands, group, friend: robot = 0 } = game.kind.upgrades.find((each) => each.id === id)!
  sound.play('buy')
  const said: ToriMoment = commands ? 'learned' : robot ? 'friend' : group === 'field' && game.kind.id === 'farm' ? 'expanded' : group === 'decor' ? 'decorated' : 'goal'
  // 등대가 켜지는 장면은 9초쯤이다. 그동안에는 아무것도 가리지 않는다.
  if (id === 'lighthouse') {
    sound.play('record')
    game.coach.applied(game.status?.time ?? 0, game.here.running)
    bubble.hide()
    setTimeout(() => talk('lighthouse', { must: true, mood: 'happy' }), 9500)
    return
  }
  if (id === 'belltower') {
    sound.play('bell')
    view.celebrate()
    return bubble.hide()
  }
  if (said !== 'goal' && !robot) talk(said, { must: true, mood: 'happy', name: robot ? game.kind.friends[robot] : `\`${commands?.[0]}()\`` })
  if (commands) {
    commands.forEach((each) => game.newCommands.add(each))
    toasts.show(`새 명령 \`${commands[0]}()\`를 배웠어요.`, { kind: 'good', icon: 'guide', action: { name: '쓰는 법', act: () => { guide.open(); guide.show(commands[0]) } } })
  } else if (robot) {
    // 오자마자 토리와 같은 코드로 일을 시작한다.
    game.here.drafts[robot] = game.here.running[0] ?? game.here.drafts[0]
    show(robot)
    apply()
    toasts.show(`${game.kind.friends[robot]}가 왔어요. 우선 토리와 같은 코드로 일해요. 탭을 눌러 따로 고칠 수 있어요.`, { kind: 'good', icon: robot === 2 ? 'nari' : 'bori', seconds: 10 })
  } else {
    toasts.show(`${name}! ${text}`, { kind: 'good', icon: ICONS[id] ?? (id as IconName) })
  }
}

function compare({ robot, before: old, after }: { robot: number; before: number; after: number }) {
  game.compared = { before: old, after, until: performance.now() + 20000 }
  if (after >= old * 1.3) {
    toasts.show(`새 코드가 더 잘해요! 분당 ${count(old)} → ${count(after)}`, { kind: 'record' })
    sound.play('record')
    view.celebrate()
    talk('faster', { must: true, mood: 'happy', robot, after: count(after) })
  } else if (after <= old * 0.8 && game.previous[robot]) {
    game.coach.tell('slower', game.status?.time ?? 0)
  }
}

/** 토리의 말. 자주 하면 성가시니 30초에 한 번쯤만 하고, 꼭 해야 할 말은 그 사이에도 한다. */
let spoke = -1e9
const turns: Partial<Record<ToriMoment, number>> = {}
function talk(moment: ToriMoment, { must = false, mood = 'calm' as ToriMood, robot = 0, ...values }: { must?: boolean; mood?: ToriMood; robot?: number } & Record<string, string | number | boolean> = {}) {
  if (!game.started || (!must && performance.now() - spoke < 30000)) return
  turns[moment] = (turns[moment] ?? -1) + 1
  speak(toriSays(moment, turns[moment], values as Record<string, string>), robot, mood)
}
function speak(words: string, robot = 0, mood: ToriMood = 'calm') {
  spoke = performance.now()
  // 얼굴 옆에 놓고, 코드 칸은 덮지 않는다.
  const spot = () => {
    const at = view.anchor(robot), code = panel.el.getBoundingClientRect()
    return at ? { ...at, top: goalBox.el.getBoundingClientRect().bottom, limit: code.bottom > at.y - 40 && code.top < at.y + 40 ? code.left : innerWidth } : undefined
  }
  bubble.say(words, { mood, at: spot() })
  // 토리가 걸어가면 말풍선도 따라간다.
  const mine = ++speaking
  const follow = () => {
    if (mine !== speaking || bubble.el.hidden) return
    const at = spot()
    if (at) bubble.move(at)
    requestAnimationFrame(follow)
  }
  follow()
}
let speaking = 0

let night = false
/** 막힌 곳이 있는지 보고, 있으면 토리가 말을 건다. */
function watch(events: IslandEvent[], next: Status) {
  next.robots.forEach(({ problem, working }, i) => {
    const key = problem ? `${problem.line} ${problem.message}` : ''
    if (key && key !== game.failures[i]) {
      game.coach.failed(problem!.line, next.time)
      if (problem!.line) talk(working === 'running' ? 'unreadable' : 'error', { must: true, mood: 'puzzled', robot: i, line: problem!.line })
    }
    game.failures[i] = key
  })
  const feast = next.farm?.feast
  if (feast?.kind !== game.guest) {
    game.guest = feast?.kind
    view.setGuest(game.guest ?? null)
    if (game.guest) {
      // 처음 두 번만 무슨 일인지 알림으로 적고, 그 뒤로는 토리의 말과 시세 표시로 알린다.
      if ((game.here.hints.guest = (game.here.hints.guest ?? 0) + 1) <= 2) toasts.show(`손님 배가 왔어요! ${Math.round(feast!.left / 1000)}초 동안 ${josa(cropName(game.guest), '을', '를')} 두 배 값에 사요.`, { kind: 'good', icon: 'boat', seconds: 8 })
      else talk('feast', { must: true, mood: 'happy', name: cropName(game.guest) })
      sound.play('letter')
    }
  }
  // 막힌 상황은 아직 첫 섬 것만 안다.
  if (next.farm) game.coach.hear(events, { ...next, ...next.farm }, game.size.width, game.size.height)
  else game.coach.hearTown(events, next)
  if (game.coach.tip !== game.tipShown) {
    game.tipShown = game.coach.tip
    game.tipSteps = 0
    if (game.tipShown && game.tipShown !== 'sameError') speak(words().situations[game.tipShown].say, 0, 'puzzled')
  }
  const dark = ((next.time / DAY + 0.3) % 1 + 0.25) % 1 < 0.5
  if (dark !== night) { night = dark; talk(dark ? 'night' : 'morning') }
}

const missed: Record<string, number> = {}

function note(events: IslandEvent[]) {
  for (const { at, type, robot, kind = '', lucky, lane, amount = 0 } of events) {
    // 없는 소포를 자꾸 들려고 하는 것은 기다리는 것으로 본다.
    if (robot !== undefined && !(type === 'fail' && ['gone', 'empty', 'calm'].includes(kind))) game.acted[robot] = at
    if (robot !== undefined && lane !== undefined) { drift(robot, lane, amount); if (amount) sound.play('harvest') }
    if (lucky) { sound.play('goal'); talk('lucky', { mood: 'happy', robot: robot ?? 0 }) }
    else if (type === 'harvest' || type === 'plant') sound.play(type)
    else if (type === 'give' || type === 'pick') sound.play(type === 'give' ? 'harvest' : 'plant')
    if (type === 'think' && !game.here.hints.think) { game.here.hints.think = 1; toasts.show(TOWN_FIRSTS.think, { icon: 'clock', seconds: 16 }) }
    if (type === 'tide' && (game.here.hints.tide = (game.here.hints.tide ?? 0) + 1) <= 2) toasts.show('물때가 바뀌었어요. 물에 잠긴 길은 헤엄쳐 가서 네 배 느려요.', { icon: 'boat', seconds: 8 })
    if (type === 'order') { sound.play('letter'); talk('letter', { must: true }) }
    // 되풀이하는 코드에서는 몇 초마다 생기니, 처음 두 번만 말하고 나머지는 도움말에 맡긴다.
    if (type === 'fail' && robot === game.tab && (missed[kind] ?? 0) < 2 && performance.now() - spoke > 8000) {
      missed[kind] = (missed[kind] ?? 0) + 1
      speak(words().fails[kind], robot, 'puzzled')
    }
  }
}

function changed(state: EngineState) {
  // 떠나다가 섬이 다시 켜졌으면 가던 길을 그만둔다. 파이썬을 처음부터 켤 때도 마지막 저장에서 이어진다.
  if (state === 'retrying' || state === 'restarting') game.going = null
  drawCode()
}
function stuck(robot: number) {
  game.going = null
  game.here.running[robot] = null
  game.sending = false
  toasts.show('한 줄에서 끝나지 않는 계산이 있어 섬을 다시 켰어요. 너무 큰 수를 쓰는 곳이 있는지 봐 주세요.', { kind: 'bad', seconds: 10 })
}
function broken(robot: number) {
  game.here.running[robot] = null
  game.sending = false
  toasts.show('이 코드에서 섬이 자꾸 꺼져서 코드를 잠시 뺐어요. 코드는 그대로 있으니 조금 바꿔서 다시 적용해 보세요.', { kind: 'bad', seconds: 12 })
}

// --- 섬 건너가기 ---------------------------------------------------------------

/** 배로 갈 수 있는 섬. 등대를 켠 뒤에 길이 열린다. */
function nextIsland() {
  const other = Object.values(ISLANDS).find((each) => each.id !== game.kind.id)
  // 첫 섬을 잃어 등대가 없어도, 가 본 섬에는 다시 갈 수 있다.
  return other && (game.kind.id !== 'farm' || game.status?.owned.includes('lighthouse') || store.islands[other.id]?.world) ? other : null
}

function travel() {
  const next = nextIsland()
  if (!next || game.going || game.sending || !engine.leave()) return
  game.going = next
  bubble.hide()
  guide.close()
  envelope.close()
  sound.play('letter')
  drawCode()
}

/** 떠난 섬의 마지막 모습을 남기고 새 섬을 편다. */
function arrive(saved: Saved) {
  if (!game.going) return
  game.here.world = saved
  keep()
  game.kind = game.going
  store.now = game.kind.id
  game.here = store.islands[game.kind.id] ??= emptyIsland(game.kind)
  const awayMs = game.here.world ? Math.max(0, Date.now() - game.here.at) : 0
  game.here.world ??= game.kind.create().save()
  Object.assign(game, freshIsland())
  river.set(null)
  view.setAway([])
  drawMoney()
  view.setGuest(null)
  view.visit(openIsland(game.here.world).state())
  shop.set([])
  shop.setTravel(null)
  hud.set({ names: game.kind.id === 'town' ? { rate: '분당 조개', prices: '소포' } : undefined, resources: [coin(game.here.world.coins)], perMinute: null, prices: [] })
  envelope.set(null)
  drawGoal()
  drawGuide()
  show(0)
  keep()
  engine.open(game.here.world, game.here.running, awayMs)
}

function landed(coins: number) {
  game.going = null
  toasts.show(coins > 0 ? `${game.kind.name}에 왔어요. 그동안 ${count(coins)}${josa(game.kind.money, '을', '를')} 모아 두었어요.` : `${game.kind.name}에 왔어요.`, { kind: 'good', icon: 'boat' })
  editor.focus()
}

// --- 저장과 시작 --------------------------------------------------------------

let warned = false
// 원래 저장을 따로 남기지 못했으면 덮어쓰지 않는다.
let closing = lost !== null && !(lost as { kept: boolean }).kept
function keep() {
  if (closing || save(store) || warned) return
  warned = true
  toasts.show('이 브라우저에는 저장할 수 없어요. 창을 닫으면 진행이 사라져요.', { kind: 'bad' })
}
/** 이 뒤로는 저장하지 않는다. */
const stopKeeping = () => { closing = true }

function enter() {
  if (!game.started) tellLost()
  game.started = true
  if (returning) protect()
  talk(returning ? 'back' : 'hello', { must: true, mood: 'happy' })
  editor.focus()
}

let asked = false
/** 오래 안 와도 브라우저가 진행을 지우지 않게 부탁한다. 묻는 창을 띄우는 브라우저도 있어 조금 논 뒤에 한 번만 한다. */
function protect() {
  if (asked) return
  asked = true
  void navigator.storage?.persist?.().catch(() => {})
}

function tellLost() {
  if (!lost) return
  const whose = lost.ids.length ? `${lost.ids.map((id) => ISLANDS[id].name).join(', ')}의 저장을 열지 못했어요.` : '저장을 열지 못했어요.'
  toasts.show(`${whose} ${lost.kept ? '원래 저장은 지우지 않고 따로 남겨 두었어요.' : '따로 남길 자리가 없어서, 원래 저장을 지키려고 이번에는 저장하지 않아요.'}`, { kind: 'bad', seconds: 60, action: { name: '파일로 내보내기', act: saveLost } })
}

function saveLost() {
  const texts = lostSaves()
  if (lost && !lost.kept) texts.push(lost.text)
  texts.forEach((text, i) => download(wrapLost(text), `toris-island-lost-${i + 1}.json`))
}

/** 진행을 파일로 내려받는다. 밖으로 보내는 것은 없다. */
function saveFile() {
  keep()
  download(pack(store), `toris-island-${new Date().toLocaleDateString('sv')}.json`)
}

function download(text: string, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}

let picked: ReturnType<typeof unpack> = null
async function lookFile(file: File) {
  picked = file.size > LARGEST ? null : unpack(await file.text())
  if (!picked) return null
  const coins = Object.entries(picked.islands).map(([id, each]) => `${ISLANDS[id].name} ${count(each.world?.coins ?? 0)}${ISLANDS[id].money}`)
  return `파일 속 진행: ${coins.join(', ')}.`
}

function useFile() {
  if (!picked || !save({ ...picked, settings: store.settings })) return false
  // 떠나면서 지금 진행으로 덮어쓰지 않게 한다.
  stopKeeping()
  location.reload()
  return true
}

function startOver() {
  if (!returning && !game.started) return enter()
  stopKeeping()
  clear()
  location.reload()
}

function showStart() {
  const farm = store.islands.farm.world as FarmSaved | null
  welcome.showStart({
    title: '토리의\n섬', line: '파이썬 몇 줄이면 토리가 쉬지 않고 일해요.',
    saved: !returning ? null : farm ? `${count(farm.coins)}코인, 밭 ${farm.field === 'start' ? '세 칸' : `${Math.sqrt(farm.plots.length)}×${Math.sqrt(farm.plots.length)}`}` : `${game.kind.name}에서 이어 해요`,
    loading: '토리를 깨우는 중이에요. 먼저 들어가도 돼요.'
  })
}

function awayText() {
  const minutes = Math.round(awayMs / 60000), hours = Math.floor(minutes / 60)
  if (hours >= 48) return `${Math.floor(hours / 24)}일`
  return minutes < 60 ? `${minutes}분` : `${hours}시간 ${minutes % 60}분`
}

const BACK_SECONDS = 12
/** 섬이 켜지기 전에 먼저 들어온 사람에게는 하던 일을 막지 않고 알림으로 전한다. */
function tellBack(coins: number) {
  toasts.show(`${awayText()} 만이에요. 그동안 ${count(coins)}${josa(game.kind.money, '을', '를')} 모아 두었어요.`, { kind: 'good', icon: money(), seconds: BACK_SECONDS })
  holdShip(BACK_SECONDS)
}

function showBack(coins: number) {
  welcome.showBack({
    away: awayText(), earned: [coin(coins)],
    notes: [`자리를 비우면 절반 빠르기로, 길어도 ${AWAY.limit / 60000}분만큼만 모아요.`]
  })
}

Object.assign(act, {
  apply, stop, revert, show, hint, tip: nextTip, travel, pier: () => openPier(), letter: openNews, later: putOff, skill: openSkillView, exam: (what) => void openMockExam(what),
  enter, startOver, keep, forget, saveFile, saveLost, lookFile, useFile
} satisfies typeof act)
editor.onApply = apply
editor.onChange = typed
view.setPurse(() => hud.coinAt())
view.onLand(landCoin)
// 길을 외워 적을 때 칸의 번호를 알 수 있게 한다.
view.onPick((x, y) => { if (game.kind.id === 'town') toasts.show(`이 칸은 (${x}, ${y})이에요.`, { seconds: 4 }) })
letter.onDraft = (code) => { store.letter = code }
letter.onPass = () => engine.tell({ type: 'order-done' })
engine.onMessage = hear
engine.onState = changed
engine.onStuck = stuck
engine.onBroken = broken
engine.onLost = lostTry
setInterval(keep, 5000)
addEventListener('pagehide', keep)

// 두 탭이 서로의 저장을 덮어쓰지 않게, 나중에 연 탭만 섬을 맡는다.
navigator.locks?.request('living-island', { steal: true }, () => new Promise(() => {})).catch(() => {
  stopKeeping()
  engine.close()
  toasts.show('다른 탭에서 섬을 열어서 여기서는 멈췄어요.', { kind: 'bad', seconds: 1e6, action: { name: '여기서 하기', act: () => location.reload() } })
})

/** 날아가는 돈도 이 섬의 것으로 그린다. */
function drawMoney() { view.setCoin(game.kind.id === 'town' ? icon('shell', 22).outerHTML : null) }

const awayMs = returning ? Math.max(0, Date.now() - game.here.at) : 0
settings.set(store.settings)
shop.set([])
hud.set({ resources: [coin(game.here.world?.coins ?? 0)], perMinute: null, ...game.kind.id === 'town' ? { names: { rate: '분당 조개', prices: '소포' }, prices: [] } : { prices: [{ icon: 'berry' as const, name: CROPS.berry.name, price: CROPS.berry.value }] } })
drawMoney()
envelope.set(null)
drawGoal()
drawGuide()
show(0)
// 파이썬을 켜는 동안에도 섬은 보이게 한다.
view.setState(openIsland(game.here.world).state())
showStart()
layout.onClear((clear) => view.setInsets(clear))
void isolate().then(() => engine.start(game.here.world, game.here.running, awayMs))

// 그림이 느린 PC에서는 덜 그린다.
setTimeout(() => { if (!document.hidden && (view.stats().fps ?? 60) < 30) view.setQuality('low') }, 8000)
if (location.hash === '#stats') Object.assign(window, { view })
if (import.meta.env.PROD && 'serviceWorker' in navigator) void again(() => navigator.serviceWorker.register('./sw.js')).catch(() => {})
