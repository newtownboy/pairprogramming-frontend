// 섬마다 다른 돈
import { icon, type IconName } from '../ui/index.ts'
import { game } from './game.ts'
import { view } from './screen.ts'

export const money = (): IconName => game.kind.id === 'town' ? 'shell' : 'coin'
export const coin = (amount: number) => ({ icon: money(), name: game.kind.money, amount })

export const count = (value: number) => Math.round(value).toLocaleString('ko-KR')

/** 날아가는 돈도 이 섬의 것으로 그린다. */
export function drawMoney() { view.setCoin(game.kind.id === 'town' ? icon('shell', 22).outerHTML : null) }
