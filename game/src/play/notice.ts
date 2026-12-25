// 섬에서 일어난 일을 보고 소리, 알림, 토리의 말로 전한다.
import { josa } from '../../engine/josa.ts'
import { DAY } from '../../engine/numbers.ts'
import { TOWN_FIRSTS } from '../content/index.ts'
import { cropName } from '../guide.ts'
import type { Status } from '../messages.ts'
import type { IslandEvent } from '../shared/island.ts'
import { game, words } from './game.ts'
import { view, sound, toasts } from './screen.ts'
import { drift } from './ride.ts'
import { spoke, talk, speak } from './talk.ts'

let night = false

/** 막힌 곳이 있는지 보고, 있으면 토리가 말을 건다. */
export function watch(events: IslandEvent[], next: Status) {
  next.robots.forEach(({ problem, working }, i) => {
    const key = problem ? `${problem.line} ${problem.message}` : ''
    if (key && key !== game.failures[i]) {
      game.coach.failed(problem!.line, next.time)
      if (problem!.line) talk(working === 'running' ? 'unreadable' : 'error', { must: true, mood: 'puzzled', robot: i, line: problem!.line })
    }
    game.failures[i] = key
  })
  const feast = next.farm?.feast
  if (feast?.kind !== game.guest) {
    game.guest = feast?.kind
    view.setGuest(game.guest ?? null)
    if (game.guest) {
      // 처음 두 번만 무슨 일인지 알림으로 적고, 그 뒤로는 토리의 말과 시세 표시로 알린다.
      if ((game.here.hints.guest = (game.here.hints.guest ?? 0) + 1) <= 2) toasts.show(`손님 배가 왔어요! ${Math.round(feast!.left / 1000)}초 동안 ${josa(cropName(game.guest), '을', '를')} 두 배 값에 사요.`, { kind: 'good', icon: 'boat', seconds: 8 })
      else talk('feast', { must: true, mood: 'happy', name: cropName(game.guest) })
      sound.play('letter')
    }
  }
  // 막힌 상황은 아직 첫 섬 것만 안다.
  if (next.farm) game.coach.hear(events, { ...next, ...next.farm }, game.size.width, game.size.height)
  else game.coach.hearTown(events, next)
  if (game.coach.tip !== game.tipShown) {
    game.tipShown = game.coach.tip
    game.tipSteps = 0
    if (game.tipShown && game.tipShown !== 'sameError') speak(words().situations[game.tipShown].say, 0, 'puzzled')
  }
  const dark = ((next.time / DAY + 0.3) % 1 + 0.25) % 1 < 0.5
  if (dark !== night) { night = dark; talk(dark ? 'night' : 'morning') }
}

const missed: Record<string, number> = {}

export function note(events: IslandEvent[]) {
  for (const { at, type, robot, kind = '', lucky, lane, amount = 0 } of events) {
    // 없는 소포를 자꾸 들려고 하는 것은 기다리는 것으로 본다.
    if (robot !== undefined && !(type === 'fail' && ['gone', 'empty', 'calm'].includes(kind))) game.acted[robot] = at
    if (robot !== undefined && lane !== undefined) { drift(robot, lane, amount); if (amount) sound.play('harvest') }
    if (lucky) { sound.play('goal'); talk('lucky', { mood: 'happy', robot: robot ?? 0 }) }
    else if (type === 'harvest' || type === 'plant') sound.play(type)
    else if (type === 'give' || type === 'pick') sound.play(type === 'give' ? 'harvest' : 'plant')
    if (type === 'think' && !game.here.hints.think) { game.here.hints.think = 1; toasts.show(TOWN_FIRSTS.think, { icon: 'clock', seconds: 16 }) }
    if (type === 'tide' && (game.here.hints.tide = (game.here.hints.tide ?? 0) + 1) <= 2) toasts.show('물때가 바뀌었어요. 물에 잠긴 길은 헤엄쳐 가서 네 배 느려요.', { icon: 'boat', seconds: 8 })
    if (type === 'order') { sound.play('letter'); talk('letter', { must: true }) }
    // 되풀이하는 코드에서는 몇 초마다 생기니, 처음 두 번만 말하고 나머지는 도움말에 맡긴다.
    if (type === 'fail' && robot === game.tab && (missed[kind] ?? 0) < 2 && performance.now() - spoke > 8000) {
      missed[kind] = (missed[kind] ?? 0) + 1
      speak(words().fails[kind], robot, 'puzzled')
    }
  }
}
