// 목표와 막혔을 때의 도움말
import { hintSteps, type Hint } from '../content/index.ts'
import { game, words, nextIsland } from './game.ts'
import { goalBox } from './screen.ts'
import { keep } from './keep.ts'

export function drawGoal() {
  const goal = game.kind.goals[game.status?.goal ?? game.here.world?.goal ?? 0]
  const tip = drawTip()
  const other = nextIsland()
  if (!goal && other && game.kind.id === 'farm') return goalBox.set({ tip, title: '다음 섬으로 가는 길이 열렸어요', detail: `아래의 "${other.name}으로"를 누르면 배를 타고 건너가요. 언제든 돌아올 수 있어요.` })
  if (!goal) return goalBox.set({ tip, title: game.kind.id === 'farm' ? '다음 섬이 보여요' : '세 번째 섬이 보여요', detail: game.kind.id === 'farm' ? '바다 건너에 바위로 길이 막힌 섬이 있어요. 등대를 켜면 갈 수 있어요.' : '종소리에 안개가 걷혔어요. 세 번째 섬은 아직 만들고 있어요. 이 섬은 계속 키울 수 있어요.' })
  const { title, text, hint } = words().goals[goal.id]
  const hints = steps(hint)
  const seen = game.here.hints[goal.id] ?? 0
  goalBox.set({ title, detail: text, open: game.kind.goals.indexOf(goal) < 3, hints: hints.slice(0, seen), moreHints: seen < hints.length, tip,
    progress: game.status?.progress ? { now: game.status.progress[0], need: game.status.progress[1] } : undefined })
}

/** 여러 줄 코드는 코드 덩어리로 보이게 백틱으로 감싼다. */
const steps = (hint: Hint) => hintSteps(hint).map((each) => each === hint.example ? `\`${each}\`` : each)

export function nextTip() {
  game.tipSteps++
  drawGoal()
}

function drawTip() {
  if (!game.coach.tip) return undefined
  const { say, hint } = words().situations[game.coach.tip]
  const all = steps(hint)
  return { say, steps: all.slice(0, game.tipSteps), more: game.tipSteps < all.length }
}

export function hint() {
  const goal = game.kind.goals[game.status?.goal ?? game.here.world?.goal ?? 0]
  if (!goal) return
  game.here.hints[goal.id] = (game.here.hints[goal.id] ?? 0) + 1
  drawGoal()
  keep()
}
