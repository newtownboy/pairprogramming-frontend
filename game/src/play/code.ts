// 코드 칸: 친구마다 쓰던 코드와 돌고 있는 코드
import type { EngineState } from '../engine.ts'
import type { CodeState } from '../ui/index.ts'
import { game, engine } from './game.ts'
import { sound, panel, editor } from './screen.ts'
import { keep } from './keep.ts'
import { shipNews } from './top.ts'

let problemShown = ''

export function show(robot: number) {
  game.tab = robot
  game.here.drafts[robot] ??= game.here.running[0] ?? game.here.drafts[0]
  editor.value = game.here.drafts[robot]
  problemShown = ''
  drawCode()
}

export function apply() {
  const code = editor.value
  if (engine.state !== 'ready') {
    // 아직 깨우는 중이면 깨어나자마자 이 코드로 시작한다.
    game.here.running[game.tab] = engine.codes[game.tab] = code
    drawCode()
    return
  }
  game.before[game.tab] = game.here.running[game.tab] ?? null
  if (game.before[game.tab] && game.before[game.tab] !== code) game.previous[game.tab] = game.before[game.tab]
  game.here.running[game.tab] = code
  engine.apply(game.tab, code)
  game.compared = null
  game.flagged = game.sending = true
  problemShown = ''
  sound.play('apply')
  game.tipSteps = 0
  drawCode()
  keep()
}

export function stop() {
  game.here.running[game.tab] = null
  engine.stop(game.tab)
}

export function revert() {
  if (!game.previous[game.tab]) return
  editor.value = game.previous[game.tab]!
  apply()
}

export function typed(code: string) {
  game.here.drafts[game.tab] = code
  editor.showLine(null)
  drawCode()
}

const WAITING: Record<EngineState, string> = {
  loading: '토리를 깨우고 있어요', ready: '', restarting: '섬을 다시 켜고 있어요. 진행은 그대로예요', retrying: '연결을 다시 해 보고 있어요. 진행은 그대로예요', unsupported: '이 브라우저에서는 섬을 켤 수 없어요. 크롬이나 엣지 최신 버전으로 열어 주세요'
}

export function drawCode() {
  const robots = game.status?.robots ?? [{ name: game.kind.friends[0], working: 'empty' as const, problem: null, line: null, output: [] }]
  const { name, working, line, output, ...rest } = robots[game.tab] ?? robots[0]
  // 지난번에 멈춘 이유는 코드를 고치거나 다시 넣을 때까지 보여 준다.
  const last = working === 'empty' ? game.here.stopped[game.tab] : null
  const problem = rest.problem ?? (last?.code === game.here.drafts[game.tab] ? last.problem : null)
  const clean = game.here.drafts[game.tab] === game.here.running[game.tab]
  const live = engine.state === 'ready'
  editor.showLine(live && clean && working === 'running' ? line : null)
  const key = JSON.stringify([game.tab, problem])
  if (key !== problemShown) {
    problemShown = key
    editor.showProblem(problem)
  }
  // 깨우는 중에도 적용을 눌러 예약할 수 있어야 한다.
  let state: CodeState = !live ? (engine.state === 'loading' && !clean ? 'edited' : 'loading') : game.sending ? 'sending' : problem ? 'stopped' : clean && working === 'running' ? 'same' : 'edited'
  let message: string | undefined
  if (!live) message = game.going ? '배를 타고 건너가고 있어요' : game.here.running[game.tab] && clean && engine.state === 'loading' ? '깨어나면 바로 시작해요' : WAITING[engine.state]
  else if (problem) message = working === 'running' ? `고칠 때까지 ${name}는 이전 코드로 일해요` : `${name}가 멈춰서 기다려요`
  else if (clean && working === 'done') message = `${name}가 코드를 끝까지 하고 쉬고 있어요`
  else if (working !== 'running') message = '적용을 누르면 시작해요'
  else if (clean && game.status?.town?.rafts?.[game.tab]?.next && game.here.running[game.tab]?.includes('drift(') && game.status.time - (game.acted[game.tab] ?? 0) > 2500) message = `${name}가 물살을 기다려요. ${Math.ceil(game.status.town.rafts[game.tab].next / 1000)}초 뒤에 탈 수 있어요`
  else if (clean && game.status?.town && !game.status.town.held[game.tab]?.length && game.status.time - (game.acted[game.tab] ?? 0) > 2500 && shipNews(game.status.town).out.length) message = `${name}가 다음 배를 기다려요. ${Math.ceil(game.status.town.nextShip / 1000)}초 뒤에 와요`
  else if (clean) message = `${name}가 이 코드로 일하고 있어요`
  if (engine.state === 'unsupported') state = 'stopped'
  panel.set({
    tabs: robots.map((each, i) => ({ id: String(i), name: each.name, edited: game.here.running[i] != null && game.here.drafts[i] !== game.here.running[i] })),
    active: String(game.tab), state, message, error: problem && { line: problem.line, text: game.kind.id === 'town' ? problem.message.replace('`harvest()`나 `wait(1)`', '`step(1, 0)`이나 `sign()`') : problem.message },
    output: output.slice(-12).join('\n'), canStop: live && working === 'running', canRevert: Boolean(game.previous[game.tab]) && game.previous[game.tab] !== editor.value
  })
}
