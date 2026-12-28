import type { Saved } from '../engine/island.ts'
import type { Did, Scene } from '../engine/rehearsal.ts'
import type { Problem } from './papers.ts'
import type { Shape, Step, TraceValue } from './ui/trace.ts'

type Sent = { line: number; in: string; deep: number; fresh: Shape[]; values: [string, number][]; spots: Step['spots']; kind?: Step['kind']; gives?: string; miss?: Step['miss']; out?: string; outCut?: boolean; full?: string; did?: Did[]; scene?: Scene }
type End = { end: string; line?: number | null; message?: string; gives?: string; value?: unknown; /** 섬 코드가 돌기 전의 모습 */ scene?: Scene }

/** 파이썬 쪽 상한은 4초. 그 안에 스스로 못 끝내면 한 줄에 묶인 것이라 바깥에서 끝낸다. */
const WAIT = 7000

const same = (a: unknown, b: unknown): boolean => Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((each, i) => same(each, b[i])) : typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-6 : a === b

/** 예시 단추에 붙일 글 */
export const exampleTexts = ({ params, examples }: Pick<Problem, 'params' | 'examples'>) => examples.map(({ args }) => args.map((value, i) => `${params[i].name} = ${JSON.stringify(value)}`).join('\n'))

type Job = { type: 'trace'; code: string; function: string; args: unknown[]; expected: unknown } | { type: 'trace-island'; code: string; saved: Saved | null; robot: number }

/** 답안을 돌려 줄 파이썬. 하나 더 켜면 오래 걸리고 메모리도 들어서, 편지를 열 때 켜 둔 채점용 Worker를 함께 쓴다. */
type Python = {
  /** 아직 켜는 중이면 false를 돌려주고, 켜지면 ready()를 부른다. */
  post(job: Job): boolean
  /** 멈춘 Worker를 버리고 새로 켠다. */
  restart(): void
}

/** 답안을 예시 하나로 돌려 단계를 모은다. */
export class TraceRun {
  onDone: (value: Pick<TraceValue, 'steps' | 'end'>) => void = () => {}
  /** 파이썬이 켜지기를 기다리다 돌기 시작했을 때 */
  onStart = () => {}
  private python: Python
  /** 결과를 기다리는 답안과 지금 Worker에서 도는 답안. 창을 닫거나 예시를 바꾸면 서로 다를 수 있다. */
  private job: Job | null = null
  private running: Job | null = null
  private sent: string[] = []
  private timer: ReturnType<typeof setTimeout> | undefined

  constructor(python: Python) { this.python = python }

  /** 파이썬이 켜지기를 기다리는 중이면 true */
  run(code: string, problem: Pick<Problem, 'function' | 'examples'>, example: number) {
    const { args, expected } = problem.examples[example]
    this.job = { type: 'trace', code, function: problem.function, args, expected }
    return !this.running && !this.begin()
  }

  /** 섬의 코드를 복사한 섬에서 돌린다. 파이썬이 켜지기를 기다리는 중이면 true */
  island(code: string, saved: Saved | null, robot: number) {
    this.job = { type: 'trace-island', code, saved, robot }
    return !this.running && !this.begin()
  }

  /** 창을 닫을 때 부른다. 돌던 것은 스스로 끝나게 두고 결과만 버린다. */
  close() { this.job = null }

  ready() { if (this.job && !this.running && this.begin()) this.onStart() }

  /** Worker가 없어졌을 때. 기다리던 답안은 다시 켜지면 돌린다. */
  gone() {
    clearTimeout(this.timer)
    this.running = null
  }

  /** 파이썬을 끝내 켜지 못했을 때 */
  fail() { this.finish({ end: 'broken' }) }

  /** Worker가 보낸 단계와 끝 */
  hear(data: { type: 'step'; step: string } | ({ type: 'end' } & End)) {
    if (data.type === 'step') { if (this.running === this.job) this.sent.push(data.step); return }
    const mine = this.running === this.job
    this.gone()
    if (mine) this.finish(data)
    else if (this.job) this.begin()
  }

  private begin() {
    this.sent = []
    if (!this.python.post(this.job!)) return false
    this.running = this.job
    this.timer = setTimeout(() => {
      const mine = this.running === this.job
      this.gone()
      if (mine) this.finish({ end: 'stuck' })
      this.python.restart()
    }, WAIT)
    return true
  }

  private finish(end: End) {
    const { job } = this
    this.job = null
    if (!job) return
    const pool: Shape[] = []
    let full: string | undefined, scene = end.scene
    const steps = this.sent.map((text) => {
      const { fresh, values, in: name, full: cut, ...rest } = JSON.parse(text) as Sent
      full = cut
      pool.push(...fresh)
      scene = rest.scene ?? scene
      return { ...rest, scene, name, values: values.map(([name, i]) => ({ name, shape: pool[i] })) }
    })
    this.onDone({ steps, end: { ...(job.type === 'trace' ? ending : islandEnding)({ ...end, end: full ?? end.end }, steps, job.type === 'trace' ? job.expected : null), line: end.line ?? null } })
  }
}

/** 섬 코드는 끝나지 않는 것이 보통이라 다르게 말한다. */
function islandEnding(end: End, steps: Step[]): ReturnType<typeof ending> {
  if (end.end === 'steps') return { tone: 'cut', say: `여기까지 ${steps.length}단계예요. 코드는 이렇게 계속 이어져요.` }
  if (end.end === 'done') return { tone: 'good', say: '코드를 끝까지 했어요. 더 시킬 일이 없으면 여기서 쉬어요.' }
  return ending(end, steps, null)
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
