// 섬 건너가기
import type { Saved } from '../../engine/island.ts'
import { openIsland } from '../../engine/islands.ts'
import { josa } from '../../engine/josa.ts'
import { emptyIsland } from '../store.ts'
import { store, freshIsland, game, engine, nextIsland } from './game.ts'
import { view, sound, hud, shop, guide, envelope, bubble, river, toasts, editor } from './screen.ts'
import { keep } from './keep.ts'
import { coin, count, drawMoney } from './money.ts'
import { show, drawCode } from './code.ts'
import { drawGoal } from './goal.ts'
import { drawGuide } from './guide.ts'

export function travel() {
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
export function arrive(saved: Saved) {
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

export function landed(coins: number) {
  game.going = null
  toasts.show(coins > 0 ? `${game.kind.name}에 왔어요. 그동안 ${count(coins)}${josa(game.kind.money, '을', '를')} 모아 두었어요.` : `${game.kind.name}에 왔어요.`, { kind: 'good', icon: 'boat' })
  editor.focus()
}
