// 부두: 오늘의 물길과 교역 배
import { shipHere } from '../../engine/daily.ts'
import { DAILY_TEXTS } from '../content/index.ts'
import { Pier, type PierTab } from '../pier.ts'
import { store, daily, game, engine } from './game.ts'
import { panel, bubble, toasts, editor } from './screen.ts'
import { keep } from './keep.ts'

export let pier: Pier | null = null
/** 다녀온 사이에 번 것을 먼저 읽도록, 배 알림은 이때부터 한다. */
let shipFrom = 0
export const holdShip = (seconds: number) => { shipFrom = performance.now() + seconds * 1000 }

/** 첫 섬의 작은 물길은 목표 row를 끝낸 뒤, 물길은 뗏목을 산 뒤, 배는 목표 full을 끝낸 뒤에 열린다. */
function pierTabs(): PierTab[] {
  if (!game.status) return []
  if (game.kind.id === 'farm') return game.status.goal > game.kind.goals.findIndex((each) => each.id === 'row') ? ['small'] : []
  if (game.kind.id !== 'town') return []
  const full = game.kind.goals.findIndex((each) => each.id === 'full')
  return [...game.status.owned.includes('raft') ? ['river' as const] : [], ...game.status.goal > full ? ['ship' as const] : []]
}

export function drawPier() {
  const tabs = pierTabs(), ship = tabs.includes('ship') && shipHere(daily, Date.now())
  panel.setPier(tabs.length > 0, ship)
  if (tabs[0] === 'small' && game.started && !game.here.hints.small) {
    game.here.hints.small = 1
    toasts.show(DAILY_TEXTS.smallOpen, { icon: 'boat', action: { name: '보기', act: () => openPier('small') } })
  }
  // 배마다 한 번만 알린다.
  if (!ship || !game.started || performance.now() < shipFrom || game.here.hints.ship === daily.ship.number + 1) return
  game.here.hints.ship = daily.ship.number + 1
  toasts.show('교역 배가 부두에 왔어요. 바쁘면 그냥 두어도 기다려 줘요.', { icon: 'boat', action: { name: '보기', act: () => openPier('ship') } })
}

export function openPier(tab?: PierTab) {
  const tabs = pierTabs()
  if (pier || game.reading || !tabs.length) return
  bubble.hide()
  pier = new Pier(daily, tab ?? tabs[0], {
    run: (message) => engine.try(message), open: pierTabs, keep,
    islandCode: () => [...game.here.running, ...game.here.drafts].find((code) => code?.includes('drift(')) ?? null,
    send(sent) {
      if (engine.state !== 'ready') return false
      store.owed = sent
      engine.tell({ type: 'mail-done', ...sent })
      return true
    },
    close: () => { pier = null; editor.focus() }
  })
  document.body.append(pier.el)
  pier.focus()
}

export const lostTry = () => pier ? pier.lost() : toasts.show('부두에서 돌리던 코드가 끝나지 않아 섬을 다시 켰어요.', { kind: 'bad' })
