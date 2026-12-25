// 해류를 타는 동안 보이는 작은 물길
import { RIVER } from '../../engine/town-numbers.ts'
import type { TownStatus } from '../../engine/town.ts'
import type { Status } from '../messages.ts'
import { game } from './game.ts'
import { view, river, toasts } from './screen.ts'
import { openPier } from './pier.ts'

/** 지금 탭의 친구가 다시 해류를 탈 때까지 */
export function riverNews({ rafts }: TownStatus) {
  const raft = rafts?.[game.tab]
  return !raft ? '' : raft.riding ? ' · 해류 타는 중' : raft.next ? ` · 물살 ${Math.ceil(raft.next / 1000)}초 뒤` : ' · 물살이 세요'
}

export function drift(robot: number, lane: number, amount: number) {
  let ride = game.rides[robot]
  if (!ride || ride.ended) ride = game.rides[robot] = { sea: null, path: [], got: 0, ended: null }
  ride.path.push(lane)
  ride.got += amount
  if (ride.path.length !== RIVER.length) return
  ride.ended = performance.now() + 2500
  if (game.here.hints.daily) return
  game.here.hints.daily = 1
  toasts.show('부두에 오늘의 물길도 열렸어요. 이 코드를 그대로 써 볼 수 있어요.', { icon: 'boat', action: { name: '보기', act: () => openPier('river') } })
}

export function drawRiver(next: Status) {
  const now = performance.now()
  next.town?.rafts?.forEach(({ riding, x, y, got, sea }, i) => {
    let ride = game.rides[i]
    if (riding) {
      // 물 위에서 저장한 섬을 다시 열면 지나온 물길을 모른다. 지금 물길로 채운다.
      if (!ride || ride.path.length < x) ride = game.rides[i] = { sea, path: Array(x).fill(y), got, ended: null }
      ride.sea = sea
    } else if (ride && !ride.ended) ride.ended = now + 2500
    if (ride?.ended && now > ride.ended) game.rides[i] = undefined
  })
  view.setAway(game.rides.flatMap((ride, i) => ride && !ride.ended ? [i] : []))
  const who = game.rides[game.tab] ? game.tab : game.rides.findIndex(Boolean), ride = game.rides[who]
  river.set(ride?.sea ? {
    name: game.kind.friends[who], face: ([undefined, 'bori', 'nari'] as const)[who], sea: ride.sea, path: ride.path, x: ride.path.length - 1, y: ride.path.at(-1)!,
    got: ride.got, need: RIVER.good, done: Boolean(ride.ended)
  } : null)
}
