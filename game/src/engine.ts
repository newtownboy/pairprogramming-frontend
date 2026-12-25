import type { Saved } from '../engine/island.ts'
import type { FromWorker, ToWorker } from './messages.ts'

type WorkerLike = {
  postMessage(message: ToWorker): void
  terminate(): void
  onmessage: ((event: any) => void) | null
  onerror: ((event: any) => void) | null
}

export type EngineState = 'loading' | 'ready' | 'retrying' | 'restarting' | 'unsupported'

/** 코드가 한 줄 안에서 오래 돌면 Worker가 조용해진다. 이만큼 기다린 뒤 새로 켠다. */
const SILENT_MS = 3000
/** 부두에서 돌려 보는 코드가 이만큼 답이 없으면 멈춘 것으로 본다. 파이썬을 새로 켜는 시간까지 넉넉히 잡는다. */
const TRY_MS = 45000

/**
 * 섬이 도는 Worker를 맡는다. 멈추거나 꺼지면 마지막 저장에서 다시 켠다.
 * 켜지 못하면(연결이 끊겼을 때) 간격을 늘려 가며 될 때까지 다시 해 본다.
 */
export class Engine {
  onState: (state: EngineState) => void = () => {}
  onMessage: (message: FromWorker) => void = () => {}
  /** 이 로봇의 코드가 섬을 멈추게 해서 그 코드 없이 다시 켰다. */
  onStuck: (robot: number) => void = () => {}
  /** 이 로봇의 코드에서 섬이 연달아 깨져서 그 코드 없이 다시 켠다. */
  onBroken: (robot: number) => void = () => {}
  /** 돌려 보던 코드가 답 없이 끝났다. 친구들의 코드는 빼지 않는다. */
  onLost: () => void = () => {}
  saved: Saved | null = null
  codes: (string | null)[] = []
  state: EngineState = 'loading'

  private createWorker: () => WorkerLike
  private worker: WorkerLike | null = null
  private awayMs = 0
  private closed = false
  /** 섬을 떠나는 중. 마지막 저장(left)을 기다린다. */
  private leaving = false
  /** 돌려 보는 코드를 보낸 때. 없으면 0 */
  private tried = 0
  private failures = 0
  /** 파이썬까지 켜졌는가. 그 뒤에 깨진 것은 연결 탓이 아니다. */
  private opened = false
  /** 코드를 바꾸지 않고 깨진 횟수 */
  private crashes = 0
  private lastBeat = 0
  private lastApplied = 0
  private silentMs: number

  constructor(createWorker: () => WorkerLike, silentMs = SILENT_MS) {
    this.createWorker = createWorker
    this.silentMs = silentMs
  }

  start(saved: Saved | null, codes: (string | null)[], awayMs: number) {
    Object.assign(this, { saved, codes, awayMs })
    this.spawn()
    setInterval(() => this.watch(), 500)
  }

  /** 다른 섬으로 가려고 멈춘다. 마지막 저장이 left로 오면 open을 부른다. */
  leave() {
    if (this.state !== 'ready') return false
    this.tell({ type: 'leave' })
    this.leaving = true
    this.lastBeat = performance.now()
    this.change('loading')
    return true
  }

  /** 떠난 뒤 다른 섬을 연다. 파이썬은 그대로 쓴다. */
  open(saved: Saved, codes: (string | null)[], awayMs: number) {
    Object.assign(this, { saved, codes, awayMs, crashes: 0, lastApplied: 0 })
    if (this.opened) this.ask()
  }

  /** 섬을 끄고 다시 켜지 않는다. */
  close() {
    this.closed = true
    this.worker?.terminate()
    this.worker = null
    this.state = 'loading'
  }

  apply(robot: number, code: string) {
    this.codes[robot] = code
    this.lastApplied = robot
    this.crashes = 0
    this.tell({ type: 'apply', robot, code })
  }

  stop(robot: number) {
    this.codes[robot] = null
    this.tell({ type: 'stop', robot })
  }

  tell(message: ToWorker) {
    if (this.state === 'ready') this.worker?.postMessage(message)
  }

  /** 섬과 따로 한 번 돌려 본다. 섬이 켜져 있지 않으면 false */
  try(message: Extract<ToWorker, { type: 'try' }>) {
    if (this.state !== 'ready' || this.tried) return false
    this.tried = performance.now()
    this.tell(message)
    return true
  }

  /** 답을 기다리던 것이 있었으면 잊고 true */
  private lose() {
    if (!this.tried) return false
    this.tried = 0
    this.onLost()
    return true
  }

  private change(state: EngineState) {
    this.state = state
    this.onState(state)
  }

  private spawn() {
    if (this.closed) return
    this.worker?.terminate()
    const worker = (this.worker = this.createWorker())
    worker.onmessage = ({ data }) => worker === this.worker && this.receive(data)
    worker.onerror = (event) => { event?.preventDefault?.(); if (worker === this.worker) this.broke() }
    this.opened = this.leaving = false
    this.change(this.crashes ? 'restarting' : this.failures ? 'retrying' : 'loading')
  }

  private ask() {
    this.worker!.postMessage({ type: 'open', saved: this.saved, codes: this.codes, awayMs: this.awayMs })
    this.awayMs = 0
    this.lastBeat = performance.now() + 5000
  }

  private receive(message: FromWorker) {
    if (message.type === 'broken') return this.broke(message.message)
    if (message.type === 'ready' && message.awayCoins < 0) {
      this.opened = true
      return this.ask()
    }
    if (message.type === 'tried') this.tried = 0
    if (message.type === 'left') {
      this.leaving = false
      this.saved = message.saved
    }
    if (message.type === 'ready') {
      this.failures = 0
      this.change('ready')
    }
    if (message.type === 'beat') {
      this.lastBeat = performance.now()
      if (message.saved) this.saved = message.saved
    }
    this.onMessage(message)
  }

  private watch() {
    if (globalThis.document?.hidden) return
    const now = performance.now()
    const silent = (this.state === 'ready' || this.leaving) && now - this.lastBeat >= this.silentMs
    if (!silent && !(this.tried && now - this.tried > TRY_MS)) return
    if (!this.lose()) this.onStuck(this.drop())
    this.spawn()
  }

  /** 마지막에 넣은 코드를 뺀다. 또 멈추면 다른 로봇의 코드도 뺀다. */
  private drop() {
    const robot = this.codes[this.lastApplied] ? this.lastApplied : Math.max(0, this.codes.findIndex(Boolean))
    this.codes[robot] = null
    this.lastApplied = Math.max(0, this.codes.findIndex(Boolean))
    return robot
  }

  private broke(message = '') {
    this.worker?.terminate()
    this.worker = null
    if (message.includes('no-jspi')) return this.change('unsupported')
    this.failures++
    const trying = this.lose()
    if (this.opened) {
      console.error(message)
      if (!trying && ++this.crashes > 1 && this.codes.some(Boolean)) this.onBroken(this.drop())
    }
    this.change(this.opened ? 'restarting' : 'retrying')
    setTimeout(() => this.worker || this.spawn(), Math.min(15000, 1000 * 2 ** (this.failures - 1)))
  }
}
