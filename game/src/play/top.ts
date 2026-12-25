// 왼쪽 위의 숫자: 돈, 분당 수입, 시세와 소포
import type { Kind } from '../../engine/numbers.ts'
import type { TownStatus } from '../../engine/town.ts'
import { cropName } from '../guide.ts'
import type { Status } from '../messages.ts'
import { game } from './game.ts'
import { hud } from './screen.ts'
import { coin } from './money.ts'
import { riverNews } from './ride.ts'

/** 부두의 소포를 집마다 모은 것. 이름 순서 */
export const homes = ({ homes, orders }: TownStatus) => homes.map((name) => [name, orders.filter((each) => each.home === name)] as const)

/** 소포가 다 나간 집과 다음 배가 올 때까지 남은 시간. 기다리는 토리가 고장 난 것처럼 보이지 않게 한다. */
export function shipNews(town: TownStatus) {
  const out = homes(town).filter(([, parcels]) => !parcels.length).map(([name]) => name)
  const left = `${Math.ceil(town.nextShip / 1000)}초 뒤`
  return { out, text: out.length ? `${out.length > 3 ? `${out[0]} 등 집 ${out.length}곳` : out.join(', ')}의 소포가 다 나갔어요. 다음 배는 ${left}` : `다음 배는 ${left}에 소포를 싣고 와요` }
}

export function drawHud(next: Status) {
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
export function landCoin(amount: number) {
  game.flying = Math.max(0, game.flying - amount)
  if (game.status) drawHud(game.status)
  hud.land()
}
