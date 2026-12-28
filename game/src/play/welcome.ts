// 첫 화면과 다시 온 사람을 맞는 글
import { ISLANDS } from '../../engine/islands.ts'
import { josa } from '../../engine/josa.ts'
import { AWAY } from '../../engine/numbers.ts'
import type { FarmSaved } from '../../engine/world.ts'
import { clear } from '../store.ts'
import { lost, store, returning, game } from './game.ts'
import { welcome, toasts, editor } from './screen.ts'
import { stopKeeping, protect } from './keep.ts'
import { money, coin, count } from './money.ts'
import { holdShip } from './pier.ts'
import { talk } from './talk.ts'
import { saveLost } from './files.ts'

export function enter() {
  if (!game.started) tellLost()
  game.started = true
  if (returning) protect()
  talk(returning ? 'back' : 'hello', { must: true, mood: 'happy' })
  editor.focus()
}

function tellLost() {
  if (!lost) return
  const whose = lost.ids.length ? `${lost.ids.map((id) => ISLANDS[id].name).join(', ')}의 저장을 열지 못했어요.` : '저장을 열지 못했어요.'
  toasts.show(`${whose} ${lost.kept ? '원래 저장은 지우지 않고 따로 남겨 두었어요.' : '따로 남길 자리가 없어서, 원래 저장을 지키려고 이번에는 저장하지 않아요.'}`, { kind: 'bad', seconds: 60, action: { name: '파일로 내보내기', act: saveLost } })
}

export function startOver() {
  if (!returning && !game.started) return enter()
  stopKeeping()
  clear()
  location.reload()
}

export function showStart() {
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
export function tellBack(coins: number) {
  toasts.show(`${awayText()} 만이에요. 그동안 ${count(coins)}${josa(game.kind.money, '을', '를')} 모아 두었어요.`, { kind: 'good', icon: money(), seconds: BACK_SECONDS })
  holdShip(BACK_SECONDS)
}

export function showBack(coins: number) {
  welcome.showBack({
    away: awayText(), earned: [coin(coins)],
    notes: [`자리를 비우면 절반 빠르기로, 길어도 ${AWAY.limit / 60000}분만큼만 모아요.`]
  })
}

export const awayMs = returning ? Math.max(0, Date.now() - game.here.at) : 0
