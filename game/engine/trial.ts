// 섬과 따로, 코드를 끝까지 한 번에 돌려 점수를 낸다. 섬의 시계와 저장은 건드리지 않고, 섬이 도는 중에 불러도 된다.
import { Refused, Tuples } from './island.ts'
import { LINES_WITHOUT_COMMAND } from './numbers.ts'
import type { Player, Problem } from './session.ts'

export type Trial<Move = unknown> = {
  commands: string[]
  /** 코드에 처음부터 들어 있는 값 */
  values: Record<string, unknown>
  best: number
  /** 한 일을 차례대로. 끝난 뒤 그림이 천천히 다시 보여 준다. */
  moves: Move[]
  /** 안 된 일의 까닭마다 횟수 */
  missed: Record<string, number>
  score(): number
  /** 더 할 일이 없으면 true. 다음 명령에서 코드를 멈춘다. */
  over(): boolean
  /** 바로 답한다. 잘못 쓴 명령이면 Refused를 던진다. */
  command(name: string, args: unknown[]): unknown
}

export type TrialResult<Move = unknown> = {
  score: number
  best: number
  problem: Problem | null
  output: string[]
  /** 끝나지 않는 코드라서 중간에 멈췄다. 그때까지의 점수는 그대로 쓴다. */
  endless: boolean
  moves: Move[]
  missed: Record<string, number>
}

/** 섬의 친구와 겹치지 않는 번호 */
const ROBOT = 99
const MOST_COMMANDS = 1000
const MOST_OUTPUT = 50

let last: Promise<unknown> = Promise.resolve()

/** 여러 번 부르면 차례로 돈다. */
export function runTrial<Move>(player: Player, trial: Trial<Move>, code: string): Promise<TrialResult<Move>> {
  const next = last.then(() => run(player, trial, code))
  last = next.catch(() => {})
  return next
}

async function run<Move>(player: Player, trial: Trial<Move>, code: string): Promise<TrialResult<Move>> {
  let output: string[] = [], endless = false, commands = 0, passed = 0
  const result = (problem: Problem | null) => ({ score: trial.score(), best: trial.best, problem, output, endless, moves: trial.moves, missed: trial.missed })
  const unreadable = await player.check(code)
  if (unreadable) return result(JSON.parse(unreadable))
  const answer = (name: string, args: string, lines: number) => {
    if (trial.over()) return { stop: 1 }
    passed += lines
    if (++commands > MOST_COMMANDS || passed > LINES_WITHOUT_COMMAND) { endless = true; return { stop: 1 } }
    try {
      const value = trial.command(name, JSON.parse(args))
      return value instanceof Tuples ? { tuples: value.list } : { value: value ?? null }
    } catch (error) {
      if (error instanceof Refused) return { refused: error.message }
      throw error
    }
  }
  const end = await player.play(ROBOT, code, {
    commands: trial.commands, lineLimit: LINES_WITHOUT_COMMAND, values: () => trial.values,
    say: (_, text) => { output = [...output.slice(1 - MOST_OUTPUT), text] },
    command: async (_, name, args, _line, lines = 0) => JSON.stringify(answer(name, args, lines))
  })
  return result(end == null || end === 'stop' ? null : JSON.parse(end))
}
