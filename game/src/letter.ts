import problem from '../problems/coupon-use/problem.json'
import statement from '../problems/coupon-use/statement.md?raw'
import type { Reading, Verdict as Judged } from '../engine/habits.ts'
import { lookBack } from '../engine/help.ts'
import { BACK_TEXTS, backText, HELP_TEXTS } from './content/help.ts'
import { button, el } from './dom.ts'
import { Editor } from './editor.ts'
import { Judge, type Verdict } from './judge.ts'
import type { Paper } from './papers.ts'
import { firstCode, paperText } from './statement.ts'
import { exampleTexts } from './trace.ts'
import { rich } from './ui/dom.ts'
import { createKeys } from './ui/keys.ts'
import { createTrace } from './ui/trace.ts'
import { watch } from './watch.ts'

/** 첫 섬의 급한 주문. 갈림길 섬의 편지는 papers.ts에서 읽어 넘긴다. */
const COUPON: Paper = { problem, statement, label: '급한 주문' }

/** 하나씩 여는 도움말. start: 처음부터 열어 둘 단계, onOpen: 연 단계 */
export type Aid = { steps: string[]; start: number; onOpen: (step: number) => void }

/** 급한 주문 편지를 푸는 창 */
export class Letter {
  onPass = () => {}
  /** 제출할 때마다 */
  onTry = () => {}
  /** 채점이 끝났을 때만. 채점기를 못 켠 것은 알리지 않는다. */
  onJudged: (verdict: Judged, reading: Reading, hidden: boolean) => Aid | null = () => null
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
  private trace = createTrace({ close: () => this.traceClosed(), example: (i) => this.look(i) })
  /** 창을 연 때의 코드. 예시를 바꿔도 같은 코드를 본다. */
  private traced = ''
  private editor: Editor
  private judge = new Judge()
  private passed = false
  private leaving = 0
  /** 이번에 창을 열고 막힌 답의 이름표 */
  private misses: Reading[] = []
  /** 전에 이미 막힌 적이 있는지 */
  private before = false
  private paper: Paper
  private watch: { stop: () => void; look: () => void } | null = null

  constructor(draft: string | null, paper = COUPON) {
    this.paper = paper
    const { problem, label } = paper
    const editor = el('div', 'editor')
    this.text.setAttribute('role', 'status')
    this.helps.setAttribute('role', 'status')
    this.setAid(null)
    const close = button('btn btn-quiet', '', () => this.leave())
    close.append(el('span', 'if-wide', '섬으로 돌아가기'), el('span', 'if-narrow', '닫기'))
    this.el = el('section', 'exam',
      el('div', 'exam-top', el('h2', '', `${label}: ${problem.title}`), close),
      el('div', 'exam-body', paperText(paper), el('div', 'exam-code', editor, createKeys((key) => this.editor.type(key)), el('div', 'exam-told', this.text, this.helps), el('div', 'exam-foot', this.button, this.peek, this.help))))
    this.el.setAttribute('role', 'dialog')
    this.el.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !event.defaultPrevented) this.leave() })
    this.el.setAttribute('aria-label', label)
    this.editor = new Editor(editor, '편지 답 코드', false)
    this.editor.value = draft ?? firstCode(problem)
    this.editor.onChange = (code) => this.onDraft(code)
    this.editor.onApply = () => this.submit()
    this.judge.onNews = (text) => this.say(text)
    this.judge.onResult = (result) => this.finish(result)
    this.judge.onBroken = () => {
      this.button.disabled = this.peek.disabled = false
      this.say('채점하는 파이썬을 켜지 못했어요. 연결을 보고 다시 제출해 주세요.', 'bad')
    }
  }

  /** fresh: 아직 한 번도 내지 않은 문제인지 */
  open(fresh: boolean) {
    this.before = !fresh
    this.misses = []
    this.say(`못 풀어도 손해는 없어요. 섬은 계속 일해요. 여기서는 시험처럼 자동완성이 꺼져 있어요.${fresh ? ' 실력은 첫 제출로만 재니, 내기 전에 "한 단계씩 보기"로 예시를 돌려 보세요.' : ''}`)
    this.judge.open()
    this.watch = watch((ms, idle) => this.onLook(ms, idle))
    queueMicrotask(() => this.editor.focus())
  }

  private leave() {
    this.judge.close()
    this.watch?.look()
    this.watch?.stop()
    this.watch = null
    if (this.showBack()) return
    this.trace.el.remove()
    this.button.disabled = this.peek.disabled = false
    this.el.remove()
    this.onClose()
    if (!this.leaving) return
    clearTimeout(this.leaving)
    this.leaving = 0
    this.onPass()
  }

  /** 유리병 편지에서 한 실수를 창을 닫기 전에 한 번 보여 준다. 보여 줄 것이 있으면 true */
  private showBack() {
    const { id } = this.paper.problem, found = lookBack(id, this.misses, this.before, this.passed)
    this.misses = []
    if (!found.length) return false
    // 다 읽고 스스로 닫을 때까지 기다린다.
    clearTimeout(this.leaving)
    const { title, text } = BACK_TEXTS[this.passed ? 'solved' : 'stuck']
    const page = el('article', 'exam-text exam-back', el('h3', '', title), el('p', '', text),
      ...found.map((each) => { const { title, why } = backText(id, each); return el('p', 'exam-why', el('strong', '', title), rich(why)) }),
      button('btn btn-dark', '섬으로 돌아가기', () => this.leave()))
    page.tabIndex = -1
    this.el.querySelector('.exam-body')!.replaceChildren(page)
    page.focus()
    // 이 글을 보다가 탭을 닫아도 푼 것은 남긴다.
    addEventListener('pagehide', () => { if (this.el.isConnected) this.leave() }, { once: true })
    return true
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
    // 좁은 화면에서는 코드 칸을 먼저 맞추고, 그 안에서 방금 연 글까지 내린다.
    this.helps.closest('.exam-code')!.scrollIntoView({ block: 'nearest' })
    this.helps.lastElementChild!.scrollIntoView({ block: 'nearest' })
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
    const { tracing } = this.judge
    tracing.onStart = () => this.trace.set({ ...value, steps: null })
    tracing.onDone = (made) => this.trace.set({ ...value, ...made })
    this.trace.set({ ...value, steps: null, waking: tracing.run(this.traced, problem, example) })
  }

  private traceClosed() {
    this.judge.tracing.close()
    this.el.inert = false
    this.peek.focus()
  }

  private say(message: string, tone = '') {
    this.text.className = `exam-say ${tone}`
    this.text.replaceChildren(rich(message))
  }

  private submit() {
    if (this.judge.busy || this.passed) return
    this.watch?.look()
    this.onTry()
    this.button.disabled = this.peek.disabled = true
    this.editor.showProblem(null)
    this.judge.run(this.editor.value, this.paper)
  }

  private finish({ verdict, line, message, hidden, reading }: Verdict) {
    this.button.disabled = this.peek.disabled = false
    this.setAid(this.onJudged(verdict === 'limit' ? 'slow' : verdict, reading, hidden))
    this.say(`${line ? `${line}째 줄: ` : ''}${message}`, verdict === 'pass' ? 'good' : 'bad')
    this.editor.showProblem(verdict === 'pass' ? null : { line, message })
    if (verdict !== 'pass') return void this.misses.push(reading)
    this.passed = true
    this.button.disabled = this.peek.disabled = true
    // 보상과 깃발은 섬에서 봐야 하니 잠깐 뒤 창을 닫는다.
    this.leaving = window.setTimeout(() => this.leave(), 1400)
  }
}
