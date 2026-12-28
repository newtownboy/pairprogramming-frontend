// 공방에 놓인 업그레이드
import { josa } from '../../engine/josa.ts'
import { wanted } from '../../engine/wanted.ts'
import type { Status } from '../messages.ts'
import type { IconName } from '../ui/index.ts'
import { game, nextIsland } from './game.ts'
import { shop } from './screen.ts'
import { money } from './money.ts'

export const ICONS: Record<string, IconName> = {
  legs1: 'fast', legs2: 'fast', hands1: 'hands', hands2: 'hands', flowers: 'decor', field2: 'field', field3: 'field', field4: 'field', robot2: 'bori', robot3: 'nari',
  town2: 'field', town3: 'field', map: 'guide', shoes: 'fast', bag: 'letter', postbox: 'letter', flowerbridge: 'decor', vane: 'vane', raft: 'boat', belltower: 'bell'
}

const TONES = { command: 'sea', field: 'soil', robot: 'sea', crop: 'leaf', decor: 'leaf', dream: 'coral' } as const

/** 목표에 필요한 물건이 아직 가게에 없으면, 이것을 사야 나온다고 알린다. */
function wantedText(id: string, needed: ReturnType<typeof wanted>) {
  const later = needed.find(({ item, target }) => item.id === id && target.id !== id)
  return later && `이것을 사면 목표에 필요한 ${josa(`"${later.target.name}"`, '이', '가')} 나와요.`
}

export function drawShop(next: Status) {
  const needed = wanted(game.kind, next.owned, next.goal)
  shop.set(next.shop.map(({ id, name, text, cost, group }) => ({
    id, name, effect: wantedText(id, needed) ?? text, wanted: needed.some((each) => each.item.id === id), icon: ICONS[id] ?? (id as IconName), tone: TONES[group], price: [{ icon: money(), name: game.kind.money, need: cost, have: next.coins }]
  })))
  shop.setTravel(nextIsland()?.name ?? null)
}
