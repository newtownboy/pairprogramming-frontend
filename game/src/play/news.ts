// 섬이 도는 Worker에서 온 소식을 맡을 곳으로 나눈다.
import { josa } from '../../engine/josa.ts'
import { DAILY_TEXTS, type ToriMoment } from '../content/index.ts'
import type { EngineState } from '../engine.ts'
import { passGoals } from '../mail.ts'
import type { FromWorker } from '../messages.ts'
import { record } from '../pier.ts'
import type { IconName } from '../ui/index.ts'
import { store, mail, daily, game, words, engine } from './game.ts'
import { view, sound, guide, bubble, welcome, toasts } from './screen.ts'
import { keep, protect } from './keep.ts'
import { money, count } from './money.ts'
import { pier } from './pier.ts'
import { show, apply, drawCode } from './code.ts'
import { talk } from './talk.ts'
import { watch, note } from './notice.ts'
import { checkMail } from './letters.ts'
import { openSkillView } from './exam.ts'
import { arrive, landed } from './travel.ts'
import { tellBack, showBack } from './welcome.ts'
import { ICONS } from './shop.ts'
import { draw } from './draw.ts'

export function hear(message: FromWorker) {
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

export function changed(state: EngineState) {
  // 떠나다가 섬이 다시 켜졌으면 가던 길을 그만둔다. 파이썬을 처음부터 켤 때도 마지막 저장에서 이어진다.
  if (state === 'retrying' || state === 'restarting') game.going = null
  drawCode()
}

export function stuck(robot: number) {
  game.going = null
  game.here.running[robot] = null
  game.sending = false
  toasts.show('한 줄에서 끝나지 않는 계산이 있어 섬을 다시 켰어요. 너무 큰 수를 쓰는 곳이 있는지 봐 주세요.', { kind: 'bad', seconds: 10 })
}

export function broken(robot: number) {
  game.here.running[robot] = null
  game.sending = false
  toasts.show('이 코드에서 섬이 자꾸 꺼져서 코드를 잠시 뺐어요. 코드는 그대로 있으니 조금 바꿔서 다시 적용해 보세요.', { kind: 'bad', seconds: 12 })
}
