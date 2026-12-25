import type { Problem } from './papers.ts'
import type { Shape, Step, TraceValue } from './ui/trace.ts'

type Sent = { line: number; in: string; deep: number; fresh: Shape[]; values: [string, number][]; spots: Step['spots']; kind?: Step['kind']; gives?: string; miss?: Step['miss']; out?: string; outCut?: boolean; full?: string }
type End = { end: string; line?: number | null; message?: string; gives?: string; value?: unknown }

/** 파이썬 쪽 상한은 4초. 그 안에 스스로 못 끝내면 한 줄에 묶인 것이라 바깥에서 끝낸다. */
const WAIT = 7000

const same = (a: unknown, b: unknown): boolean => Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((each, i) => same(each, b[i])) : typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-6 : a === b

/** 예시 단추에 붙일 글 */
export const exampleTexts = ({ params, examples }: Pick<Problem, 'params' | 'examples'>) => examples.map(({ args }) => args.map((value, i) => `${params[i].name} = ${JSON.stringify(value)}`).join('\n'))

/** 답안을 예시 하나로 돌려 단계를 모은다. 채점용 파이썬과 다른 Worker를 써서 채점은 느려지지 않는다. */
export class TraceRun {
  onDone: (value: Pick<TraceValue, 'steps' | 'end'>) => void = () => {}
  private worker: Worker | null = null
  private ready = false
  private job: { code: string; function: string; args: unknown[]; expected: unknown } | null = null
  private sent: string[] = []
  private timer = 0

  run(code: string, problem: Pick<Problem, 'function' | 'examples'>, example: number) {
    if (this.job) this.close()
    const { args, expected } = problem.examples[example]
    this.job = { code, function: problem.function, args, expected }
    this.sent = []
    if (!this.worker) this.spawn()
    else if (this.ready) this.send()
  }

  /** 창을 닫을 때 부른다. 파이썬을 꺼서 메모리를 돌려준다. */
  close() {
    clearTimeout(this.timer)
    this.worker?.terminate()
    this.worker = this.job = null
    this.ready = false
  }

  private spawn() {
    const worker = (this.worker = new Worker(new URL('./trace.worker.ts', import.meta.url), { type: 'module' }))
    worker.onmessage = ({ data }) => {
      if (worker !== this.worker) return
      if (data.type === 'ready') { this.ready = true; this.send() }
      else if (data.type === 'step') this.sent.push(data.step)
      else if (data.type === 'end') this.finish(data)
      else this.fail()
    }
    worker.onerror = (event) => { event.preventDefault(); if (worker === this.worker) this.fail() }
  }

  private send() {
    if (!this.job) return
    this.worker!.postMessage(this.job)
    this.timer = window.setTimeout(() => { this.finish({ end: 'stuck' }); this.close() }, WAIT)
  }

  private fail() {
    this.finish({ end: 'broken' })
    this.close()
  }

  private finish(end: End) {
    clearTimeout(this.timer)
    const { job } = this
    this.job = null
    if (!job) return
    const pool: Shape[] = []
    let full: string | undefined
    const steps = this.sent.map((text) => {
      const { fresh, values, in: name, full: cut, ...rest } = JSON.parse(text) as Sent
      full = cut
      pool.push(...fresh)
      return { ...rest, name, values: values.map(([name, i]) => ({ name, shape: pool[i] })) }
    })
    this.onDone({ steps, end: { ...ending({ ...end, end: full ?? end.end }, steps, job.expected), line: end.line ?? null } })
  }
}

/** 어디를 찾았는지까지 아는 번호 오류의 설명 */
function missed({ name, path, at, size }: NonNullable<Step['miss']>) {
  const where = `\`${name}${path.map((each) => `[${each}]`).join('')}\``
  return `${where}에서 ${at}번을 찾았어요. ${size ? `여기에는 ${size === 1 ? '0번만' : `0번부터 ${size - 1}번까지`} 있어요.` : '여기는 비어 있어요.'}`
}

function ending({ end, message, gives, value }: End, steps: Step[], expected: unknown): { tone: 'good' | 'bad' | 'cut'; say: string } {
  const last = steps.at(-1)?.line, miss = steps.at(-1)?.miss
  switch (end) {
    case 'done': return same(value, expected) ? { tone: 'good', say: `답 \`${gives}\`. 이 예시에서는 맞았어요.` } : { tone: 'bad', say: `나온 답은 \`${gives}\`, 맞는 답은 \`${JSON.stringify(expected)}\`이에요. 어느 단계부터 생각과 다른지 찾아 보세요.` }
    case 'error': return { tone: 'bad', say: miss ? missed(miss) : message! }
    case 'steps': return { tone: 'cut', say: `길어서 처음 ${steps.length}단계까지만 보여요. 끝나지 않는 반복이라면 같은 모습이 되풀이돼요.` }
    case 'size': return { tone: 'cut', say: `값이 커서 처음 ${steps.length}단계까지만 보여요.` }
    case 'time': return { tone: 'cut', say: `${last ? `${last}째 줄 근처에서 ` : ''}같은 일이 끝나지 않아 멈췄어요. 반복을 끝내는 값이 바뀌고 있는지 보세요.` }
    case 'stuck': return { tone: 'cut', say: `${last ? `${last}째 줄 다음에서 ` : ''}한 줄이 너무 오래 걸려 멈췄어요. 여기까지만 보여요.` }
    default: return { tone: 'bad', say: '파이썬을 켜지 못했어요. 연결을 보고 다시 열어 주세요.' }
  }
}
