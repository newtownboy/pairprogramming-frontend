import { Mailbox, newMemory } from './mailbox.ts'
import type { FromPython, ToPython } from './python-block.ts'
import type { Host, Player } from './session.ts'

/** 파이썬 하나가 도는 Worker. 처음 받는 것은 우편함의 메모리다. */
export type PythonWorker = {
  postMessage(memory: SharedArrayBuffer): void
  onmessage: ((event: any) => void) | null
  onerror: ((event: any) => void) | null
}

const STOP = '{"stop":1}'

/** 친구 하나의 파이썬 */
class Line {
  ready: Promise<void>
  private mail: Mailbox<ToPython>
  private ends = new Map<number, (result: string | null) => void>()
  private count = 0
  /** 지금 돌려야 할 코드. 이보다 앞의 코드가 명령을 부르면 멈추게 한다. */
  private now: { id: number; host: Host } | null = null
  /** 답을 기다리는 명령 */
  private asking: object | null = null
  private robot: number

  constructor(robot: number, worker: PythonWorker) {
    this.robot = robot
    const memory = newMemory()
    this.mail = new Mailbox(memory)
    this.ready = new Promise((done, fail) => {
      worker.onerror = (event) => { event?.preventDefault?.(); fail(new Error(event?.message ?? 'python')) }
      worker.onmessage = ({ data }: { data: FromPython }) => data.type === 'ready' ? done() : data.type === 'broken' ? fail(new Error(data.message)) : this.hear(data)
    })
    // 켜지 못한 것은 ready를 기다리는 쪽이 안다.
    this.ready.catch(() => {})
    worker.postMessage(memory)
  }

  private hear(message: Exclude<FromPython, { type: 'ready' | 'broken' }>) {
    if (message.type === 'say') { if (message.id === this.now?.id) this.now.host.say(this.robot, message.text) }
    else if (message.type === 'command') {
      const mine = (this.asking = {})
      if (message.id !== this.now?.id) return this.answer(mine, STOP)
      void this.now.host.command(this.robot, message.name, message.args, message.line, message.lines).then((text) => this.answer(mine, text))
    } else {
      // 새 코드에 밀려난 코드가 끝난 것은 섬에 알리지 않는다.
      if (message.type === 'checked' || message.id === this.now?.id) this.ends.get(message.id)!(message.result)
      this.ends.delete(message.id)
    }
  }

  private answer(asked: object, text: string) {
    if (asked !== this.asking) return
    this.asking = null
    this.mail.put({ type: 'answer', text })
  }

  private async ask(message: (id: number) => ToPython) {
    await this.ready
    const id = ++this.count
    return new Promise<string | null>((end) => { this.ends.set(id, end); this.mail.put(message(id)) })
  }

  check(code: string) { return this.ask((id) => ({ type: 'check', id, code })) }

  play(code: string, host: Host) {
    return this.ask((id) => {
      if (this.asking) this.answer(this.asking, STOP)
      this.now = { id, host }
      return { type: 'play', id, robot: this.robot, code, commands: host.commands, values: host.values(), lineLimit: host.lineLimit }
    })
  }

  update(values: Record<string, unknown>) { this.mail.put({ type: 'update', robot: this.robot, values }) }
}

/**
 * JSPI가 없을 때 쓴다. 한 파이썬 안에서는 여러 코드를 따로 멈출 수 없어서 친구마다 파이썬을 하나씩 켠다.
 * 플레이어 코드와 규칙은 JSPI를 쓸 때와 같은 파일이 맡는다.
 */
export function blockingPlayer(createWorker: () => PythonWorker): Player & { ready(robot: number): Promise<void> } {
  const lines: Line[] = []
  const line = (robot: number) => (lines[robot] ??= new Line(robot, createWorker()))
  return {
    ready: (robot) => line(robot).ready,
    check: (code) => line(0).check(code),
    play: (robot, code, host) => line(robot).play(code, host),
    // 새로 온 친구면 코드를 넣기 전에 미리 켜 두는 것이기도 하다.
    update: (robot, values) => line(robot).update(values)
  }
}
