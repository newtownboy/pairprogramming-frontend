// 섬 코드를 한 단계씩 보기. 채점용 파이썬에서 섬의 마지막 저장을 복사해 돌리므로, 섬은 그동안에도 계속 일한다.
import { Judge } from '../judge.ts'
import { createTrace } from '../ui/trace.ts'
import { game, words } from './game.ts'
import { editor, layout } from './screen.ts'

/** 창을 닫은 뒤 파이썬을 켜 두는 시간. 고치고 다시 볼 때 기다리지 않게 하되, 메모리를 계속 쓰지는 않는다. */
const KEEP = 120000

const judge = new Judge()
const trace = createTrace({ close: closed })
let open = false
let rest = 0
let from: HTMLElement | null = null

export function peek() {
  const code = editor.value, { tab, kind } = game
  clearTimeout(rest)
  from = document.activeElement as HTMLElement | null
  if (!open) judge.open()
  open = true
  const value = { title: `${kind.friends[tab]}의 코드 한 단계씩 보기`, code, examples: [], example: 0, island: { friend: kind.friends[tab], alone: (game.status?.robots.length ?? 1) < 2, money: kind.money, fails: words().fails } }
  const { tracing } = judge
  tracing.onStart = () => trace.set({ ...value, steps: null })
  tracing.onDone = (made) => trace.set({ ...value, ...made })
  document.body.append(trace.el)
  layout.el.inert = true
  trace.set({ ...value, steps: null, waking: tracing.island(code, game.here.world, tab) })
  trace.open()
}

function closed() {
  judge.tracing.close()
  layout.el.inert = false
  trace.el.remove()
  from?.focus()
  rest = window.setTimeout(() => { judge.close(); open = false }, KEEP)
}
