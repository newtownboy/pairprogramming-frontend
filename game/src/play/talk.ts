// 토리의 말
import { toriSays, type ToriMoment } from '../content/index.ts'
import type { ToriMood } from '../ui/index.ts'
import { game } from './game.ts'
import { view, goalBox, panel, bubble } from './screen.ts'

/** 토리의 말. 자주 하면 성가시니 30초에 한 번쯤만 하고, 꼭 해야 할 말은 그 사이에도 한다. */
export let spoke = -1e9
const turns: Partial<Record<ToriMoment, number>> = {}

export function talk(moment: ToriMoment, { must = false, mood = 'calm' as ToriMood, robot = 0, ...values }: { must?: boolean; mood?: ToriMood; robot?: number } & Record<string, string | number | boolean> = {}) {
  if (!game.started || (!must && performance.now() - spoke < 30000)) return
  turns[moment] = (turns[moment] ?? -1) + 1
  speak(toriSays(moment, turns[moment], values as Record<string, string>), robot, mood)
}

export function speak(words: string, robot = 0, mood: ToriMood = 'calm') {
  spoke = performance.now()
  // 얼굴 옆에 놓고, 코드 칸은 덮지 않는다.
  const spot = () => {
    const at = view.anchor(robot), code = panel.el.getBoundingClientRect()
    return at ? { ...at, top: goalBox.el.getBoundingClientRect().bottom, limit: code.bottom > at.y - 40 && code.top < at.y + 40 ? code.left : innerWidth } : undefined
  }
  bubble.say(words, { mood, at: spot() })
  // 토리가 걸어가면 말풍선도 따라간다.
  const mine = ++speaking
  const follow = () => {
    if (mine !== speaking || bubble.el.hidden) return
    const at = spot()
    if (at) bubble.move(at)
    requestAnimationFrame(follow)
  }
  follow()
}

let speaking = 0
