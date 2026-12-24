import { GOALS } from '../engine/goals.ts'
import { josa } from '../engine/josa.ts'
import { AWAY, CROPS, DAY, ROBOTS, UPGRADES, type Kind } from '../engine/numbers.ts'
import { World } from '../engine/world.ts'
import { Coach } from './coach.ts'
import { GOAL_TEXTS, GUIDE, hintSteps, SITUATIONS, SYNTAX, toriSays, type Entry, type Hint, type ToriMoment } from './content/index.ts'
import { Editor } from './editor.ts'
import { Engine, type EngineState } from './engine.ts'
import { cropName, opened } from './guide.ts'
import { Letter } from './letter.ts'
import type { FromWorker, Status } from './messages.ts'
import type { IslandEvent } from './shared/island.ts'
import { createSound } from './sound/index.ts'
import { clear, load, save } from './store.ts'
import {
  createBubble, createCodePanel, createGoal, createGuide, createHud, createLayout, createLetter, createSettings, createShop, createToasts, createWelcome,
  type CodeState, type IconName, type ToriMood
} from './ui/index.ts'
import { createIslandView } from './view/index.ts'
import './play.css'

const store = load()
/** 한 번이라도 거둔 섬이 있어야 다시 온 사람이다. */
const returning = Boolean(store.world?.counts?.harvests)
if (!returning) Object.assign(store, { world: null, running: [], drafts: ['harvest()\n'], hints: {}, stopped: [] })

const view = createIslandView(document.getElementById('island')!)
const sound = createSound(store.settings.volume)
const hud = createHud({ revert })
const goalBox = createGoal({ hint, tip() { tipSteps++; drawGoal() } })
const coach = new Coach()
const shop = createShop({ buy: (id) => engine.tell({ type: 'buy', id }) })
const panel = createCodePanel({ apply, stop, revert, tab: (id) => show(Number(id)), jump: () => editor.focus(), guide: () => guide.open(), settings: () => settings.open() })
const guide = createGuide({ insert(code) { editor.value = code; guide.close(); editor.focus() } })
const envelope = createLetter({ accept: openLetter, later: () => envelope.close() })
const bubble = createBubble()
const welcome = createWelcome({ motion: () => { store.settings.motion = 'full'; settings.set(store.settings); keep() }, start: enter, fresh: startOver, back: enter })
const settings = createSettings({ change(value) { store.settings = value; sound.setVolume(value.volume); keep() }, tryVolume: () => sound.play('harvest'), reset: startOver })
const toasts = createToasts()
const layout = createLayout({
  hud: hud.el, goal: goalBox.el, shop: shop.el, code: panel.el, guide: guide.el, letter: envelope.el, envelope: envelope.notice,
  bubble: bubble.el, welcome: welcome.el, settings: settings.el, toasts: toasts.el
})
document.body.append(layout.el)
panel.editor.classList.add('editor')

const editor = new Editor(panel.editor, '토리에게 줄 코드 쪽지')
const letter = new Letter(store.letter)
const engine = new Engine(() => new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' }))

let tab = 0
let status: Status | null = null
let started = false
let ownedShown = ''
let problemShown = ''
let compared: { before: number; after: number | null; until: number } | null = null
let history: { value: number; applied?: boolean }[] = []
let nextPoint = 0
let flagged = false
let sending = false
let tipSteps = 0
let tipShown: string | null = null
const newCommands = new Set<string>()
/** 지금 코드 바로 전에 잘 돌던 코드 */
const previous: (string | null)[] = []
/** 방금 적용하기 전에 돌던 코드 */
const before: (string | null)[] = []

// --- 코드 -----------------------------------------------------------------

function show(robot: number) {
  tab = robot
  store.drafts[robot] ??= store.running[0] ?? store.drafts[0]
  editor.value = store.drafts[robot]
  problemShown = ''
  drawCode()
}

function apply() {
  const code = editor.value
  if (engine.state !== 'ready') {
    // 아직 깨우는 중이면 깨어나자마자 이 코드로 시작한다.
    store.running[tab] = engine.codes[tab] = code
    drawCode()
    return
  }
  before[tab] = store.running[tab] ?? null
  if (before[tab] && before[tab] !== code) previous[tab] = before[tab]
  store.running[tab] = code
  engine.apply(tab, code)
  compared = null
  flagged = sending = true
  problemShown = ''
  sound.play('apply')
  tipSteps = 0
  drawCode()
  keep()
}

function stop() {
  store.running[tab] = null
  engine.stop(tab)
}

function revert() {
  if (!previous[tab]) return
  editor.value = previous[tab]!
  apply()
}

editor.onApply = apply
editor.onChange = (code) => {
  store.drafts[tab] = code
  editor.showLine(null)
  drawCode()
}

const WAITING: Record<EngineState, string> = {
  loading: '토리를 깨우고 있어요', ready: '', restarting: '섬을 다시 켜고 있어요. 진행은 그대로예요', retrying: '연결을 다시 해 보고 있어요. 진행은 그대로예요', unsupported: '이 브라우저에서는 섬을 켤 수 없어요. 크롬이나 엣지 최신 버전으로 열어 주세요'
}

function drawCode() {
  const robots = status?.robots ?? [{ name: ROBOTS[0], working: 'empty' as const, problem: null, line: null, output: [] }]
  const { name, working, line, output, ...rest } = robots[tab] ?? robots[0]
  // 지난번에 멈춘 이유는 코드를 고치거나 다시 넣을 때까지 보여 준다.
  const last = working === 'empty' ? store.stopped[tab] : null
  const problem = rest.problem ?? (last?.code === store.drafts[tab] ? last.problem : null)
  const clean = store.drafts[tab] === store.running[tab]
  const live = engine.state === 'ready'
  editor.showLine(live && clean && working === 'running' ? line : null)
  const key = JSON.stringify([tab, problem])
  if (key !== problemShown) {
    problemShown = key
    editor.showProblem(problem)
  }
  // 깨우는 중에도 적용을 눌러 예약할 수 있어야 한다.
  let state: CodeState = !live ? (engine.state === 'loading' && !clean ? 'edited' : 'loading') : sending ? 'sending' : problem ? 'stopped' : clean && working === 'running' ? 'same' : 'edited'
  let message: string | undefined
  if (!live) message = store.running[tab] && clean && engine.state === 'loading' ? '깨어나면 바로 시작해요' : WAITING[engine.state]
  else if (problem) message = working === 'running' ? `고칠 때까지 ${name}는 이전 코드로 일해요` : `${name}가 멈춰서 기다려요`
  else if (clean && working === 'done') message = `${name}가 코드를 끝까지 하고 쉬고 있어요`
  else if (working !== 'running') message = '적용을 누르면 시작해요'
  else if (clean) message = `${name}가 이 코드로 일하고 있어요`
  if (engine.state === 'unsupported') state = 'stopped'
  panel.set({
    tabs: robots.map((each, i) => ({ id: String(i), name: each.name, edited: store.running[i] != null && store.drafts[i] !== store.running[i] })),
    active: String(tab), state, message, error: problem && { line: problem.line, text: problem.message },
    output: output.slice(-12).join('\n'), canStop: live && working === 'running', canRevert: Boolean(previous[tab]) && previous[tab] !== editor.value
  })
}

// --- 섬 형편 ----------------------------------------------------------------

const coin = (amount: number) => ({ icon: 'coin' as const, name: '코인', amount })

/** 거뒀지만 아직 위쪽 숫자로 날아가는 중인 코인 */
let flying = 0
function drawHud(next: Status) {
  hud.set({
    resources: [coin(Math.max(0, next.coins - flying))], perMinute: next.rate || null, resting: !next.robots.some((each) => each.working === 'running'), history, compare: compared && { before: compared.before, after: compared.after },
    prices: Object.keys(next.prices).map((kind) => ({
      icon: kind as Kind, name: cropName(kind), price: next.prices[kind], low: next.prices[kind] < next.fullPrices[kind] * 0.6,
      high: next.feast?.kind === kind ? { left: Math.ceil(next.feast.left / 1000) } : undefined,
      hint: `코드에서는 "${kind}". 많이 팔면 값이 떨어지고, 쉬면 돌아와요.`
    }))
  })
}
// 코인 그림이 닿을 때 숫자를 올린다.
view.setPurse(() => hud.coinAt())
view.onLand((amount) => {
  flying = Math.max(0, flying - amount)
  if (status) drawHud(status)
  hud.land()
})

function draw(next: Status) {
  status = next
  next.robots.forEach(({ working, problem }, i) => {
    // 다 끝났거나 오류로 멈춘 코드는 다시 왔을 때 저절로 돌리지 않는다.
    if (!sending && working !== 'empty') store.stopped[i] = working === 'error' && problem ? { code: engine.codes[i] ?? store.stopped[i]?.code ?? store.drafts[i], problem } : null
    if (!sending && (working === 'done' || working === 'error')) store.running[i] = engine.codes[i] = working === 'done' ? store.running[i] : null
  })
  if (compared && performance.now() > compared.until) compared = null
  if (next.time >= nextPoint) {
    nextPoint = next.time + 10000
    history = [...history.slice(-29), { value: next.rate, applied: flagged }]
    flagged = false
  }
  drawHud(next)
  shop.set(next.shop.map(({ id, name, text, cost, group }) => ({
    id, name, effect: text, icon: ICONS[id] ?? (id as IconName), tone: TONES[group], price: [{ icon: 'coin', name: '코인', need: cost, have: next.coins }]
  })))
  drawGoal()
  const owned = next.owned.join()
  if (owned !== ownedShown) {
    ownedShown = owned
    editor.owned = next.owned
    drawGuide()
  }
  envelope.set(next.order !== 'here' ? null : {
    from: '급한 주문 배의 선장', title: '쿠폰 정산이 급해요', state: 'reading', reward: [coin(next.orderReward)],
    body: '손님이 몰려서 할인한 금액을 셀 수가 없어요. 함수 하나만 짜 주면 사례하고, 섬에 걸 깃발도 줄게요.\n\n안 해도 손해는 없어요. 섬은 그동안에도 계속 일해요.'
  })
  drawCode()
}

const ICONS: Record<string, IconName> = {
  legs1: 'fast', legs2: 'fast', hands1: 'hands', hands2: 'hands', flowers: 'decor', field2: 'field', field3: 'field', field4: 'field', robot2: 'bori', robot3: 'nari'
}
const TONES = { command: 'sea', field: 'soil', robot: 'sea', crop: 'leaf', decor: 'leaf', dream: 'coral' } as const

function drawGoal() {
  const goal = GOALS[status?.goal ?? store.world?.goal ?? 0]
  const tip = drawTip()
  if (!goal) return goalBox.set({ tip, title: '다음 섬이 보여요', detail: '바다 건너에 바위로 길이 막힌 섬이 있어요. 거기서는 토리가 스스로 길을 찾아야 해요. 아직 만들고 있어요.' })
  const { title, text, hint } = GOAL_TEXTS[goal.id]
  const hints = steps(hint)
  const seen = store.hints[goal.id] ?? 0
  goalBox.set({ title, detail: text, hints: hints.slice(0, seen), moreHints: seen < hints.length, tip,
    progress: status?.progress ? { now: status.progress[0], need: status.progress[1] } : undefined })
}

/** 여러 줄 코드는 코드 덩어리로 보이게 백틱으로 감싼다. */
const steps = (hint: Hint) => hintSteps(hint).map((each) => each === hint.example ? `\`${each}\`` : each)

function drawTip() {
  if (!coach.tip) return undefined
  const { say, hint } = SITUATIONS[coach.tip]
  const all = steps(hint)
  return { say, steps: all.slice(0, tipSteps), more: tipSteps < all.length }
}

function hint() {
  const goal = GOALS[status?.goal ?? store.world?.goal ?? 0]
  if (!goal) return
  store.hints[goal.id] = (store.hints[goal.id] ?? 0) + 1
  drawGoal()
  keep()
}

const GROUPS: Record<Entry['kind'], string> = { function: '토리에게 시키는 말', variable: '섬이 알려 주는 값', syntax: '파이썬 문법' }

function drawGuide() {
  const owned = status?.owned ?? store.world?.owned ?? []
  guide.set([...GUIDE, ...SYNTAX].map((each) => ({
    id: each.name, group: GROUPS[each.kind], name: each.call, what: `${each.text} ${each.when}\n${each.more}`, example: each.example,
    isNew: newCommands.has(each.name), locked: opened(each, owned) ? undefined : `공방에서 ${josa(`"${UPGRADES.find((up) => up.id === each.needs)!.name}"`, '을', '를')} 사면 열려요.`
  })))
}

function openLetter() {
  envelope.close()
  document.body.append(letter.el)
  letter.open()
}
letter.onDraft = (code) => { store.letter = code }
letter.onPass = () => engine.tell({ type: 'order-done' })

// --- 섬에서 온 소식 -----------------------------------------------------------

function hear(message: FromWorker) {
  if (message.type === 'beat') {
    if (message.state) view.setState(message.state)
    if (message.events.length) {
      for (const { type, amount = 0 } of message.events) if (type === 'harvest') flying += amount
      view.play(message.events)
      note(message.events)
    }
    if (message.saved) store.world = message.saved
    if (message.state) size = message.state
    watch(message.events, message.status)
    draw(message.status)
  } else if (message.type === 'applied') {
    sending = false
    coach.applied(status?.time ?? 0, store.running)
    if (message.ok) { talk('applied'); view.read(message.robot) }
    if (!message.ok) store.running[message.robot] = engine.codes[message.robot] = before[message.robot]
    if (!message.ok) sound.play('fail')
  } else if (message.type === 'ready') {
    coach.applied(store.world?.time ?? 0, store.running)
    if (!started) message.awayCoins > 0 ? showBack(message.awayCoins) : showStart()
  } else if (message.type === 'bought') bought(message.id)
  else if (message.type === 'passed') {
    toasts.show(`해냈어요! ${message.ids.map((id) => GOAL_TEXTS[id].title).join(', ')}`, { kind: 'good', icon: 'up' })
    sound.play('goal')
    if (message.ids.includes('first')) talk('firstHarvest', { must: true, mood: 'happy' })
    else talk('goal', { mood: 'happy' })
    view.celebrate()
  } else if (message.type === 'compared') compare(message)
  else if (message.type === 'rewarded') {
    toasts.show(`선장이 ${count(message.amount)}코인과 깃발을 두고 갔어요.`, { kind: 'good', icon: 'boat' })
    sound.play('record')
    talk('letterDone', { must: true, mood: 'happy' })
  } else if (message.type === 'woke') toasts.show(`쉬는 동안 ${count(message.coins)}코인을 모았어요.`, { icon: 'coin' })
}

const count = (value: number) => Math.round(value).toLocaleString('ko-KR')

function bought(id: string) {
  const { name, text, commands, group } = UPGRADES.find((each) => each.id === id)!
  sound.play('buy')
  const robot = id === 'robot2' ? 1 : id === 'robot3' ? 2 : 0
  const said: ToriMoment = commands ? 'learned' : robot ? 'friend' : group === 'field' ? 'expanded' : group === 'decor' ? 'decorated' : 'goal'
  // 등대가 켜지는 장면은 9초쯤이다. 그동안에는 아무것도 가리지 않는다.
  if (id === 'lighthouse') {
    sound.play('record')
    coach.applied(status?.time ?? 0, store.running)
    bubble.hide()
    setTimeout(() => talk('lighthouse', { must: true, mood: 'happy' }), 9500)
    return
  }
  if (said !== 'goal' && !robot) talk(said, { must: true, mood: 'happy', name: robot ? ROBOTS[robot] : `\`${commands?.[0]}()\`` })
  if (commands) {
    commands.forEach((each) => newCommands.add(each))
    toasts.show(`새 명령 \`${commands[0]}()\`를 배웠어요.`, { kind: 'good', icon: 'guide', action: { name: '쓰는 법', act: () => { guide.open(); guide.show(commands[0]) } } })
  } else if (robot) {
    // 오자마자 토리와 같은 코드로 일을 시작한다.
    store.drafts[robot] = store.running[0] ?? store.drafts[0]
    show(robot)
    apply()
    toasts.show(`${ROBOTS[robot]}가 왔어요. 우선 토리와 같은 코드로 일해요. 탭을 눌러 따로 고칠 수 있어요.`, { kind: 'good', icon: robot === 2 ? 'nari' : 'bori', seconds: 10 })
  } else {
    toasts.show(`${name}! ${text}`, { kind: 'good', icon: ICONS[id] ?? (id as IconName) })
  }
}

function compare({ robot, before: old, after }: { robot: number; before: number; after: number }) {
  compared = { before: old, after, until: performance.now() + 20000 }
  if (after >= old * 1.3) {
    toasts.show(`새 코드가 더 잘해요! 분당 ${count(old)} → ${count(after)}`, { kind: 'record' })
    sound.play('record')
    view.celebrate()
    talk('faster', { must: true, mood: 'happy', robot, after: count(after) })
  } else if (after <= old * 0.8 && previous[robot]) {
    coach.tell('slower', status?.time ?? 0)
  }
}

/** 토리의 말. 자주 하면 성가시니 30초에 한 번쯤만 하고, 꼭 해야 할 말은 그 사이에도 한다. */
let spoke = -1e9
const turns: Partial<Record<ToriMoment, number>> = {}
function talk(moment: ToriMoment, { must = false, mood = 'calm' as ToriMood, robot = 0, ...values }: { must?: boolean; mood?: ToriMood; robot?: number } & Record<string, string | number | boolean> = {}) {
  if (!started || (!must && performance.now() - spoke < 30000)) return
  turns[moment] = (turns[moment] ?? -1) + 1
  speak(toriSays(moment, turns[moment], values as Record<string, string>), robot, mood)
}
function speak(words: string, robot = 0, mood: ToriMood = 'calm') {
  spoke = performance.now()
  // 얼굴 옆에 놓고, 코드 칸은 덮지 않는다.
  const spot = () => {
    const at = view.anchor(robot), code = panel.el.getBoundingClientRect()
    return at ? { ...at, limit: code.bottom > at.y - 40 && code.top < at.y + 40 ? code.left : innerWidth } : undefined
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

let size = { width: 0, height: 0 }
const failures: string[] = []
let night = false
let guest: string | undefined
/** 막힌 곳이 있는지 보고, 있으면 토리가 말을 건다. */
function watch(events: IslandEvent[], next: Status) {
  next.robots.forEach(({ problem, working }, i) => {
    const key = problem ? `${problem.line} ${problem.message}` : ''
    if (key && key !== failures[i]) {
      coach.failed(problem!.line, next.time)
      if (problem!.line) talk(working === 'running' ? 'unreadable' : 'error', { must: true, mood: 'puzzled', robot: i, line: problem!.line })
    }
    failures[i] = key
  })
  if (next.feast?.kind !== guest) {
    guest = next.feast?.kind
    view.setGuest(guest ?? null)
    if (guest) {
      // 처음 두 번만 무슨 일인지 알림으로 적고, 그 뒤로는 토리의 말과 시세 표시로 알린다.
      if ((store.hints.guest = (store.hints.guest ?? 0) + 1) <= 2) toasts.show(`손님 배가 왔어요! ${Math.round(next.feast!.left / 1000)}초 동안 ${josa(cropName(guest), '을', '를')} 두 배 값에 사요.`, { kind: 'good', icon: 'boat', seconds: 8 })
      else talk('feast', { must: true, mood: 'happy', name: cropName(guest) })
      sound.play('letter')
    }
  }
  coach.hear(events, next, size.width, size.height)
  if (coach.tip !== tipShown) {
    tipShown = coach.tip
    tipSteps = 0
    if (tipShown && tipShown !== 'sameError') speak(SITUATIONS[tipShown].say, 0, 'puzzled')
  }
  const dark = ((next.time / DAY + 0.3) % 1 + 0.25) % 1 < 0.5
  if (dark !== night) { night = dark; talk(dark ? 'night' : 'morning') }
}

const missed: Record<string, number> = {}

function note(events: IslandEvent[]) {
  for (const { type, robot, kind = '', lucky } of events) {
    if (lucky) { sound.play('goal'); talk('lucky', { mood: 'happy', robot: robot ?? 0 }) }
    else if (type === 'harvest' || type === 'plant') sound.play(type)
    if (type === 'order') { sound.play('letter'); talk('letter', { must: true }) }
    // 되풀이하는 코드에서는 몇 초마다 생기니, 처음 두 번만 말하고 나머지는 도움말에 맡긴다.
    if (type === 'fail' && robot === tab && (missed[kind] ?? 0) < 2 && performance.now() - spoke > 8000) {
      missed[kind] = (missed[kind] ?? 0) + 1
      speak(SITUATIONS[kind].say, robot, 'puzzled')
    }
  }
}

engine.onState = drawCode
engine.onStuck = (robot) => {
  store.running[robot] = null
  sending = false
  toasts.show('한 줄에서 끝나지 않는 계산이 있어 섬을 다시 켰어요. 너무 큰 수를 쓰는 곳이 있는지 봐 주세요.', { kind: 'bad', seconds: 10 })
}
engine.onBroken = (robot) => {
  store.running[robot] = null
  sending = false
  toasts.show('이 코드에서 섬이 자꾸 꺼져서 코드를 잠시 뺐어요. 코드는 그대로 있으니 조금 바꿔서 다시 적용해 보세요.', { kind: 'bad', seconds: 12 })
}
engine.onMessage = hear

// --- 저장과 시작 --------------------------------------------------------------

let warned = false
let closing = false
function keep() {
  if (closing || save(store) || warned) return
  warned = true
  toasts.show('이 브라우저에는 저장할 수 없어요. 창을 닫으면 진행이 사라져요.', { kind: 'bad' })
}
setInterval(keep, 5000)
addEventListener('pagehide', keep)

function enter() {
  started = true
  talk(returning ? 'back' : 'hello', { must: true, mood: 'happy' })
  editor.focus()
}

function startOver() {
  if (!returning && !started) return enter()
  closing = true
  clear()
  location.reload()
}

function showStart() {
  welcome.showStart({
    title: '토리의\n섬', line: '파이썬 몇 줄이면 토리가 쉬지 않고 일해요.',
    saved: returning ? `${count(store.world!.coins)}코인, 밭 ${store.world!.field === 'start' ? '세 칸' : `${Math.sqrt(store.world!.plots.length)}×${Math.sqrt(store.world!.plots.length)}`}` : null,
    loading: engine.state === 'ready' ? null : '토리를 깨우는 중이에요. 먼저 들어가도 돼요.'
  })
}

function showBack(coins: number) {
  const minutes = Math.round((Date.now() - store.at) / 60000)
  welcome.showBack({
    away: minutes < 60 ? `${minutes}분` : `${Math.floor(minutes / 60)}시간 ${minutes % 60}분`, earned: [coin(coins)],
    notes: [`자리를 비우면 절반 빠르기로, 길어도 ${AWAY.limit / 60000}분만큼만 모아요.`]
  })
}

// 두 탭이 서로의 저장을 덮어쓰지 않게, 나중에 연 탭만 섬을 맡는다.
navigator.locks?.request('living-island', { steal: true }, () => new Promise(() => {})).catch(() => {
  closing = true
  engine.close()
  toasts.show('다른 탭에서 섬을 열어서 여기서는 멈췄어요.', { kind: 'bad', seconds: 1e6, action: { name: '여기서 하기', act: () => location.reload() } })
})

/** 파이썬을 켜는 동안에도 섬은 보이게 한다. */
function firstLook() {
  try { return (store.world ? World.load(store.world) : new World()).state() } catch { return new World().state() }
}

const awayMs = returning ? Math.max(0, Date.now() - store.at) : 0
settings.set(store.settings)
shop.set([])
hud.set({ resources: [coin(store.world?.coins ?? 0)], perMinute: null, prices: [{ icon: 'berry', name: CROPS.berry.name, price: CROPS.berry.value }] })
envelope.set(null)
drawGoal()
drawGuide()
show(0)
view.setState(firstLook())
showStart()
layout.onClear((clear) => view.setInsets(clear))
engine.start(store.world, store.running, awayMs)

// 그림이 느린 PC에서는 덜 그린다.
setTimeout(() => { if (!document.hidden && (view.stats().fps ?? 60) < 30) view.setQuality('low') }, 8000)
if (location.hash === '#stats') Object.assign(window, { view })
if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js').catch(() => {})
