// 섬의 형편이 올 때마다 화면을 다시 그린다.
import type { Status } from '../messages.ts'
import { game, words, engine } from './game.ts'
import { editor } from './screen.ts'
import { drawPier } from './pier.ts'
import { drawRiver } from './ride.ts'
import { homes, drawHud } from './top.ts'
import { drawCode } from './code.ts'
import { drawShop } from './shop.ts'
import { drawGoal } from './goal.ts'
import { drawGuide } from './guide.ts'
import { drawMail, drawOrder } from './letters.ts'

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
  drawShop(next)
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
  else drawOrder(next.farm)
  drawCode()
}
