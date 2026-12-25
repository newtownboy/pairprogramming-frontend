import { openIsland } from '../engine/islands.ts'
import { josa } from '../engine/josa.ts'
import { CROPS } from '../engine/numbers.ts'
import { again } from './again.ts'
import { DAILY_TEXTS, type ToriMoment } from './content/index.ts'
import type { EngineState } from './engine.ts'
import { isolate } from './isolate.ts'
import { wanted } from '../engine/wanted.ts'
import { passGoals } from './mail.ts'
import type { FromWorker, Status } from './messages.ts'
import { record } from './pier.ts'
import type { IconName } from './ui/index.ts'
import { store, mail, daily, game, words, engine, nextIsland } from './play/game.ts'
import { act, view, sound, hud, shop, guide, envelope, bubble, welcome, settings, toasts, layout, editor } from './play/screen.ts'
import { keep, stopKeeping, protect } from './play/keep.ts'
import { money, coin, count, drawMoney } from './play/money.ts'
import { pier, drawPier, openPier, lostTry } from './play/pier.ts'
import { drawRiver } from './play/ride.ts'
import { homes, drawHud, landCoin } from './play/top.ts'
import { show, apply, stop, revert, typed, drawCode } from './play/code.ts'
import { drawGoal, nextTip, hint } from './play/goal.ts'
import { drawGuide } from './play/guide.ts'
import { talk } from './play/talk.ts'
import { watch, note } from './play/notice.ts'
import { letter, drawMail, putOff, openNews, checkMail } from './play/letters.ts'
import { openSkillView, forget, openMockExam } from './play/exam.ts'
import { saveLost, saveFile, lookFile, useFile } from './play/files.ts'
import { travel, arrive, landed } from './play/travel.ts'
import { enter, startOver, showStart, tellBack, showBack, awayMs } from './play/welcome.ts'
import './play.css'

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
