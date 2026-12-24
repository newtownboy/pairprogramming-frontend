import { LINES_WITHOUT_COMMAND, MS, UPGRADES } from './numbers.ts'
import { Refused, World, type Command } from './world.ts'

/** 플레이어 코드를 돌리는 쪽. 지금은 파이썬 하나지만 다른 언어도 이 모양만 맞추면 된다. */
export type Player = {
  /** 읽을 수 없는 코드면 오류를 담은 JSON */
  check(code: string): string | null | undefined
  play(robot: number, code: string, host: Host): Promise<string | null | undefined>
  update(robot: number, values: Record<string, unknown>): void
}
export type Host = {
  command(robot: number, name: string, args: string, line?: number | null): Promise<string>
  say(robot: number, text: string): void
  values(): Record<string, unknown>
  commands: string[]
  lineLimit: number
}

export type Problem = { line: number | null; message: string; detail: string }
export type Working = 'empty' | 'running' | 'done' | 'error' | 'stopped'

type Runner = {
  code: string
  working: Working
  problem: Problem | null
  line: number | null
  output: string[]
  /** 코드 안에서 기다리는 명령 */
  command: Command | null
  answer: ((text: string) => void) | null
  /** 이 로봇이 다음 명령을 부르거나 끝나면 풀린다. */
  settle: () => void
  turn: number
  /** 이번 코드로 거둔 개수 */
  startedAt: number
}

/** 거절도 시간을 조금 쓴다. 거절을 삼키고 되풀이하는 코드에서도 시계가 흐른다. */
function* refuse(message: string): Command {
  yield MS.refused
  return new Refused(message)
}

export const COMMANDS = ['harvest', 'wait', ...UPGRADES.flatMap((each) => each.commands ?? [])]

/**
 * 섬의 시계를 돌리며 로봇들을 차례로 깨운다. 한 번에 한 로봇만 돌고 시각이 같으면 번호 순서라서,
 * 같은 때에 같은 코드를 넣으면 결과도 늘 같다.
 */
export class Session {
  runners: Runner[] = []
  world: World
  private player: Player
  private queue: Promise<unknown> = Promise.resolve()

  constructor(world: World, player: Player) {
    this.world = world
    this.player = player
    this.fill()
  }

  /** 겹치지 않게 차례로 한다. 시계를 돌리는 중에 코드가 바뀌면 안 된다. */
  private inTurn<T>(work: () => Promise<T> | T): Promise<T> {
    const next = this.queue.then(work)
    this.queue = next.catch(() => {})
    return next
  }

  /** 새 코드로 바꾼다. 읽을 수 없는 코드면 하던 일을 그대로 두고 false를 돌려준다. */
  apply(robot: number, code: string) { return this.inTurn(() => this.begin(robot, code)) }
  stop(robot: number) { return this.inTurn(() => this.end(robot)) }
  advance(ms: number) { return this.inTurn(() => this.go(this.world.time + ms)) }

  buy(id: string) {
    return this.inTurn(() => {
      const bought = this.world.buy(id)
      if (bought) {
        this.fill()
        this.runners.forEach((_, robot) => this.player.update(robot, this.values()))
      }
      return bought
    })
  }

  private fill() {
    while (this.runners.length < this.world.robots.length) {
      this.runners.push({
        code: '', working: 'empty', problem: null, line: null, output: [], command: null, answer: null,
        settle: () => {}, turn: 0, startedAt: 0
      })
    }
  }

  private values() {
    return { width: this.world.width, height: this.world.height, seeds: this.world.seeds() }
  }

  private async begin(robot: number, code: string) {
    const runner = this.runners[robot]
    const unreadable = this.player.check(code)
    if (unreadable) {
      runner.problem = JSON.parse(unreadable)
      if (runner.working !== 'running') runner.working = 'error'
      return false
    }
    await this.end(robot)
    const turn = ++runner.turn
    Object.assign(runner, { code, working: 'running', problem: null, line: null, output: [], startedAt: this.world.time })
    this.world.visited[robot] = new Set()
    const settled = new Promise<void>((done) => (runner.settle = done))
    const host: Host = {
      commands: COMMANDS,
      lineLimit: LINES_WITHOUT_COMMAND,
      values: () => this.values(),
      say: (_, text) => { runner.output = [...runner.output.slice(-49), text] },
      command: (_, name, args, line) => new Promise((answer) => {
        if (turn !== runner.turn) return answer('{"stop":1}')
        runner.line = line ?? null
        try {
          runner.command = this.world.command(robot, name, JSON.parse(args))
        } catch (error) {
          if (!(error instanceof Refused)) throw error
          runner.command = refuse(error.message)
        }
        runner.answer = answer
        runner.settle()
      })
    }
    void this.player.play(robot, code, host).then((result) => {
      if (turn !== runner.turn) return
      runner.working = result == null ? 'done' : result === 'stop' ? 'stopped' : 'error'
      if (runner.working === 'error') runner.problem = JSON.parse(result!)
      this.world.robots[robot].doing = 'idle'
      runner.command = runner.answer = null
      runner.settle()
    })
    await settled
    return true
  }

  private async end(robot: number) {
    const runner = this.runners[robot]
    if (runner.working !== 'running') return
    runner.turn++
    runner.working = 'stopped'
    this.world.robots[robot].doing = 'idle'
    const { answer } = runner
    runner.command = runner.answer = null
    answer?.('{"stop":1}')
    // 멈춘 코드가 빠져나갈 틈을 준다.
    await new Promise((done) => setTimeout(done, 0))
  }

  private async go(until: number) {
    const { world } = this
    for (;;) {
      let next = -1
      this.runners.forEach((runner, i) => {
        if (runner.command && (next < 0 || world.robots[i].busyUntil < world.robots[next].busyUntil)) next = i
      })
      if (next < 0 || world.robots[next].busyUntil > until) break
      const [robot, runner] = [world.robots[next], this.runners[next]]
      world.time = Math.max(world.time, robot.busyUntil)
      let step: ReturnType<Command['next']>
      try {
        step = runner.command!.next()
      } catch (error) {
        // 값이 맞는지는 명령을 시작할 때 본다.
        if (!(error instanceof Refused)) throw error
        robot.doing = 'idle'
        runner.command = refuse(error.message)
        continue
      }
      if (!step.done) {
        robot.busyUntil = world.time + step.value
        continue
      }
      const settled = new Promise<void>((done) => (runner.settle = done))
      const { answer } = runner
      runner.command = runner.answer = null
      answer!(JSON.stringify(step.value instanceof Refused ? { refused: step.value.message } : { value: step.value ?? null }))
      await settled
    }
    world.time = until
  }
}
