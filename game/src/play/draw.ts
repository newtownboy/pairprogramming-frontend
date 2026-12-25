// 섬의 형편이 올 때마다 화면을 다시 그린다.
import { josa } from '../../engine/josa.ts'
import { wanted } from '../../engine/wanted.ts'
import type { Status } from '../messages.ts'
import type { IconName } from '../ui/index.ts'
import { game, words, engine, nextIsland } from './game.ts'
import { shop, envelope, editor } from './screen.ts'
import { money, coin } from './money.ts'
import { drawPier } from './pier.ts'
import { drawRiver } from './ride.ts'
import { homes, drawHud } from './top.ts'
import { drawCode } from './code.ts'
import { drawGoal } from './goal.ts'
import { drawGuide } from './guide.ts'
import { drawMail } from './letters.ts'

/** 목표에 필요한 물건이 아직 가게에 없으면, 이것을 사야 나온다고 알린다. */
function wantedText(id: string, needed: ReturnType<typeof wanted>) {
  const later = needed.find(({ item, target }) => item.id === id && target.id !== id)
  return later && `이것을 사면 목표에 필요한 ${josa(`"${later.target.name}"`, '이', '가')} 나와요.`
}

export function draw(next: Status) {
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

export const ICONS: Record<string, IconName> = {
  legs1: 'fast', legs2: 'fast', hands1: 'hands', hands2: 'hands', flowers: 'decor', field2: 'field', field3: 'field', field4: 'field', robot2: 'bori', robot3: 'nari',
  town2: 'field', town3: 'field', map: 'guide', shoes: 'fast', bag: 'letter', postbox: 'letter', flowerbridge: 'decor', vane: 'vane', raft: 'boat', belltower: 'bell'
}

const TONES = { command: 'sea', field: 'soil', robot: 'sea', crop: 'leaf', decor: 'leaf', dream: 'coral' } as const
