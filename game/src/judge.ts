import { NO_READING, type Reading } from '../engine/habits.ts'
import type { Paper, Problem } from './papers.ts'
import { TraceRun } from './trace.ts'

export type Verdict = { verdict: 'pass' | 'wrong' | 'slow' | 'error' | 'limit'; line: number | null; message: string; /** 예시는 모두 맞고 다른 입력에서 막혔는지 */ hidden: boolean; /** 코드에서 뽑은 실수 이름표와 버릇 */ reading: Reading }

const LIMIT: Omit<Verdict, 'reading'> = { verdict: 'limit', line: null, hidden: true, message: '시간이 넘어서 멈췄어요. 끝나지 않는 반복이나, 같은 것을 여러 번 찾는 곳이 있는지 보세요.' }

/** 채점용 파이썬. 문제 창을 연 동안에만 켜서 섬을 멈추지 않고 메모리도 아낀다. */
export class Judge {
  /** 기다리는 동안의 소식 */
  onNews: (text: string) => void = () => {}
  onResult: (result: Verdict) => void = () => {}
  /** 파이썬을 켜지 못했다. 낸 것으로 치지 않는다. */
  onBroken = () => {}
  /** 한 단계씩 보기도 이 파이썬에서 돈다. 하나 더 켜면 오래 걸리고 메모리도 든다. */
  readonly tracing = new TraceRun({
    post: (job) => {
      if (!this.worker) { this.fails = 0; this.spawn() }
      if (this.ready) this.worker!.postMessage(job)
      return this.ready
    },
    restart: () => this.spawn()
  })
  private worker: Worker | null = null
  private ready = false
  private opened = false
  private job: { code: string; id: string; function: string; examples: Problem['examples']; statement: string; only: boolean } | null = null
  /** 시간이 넘었을 때 쓸 이름표 */
  private slow = NO_READING
  private timer = 0
  /** 잇따라 켜지 못한 횟수 */
  private fails = 0

  get busy() { return this.job !== null }

  open() {
    this.opened = true
    this.spawn()
  }

  close() {
    this.opened = false
    this.job = null
    this.tracing.close()
    this.stop()
  }

  /** only면 예시만 돌려 본다. */
  run(code: string, { problem: { id, function: name, examples }, statement }: Paper, only = false) {
    if (this.job) return
    this.job = { code, id, function: name, examples, statement, only }
    this.fails = 0
    this.slow = NO_READING
    this.onNews('확인할 준비를 하는 중이에요.')
    if (!this.worker) this.spawn()
    else if (this.ready) this.worker.postMessage(this.job)
  }

  private spawn() {
    this.stop()
    const worker = (this.worker = new Worker(new URL('./judge.worker.ts', import.meta.url), { type: 'module' }))
    worker.onmessage = ({ data }) => {
      if (worker !== this.worker) return
      if (data.type === 'ready') { this.ready = true; if (this.job) worker.postMessage(this.job); this.tracing.ready() }
      if (data.type === 'step' || data.type === 'end') this.tracing.hear(data)
      if (data.type === 'reading') this.slow = data.reading
      if (data.type === 'case') {
        this.limit(data.limitMs + 2000)
        if (data.total) this.onNews(`확인하는 중이에요. ${data.index}/${data.total}`)
      }
      if (data.type === 'result') this.finish(data)
      if (data.type === 'broken') this.fail()
    }
    worker.onerror = (event) => { event.preventDefault(); if (worker === this.worker) this.fail() }
  }

  private fail() {
    this.stop()
    // 연결이 잠깐 끊긴 것일 수 있어 두 번은 저절로 다시 켠다. 낸 답은 그대로 들고 있는다.
    if (this.fails++ < 2) {
      if (this.job) this.onNews('연결을 다시 해 보고 있어요.')
      setTimeout(() => { if (!this.worker && this.opened) this.spawn() }, this.fails * 800)
      return
    }
    this.tracing.fail()
    if (!this.job) return
    this.job = null
    this.onBroken()
  }

  private limit(ms: number) {
    clearTimeout(this.timer)
    this.timer = window.setTimeout(() => {
      this.spawn()
      this.finish({ ...LIMIT, reading: this.slow })
    }, ms)
  }

  private finish({ verdict, line, message, hidden, reading }: Verdict) {
    clearTimeout(this.timer)
    this.job = null
    this.onResult({ verdict, line, message, hidden, reading })
  }

  private stop() {
    this.worker?.terminate()
    this.worker = null
    this.ready = false
    this.tracing.gone()
    clearTimeout(this.timer)
  }
}
