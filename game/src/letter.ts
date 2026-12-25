import problem from '../problems/coupon-use/problem.json'
import statement from '../problems/coupon-use/statement.md?raw'
import type { Reading, Verdict } from '../engine/habits.ts'
import { HELP_TEXTS } from './content/help.ts'
import { button, el } from './dom.ts'
import { Editor } from './editor.ts'
import type { Paper } from './papers.ts'
import { exampleTexts, TraceRun } from './trace.ts'
import { rich } from './ui/dom.ts'
import { createKeys } from './ui/keys.ts'
import { createTrace } from './ui/trace.ts'

/** 첫 섬의 급한 주문. 갈림길 섬의 편지는 papers.ts에서 읽어 넘긴다. */
const COUPON: Paper = { problem, statement, label: '급한 주문' }

const start = ({ function: name, params, returns }: Paper['problem']) =>
  `def ${name}(${params.map((each) => each.name).join(', ')}):\n    answer = ${returns.endsWith('[]') ? '[]' : '0'}\n    return answer\n`

/** 하나씩 여는 도움말. start: 처음부터 열어 둘 단계, onOpen: 연 단계 */
export type Aid = { steps: string[]; start: number; onOpen: (step: number) => void }

/** 급한 주문 편지를 푸는 창. 채점용 파이썬은 편지를 연 동안에만 켜서 섬을 멈추지 않고 메모리도 아낀다. */
export class Letter {
  onPass = () => {}
  /** 제출할 때마다 */
  onTry = () => {}
  /** 채점이 끝났을 때만. 채점기를 못 켠 것은 알리지 않는다. */
  onJudged: (verdict: Verdict, reading: Reading) => Aid | null = () => null
  /** 창이 보이는 동안 몇 초마다. ms: 앞서 알린 뒤 지난 시간, idle: 마지막으로 누르거나 움직인 뒤 지난 시간 */
  onLook: (ms: number, idle: number) => void = () => {}
  onDraft: (code: string) => void = () => {}
  el: HTMLElement
  onClose = () => {}
  private text = el('p', 'exam-say')
  private button = button('btn btn-primary', '제출', () => this.submit())
  private peek = button('btn btn-quiet', '한 단계씩 보기', () => this.openTrace())
  private help = button('btn btn-quiet', HELP_TEXTS.open, () => this.openHelp())
  private helps = el('div', 'exam-help')
  private aid: Aid | null = null
  private tracing = new TraceRun()
  private trace = createTrace({ close: () => this.traceClosed(), example: (i) => this.look(i) })
  /** 창을 연 때의 코드. 예시를 바꿔도 같은 코드를 본다. */
  private traced = ''
  private editor: Editor
  private worker: Worker | null = null
  private ready = false
  private passed = false
  private leaving = 0
  private waiting: string | null = null
  /** 시간이 넘었을 때 쓸 이름표 */
  private slow: Reading = { labels: [], habits: [] }
  private paper: Paper
  private timer = 0
  private watch: { stop: () => void; look: () => void } | null = null
  /** 채점용 파이썬을 잇따라 켜지 못한 횟수 */
  private fails = 0

  constructor(draft: string | null, paper = COUPON) {
    this.paper = paper
    const { problem, statement, label } = paper
    const editor = el('div', 'editor')
    this.text.setAttribute('role', 'status')
    this.helps.setAttribute('role', 'status')
    this.setAid(null)
    this.el = el('section', 'exam',
      el('div', 'exam-top', el('h2', '', `${label}: ${problem.title}`), button('btn btn-quiet', '섬으로 돌아가기', () => this.leave())),
      el('div', 'exam-body', el('article', 'exam-text', ...render(statement), ...examples(problem)), el('div', 'exam-code', editor, createKeys((key) => this.editor.type(key)), this.text, this.helps, el('div', 'exam-foot', this.button, this.peek, this.help))))
    this.el.setAttribute('role', 'dialog')
    this.el.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !event.defaultPrevented) this.leave() })
    this.el.setAttribute('aria-label', label)
    this.editor = new Editor(editor, '편지 답 코드', false)
    this.editor.value = draft ?? start(problem)
    this.editor.onChange = (code) => this.onDraft(code)
    this.editor.onApply = () => this.submit()
  }

  /** fresh: 아직 한 번도 내지 않은 문제인지 */
  open(fresh: boolean) {
    this.say(`못 풀어도 손해는 없어요. 섬은 계속 일해요. 여기서는 시험처럼 자동완성이 꺼져 있어요.${fresh ? ' 실력은 첫 제출로만 재니, 내기 전에 "한 단계씩 보기"로 예시를 돌려 보세요.' : ''}`)
    this.spawn()
    this.watch = watch((ms, idle) => this.onLook(ms, idle))
    queueMicrotask(() => this.editor.focus())
  }

  private leave() {
    this.close()
    this.watch?.look()
    this.watch?.stop()
    this.watch = null
    this.tracing.close()
    this.trace.el.remove()
    this.done()
    this.el.remove()
    this.onClose()
    if (!this.leaving) return
    clearTimeout(this.leaving)
    this.leaving = 0
    this.onPass()
  }

  private setAid(aid: Aid | null) {
    this.aid = aid
    this.helps.replaceChildren()
    this.help.textContent = HELP_TEXTS.open
    this.help.hidden = !aid
  }

  /** 처음 누르면 전에 통한 단계까지, 그 뒤로는 하나씩 연다. */
  private openHelp() {
    const { steps, start, onOpen } = this.aid!, shown = this.helps.childElementCount
    const until = Math.min(shown ? shown + 1 : start, steps.length)
    this.helps.append(...steps.slice(shown, until).map((step) => { const text = el('p', ''); text.append(rich(step)); return text }))
    this.helps.scrollTop = this.helps.scrollHeight
    this.help.textContent = HELP_TEXTS.more
    this.help.hidden = until === steps.length
    if (this.help.hidden) this.editor.focus()
    onOpen(until)
  }

  private openTrace() {
    this.traced = this.editor.value
    document.body.append(this.trace.el)
    // 뒤에 있는 편지 창으로 초점이 넘어가지 않게 한다.
    this.el.inert = true
    this.look(0)
    this.trace.open()
  }

  private look(example: number) {
    const { problem } = this.paper, value = { title: problem.title, code: this.traced, examples: exampleTexts(problem), example }
    this.trace.set({ ...value, steps: null })
    this.tracing.onDone = (made) => this.trace.set({ ...value, ...made })
    this.tracing.run(this.traced, problem, example)
  }

  private traceClosed() {
    this.tracing.close()
    this.el.inert = false
    this.peek.focus()
  }

  private say(message: string, tone = '') {
    this.text.className = `exam-say ${tone}`
    this.text.replaceChildren(rich(message))
  }

  private spawn() {
    this.close()
    const worker = (this.worker = new Worker(new URL('./judge.worker.ts', import.meta.url), { type: 'module' }))
    worker.onmessage = ({ data }) => {
      if (worker !== this.worker) return
      if (data.type === 'ready') { this.ready = true; if (this.waiting !== null) this.send() }
      if (data.type === 'reading') this.slow = data.reading
      if (data.type === 'case') {
        this.limit(data.limitMs + 2000)
        if (data.total) this.say(`확인하는 중이에요. ${data.index}/${data.total}`)
      }
      if (data.type === 'result') this.finish(data)
      if (data.type === 'broken') this.fail()
    }
    worker.onerror = (event) => { event.preventDefault(); if (worker === this.worker) this.fail() }
  }

  private fail() {
    this.close()
    // 연결이 잠깐 끊긴 것일 수 있어 두 번은 저절로 다시 켠다. 낸 답은 그대로 들고 있는다.
    if (this.fails++ < 2) {
      if (this.waiting !== null) this.say('연결을 다시 해 보고 있어요.')
      setTimeout(() => { if (!this.worker && this.el.isConnected) this.spawn() }, this.fails * 800)
      return
    }
    this.done()
    this.say('채점하는 파이썬을 켜지 못했어요. 연결을 보고 다시 제출해 주세요.', 'bad')
  }

  private submit() {
    if (this.waiting !== null || this.passed) return
    this.waiting = this.editor.value
    this.watch?.look()
    this.onTry()
    this.fails = 0
    this.button.disabled = true
    this.editor.showProblem(null)
    this.say('확인할 준비를 하는 중이에요.')
    if (!this.worker) this.spawn()
    if (this.ready) this.send()
  }

  private send() {
    const { problem: { id, function: name, examples }, statement } = this.paper
    this.worker!.postMessage({ code: this.waiting, id, function: name, examples, statement })
  }

  private limit(ms: number) {
    clearTimeout(this.timer)
    this.timer = window.setTimeout(() => {
      this.done()
      this.setAid(this.onJudged('slow', this.slow))
      this.spawn()
      this.say('시간이 넘어서 멈췄어요. 끝나지 않는 반복이나, 같은 것을 여러 번 찾는 곳이 있는지 보세요.', 'bad')
    }, ms)
  }

  private finish({ verdict, line, message, reading }: { verdict: Verdict; line: number | null; message: string; reading: Reading }) {
    this.done()
    this.setAid(this.onJudged(verdict, reading))
    this.say(`${line ? `${line}째 줄: ` : ''}${message}`, verdict === 'pass' ? 'good' : 'bad')
    this.editor.showProblem(verdict === 'pass' ? null : { line, message })
    if (verdict !== 'pass') return
    this.passed = true
    this.button.disabled = this.peek.disabled = true
    // 보상과 깃발은 섬에서 봐야 하니 잠깐 뒤 창을 닫는다.
    this.leaving = window.setTimeout(() => this.leave(), 1400)
  }

  private done() {
    clearTimeout(this.timer)
    this.waiting = null
    this.button.disabled = false
  }

  private close() {
    this.worker?.terminate()
    this.worker = null
    this.ready = false
    clearTimeout(this.timer)
  }
}

const LOOK_MS = 5000

/** 문제를 보고 있는 시간을 잰다. 화면이 가려진 동안은 세지 않는다. */
function watch(tell: (ms: number, idle: number) => void) {
  let last = performance.now(), touched = last
  const over = new AbortController()
  const touch = () => { touched = performance.now() }
  for (const kind of ['keydown', 'pointerdown', 'pointermove', 'wheel', 'scroll']) document.addEventListener(kind, touch, { capture: true, passive: true, signal: over.signal })
  const look = () => {
    const now = performance.now()
    if (!document.hidden) tell(Math.round(now - last), now - touched)
    last = now
  }
  document.addEventListener('visibilitychange', () => { last = performance.now() }, { signal: over.signal })
  const timer = setInterval(look, LOOK_MS)
  return { look, stop() { clearInterval(timer); over.abort() } }
}

/** 문제 설명에 쓰는 만큼만 읽는 작은 마크다운(제목, 목록, 문단, 굵게, 코드) */
function render(source: string) {
  const inline = (line: string) => line.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part) =>
    part.startsWith('`') ? el('code', '', part.slice(1, -1))
      : part.startsWith('**') ? el('strong', '', part.slice(2, -2)) : part)
  return source.replaceAll('\r', '').split(/\n\n+/).slice(1).map((block) => {
    if (block.startsWith('## ')) return el('h3', '', block.slice(3))
    if (block.startsWith('- ')) return el('ul', '', ...block.trim().split('\n').map((line) => el('li', '', ...inline(line.slice(2)))))
    if (/^1\. /.test(block)) return el('ol', '', ...block.trim().split('\n').map((line) => el('li', '', ...inline(line.replace(/^\d+\. /, '')))))
    return el('p', '', ...inline(block.trim()))
  })
}

function examples(problem: Paper['problem']) {
  return problem.examples.flatMap(({ args, expected, explain }, i) => [
    el('h3', '', `예시 ${i + 1}`),
    el('pre', '', args.map((value, j) => `${problem.params[j].name} = ${JSON.stringify(value)}`).join('\n') + `\n답: ${JSON.stringify(expected)}`),
    el('p', '', explain)
  ])
}
