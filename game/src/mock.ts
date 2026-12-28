import type { Habits, Reading } from '../engine/habits.ts'
import { answer, finishMock, passTime, review, type Mock } from '../engine/mock.ts'
import { judged, look, openProblem, PROBLEMS, type Skill } from '../engine/skill.ts'
import { backText, KIND_NAMES, MOCK_TEXTS } from './content/index.ts'
import { Editor } from './editor.ts'
import { Judge } from './judge.ts'
import type { Paper } from './papers.ts'
import { firstCode, paperText } from './statement.ts'
import { h, rich, say } from './ui/dom.ts'
import { createKeys } from './ui/keys.ts'
import { watch } from './watch.ts'

type Page = { text: HTMLElement; host: HTMLElement; editor: Editor }

/** 모의고사 창. 답이 맞았는지는 끝난 뒤에만 보여 준다. */
export class MockExam {
  el: HTMLElement
  private mock: Mock
  private skill: Skill
  private habits: Habits
  private papers: Paper[]
  private asks: { keep(): void; close(): void }
  private pages = new Map<number, Page>()
  private judge = new Judge()
  /** 지금 채점하는 것이 낸 답인지, 예시만 돌려 보는 것인지 */
  private sending = false
  private watching: ReturnType<typeof watch> | null = null
  private clock = h('strong', { class: 'mock-clock', role: 'timer' })
  private tabs = h('div', { class: 'pier-tabs', role: 'group', 'aria-label': '문제 고르기' })
  private side = h('div', { class: 'exam-text' })
  private host = h('div', { class: 'mock-host' })
  private text = h('p', { class: 'exam-say', role: 'status' })
  private send = h('button', { class: 'btn btn-primary', type: 'button', onclick: () => this.run(false) }, '제출')
  private check = h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => this.run(true) }, '예시로 확인')
  private end = h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => this.ask() }, '끝내기')
  private sure = h('div', { class: 'mock-sure', hidden: true },
    h('span', {}, MOCK_TEXTS.sure),
    h('button', { class: 'btn btn-quiet small', type: 'button', onclick: () => this.finish() }, '끝내고 결과 보기'),
    h('button', { class: 'btn btn-quiet small', type: 'button', onclick: () => { this.sure.hidden = true; this.end.focus() } }, '계속 풀기'))
  private body: HTMLElement

  constructor(mock: Mock, skill: Skill, habits: Habits, papers: Paper[], asks: { keep(): void; close(): void }) {
    this.mock = mock
    this.skill = skill
    this.habits = habits
    this.papers = papers
    this.asks = asks
    this.body = h('div', { class: 'exam-body' }, this.side, h('div', { class: 'exam-code' }, this.host, createKeys((key) => this.page().editor.type(key)), h('div', { class: 'pier-foot' }, this.text, this.send, this.check)))
    this.el = h('section', { class: 'exam pier mock', role: 'dialog', 'aria-label': MOCK_TEXTS.title },
      h('div', { class: 'exam-top' }, h('h2', {}, MOCK_TEXTS.title), this.clock, this.end, h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => this.close() }, '섬으로 돌아가기')),
      this.sure, this.body)
    this.el.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !event.defaultPrevented) this.close() })
    this.judge.onNews = (text) => this.say(this.sending ? '제출한 답을 받는 중이에요.' : text)
    this.judge.onResult = ({ verdict, line, message, reading }) => {
      if (this.sending) this.took(verdict === 'pass', reading)
      else {
        this.say(`${line ? `${line}째 줄: ` : ''}${message}`, verdict === 'pass' ? 'good' : 'bad')
        this.page().editor.showProblem(verdict === 'pass' ? null : { line, message })
      }
      this.draw()
    }
    this.judge.onBroken = () => { this.say('파이썬을 켜지 못했어요. 연결을 보고 다시 눌러 주세요.', 'bad'); this.draw() }
  }

  open() {
    if (this.mock.over) return this.showResult()
    this.judge.open()
    this.watching = watch((ms, idle) => this.tick(ms, idle), 1000)
    this.show(this.mock.at)
  }

  close() {
    this.leave()
    this.el.remove()
    this.asks.keep()
    this.asks.close()
  }

  private leave() {
    // 마지막으로 잴 때 시간이 다 되어도 다시 끝내러 오지 않게 먼저 비운다.
    const { watching } = this
    this.watching = null
    watching?.look()
    watching?.stop()
    this.judge.close()
  }

  private get id() { return this.mock.ids[this.mock.at] }

  private tick(ms: number, idle: number) {
    look(this.skill, this.id, ms, idle)
    passTime(this.mock, ms)
    this.drawClock()
    // 시간 안에 낸 답은 채점이 끝날 때까지 기다린다.
    if (!this.mock.left && !(this.judge.busy && this.sending) && this.watching) this.finish()
  }

  private page() {
    const { at } = this.mock
    let page = this.pages.get(at)
    if (!page) {
      const host = h('div', { class: 'editor' }), editor = new Editor(host, `문제 ${at + 1} 답 코드`, false), id = this.id
      editor.value = this.mock.drafts[id] ?? firstCode(this.papers[at].problem)
      editor.onChange = (code) => { if (this.mock.sent[id] === undefined) this.mock.drafts[id] = code }
      editor.onApply = () => this.run(true)
      this.pages.set(at, page = { text: paperText(this.papers[at]), host, editor })
    }
    return page
  }

  private show(at: number) {
    this.watching?.look()
    this.mock.at = at
    openProblem(this.skill, this.id, Date.now())
    const { text, host, editor } = this.page()
    this.side.replaceChildren(this.tabs, h('h3', {}, this.papers[at].problem.title), ...text.childNodes.length ? [text] : [])
    this.side.scrollTop = 0
    this.host.replaceChildren(host)
    this.say(this.mock.sent[this.id] === undefined ? MOCK_TEXTS.once : MOCK_TEXTS.sent)
    this.draw()
    this.asks.keep()
    editor.focus()
  }

  private draw() {
    const { ids, at, sent } = this.mock, busy = this.judge.busy
    this.tabs.replaceChildren(...ids.map((id, i) => h('button', { type: 'button', class: 'pier-tab', 'aria-pressed': String(i === at), disabled: busy, onclick: () => this.show(i) }, `문제 ${i + 1}`, sent[id] !== undefined && h('small', {}, '냄'))))
    this.send.disabled = this.check.disabled = busy || sent[this.id] !== undefined
    this.end.disabled = busy
    this.drawClock()
  }

  private drawClock() {
    const { left } = this.mock, minutes = Math.floor(left / 60000), seconds = String(Math.floor(left / 1000) % 60).padStart(2, '0')
    say(this.clock, minutes >= 5 ? `${Math.ceil(left / 60000)}분 남음` : `${minutes}:${seconds} 남음`)
    this.clock.classList.toggle('is-short', minutes < 5)
  }

  private say(message: string, tone = '') {
    this.text.className = `exam-say ${tone}`
    this.text.replaceChildren(rich(message))
  }

  private run(only: boolean) {
    if (this.judge.busy || this.mock.over || this.mock.sent[this.id] !== undefined) return
    this.watching?.look()
    const { editor } = this.page()
    this.sending = !only
    editor.showProblem(null)
    this.judge.run(editor.value, this.papers[this.mock.at], only)
    this.draw()
  }

  private took(right: boolean, reading: Reading) {
    // 처음 제출하는 글이면 아직 적히지 않았을 수 있다.
    this.mock.drafts[this.id] = this.page().editor.value
    answer(this.mock, this.id, right, reading)
    judged(this.skill, this.id, right, Date.now())
    this.asks.keep()
    this.say(MOCK_TEXTS.sent)
    if (this.mock.ids.every((id) => this.mock.sent[id] !== undefined)) queueMicrotask(() => this.finish())
  }

  private ask() {
    this.sure.hidden = false
    this.sure.querySelector('button')!.focus()
  }

  private finish() {
    this.leave()
    finishMock(this.mock, this.skill, this.habits, Date.now())
    this.asks.keep()
    this.showResult()
  }

  private showResult() {
    const { ids, sent, found } = this.mock, kinds = review(this.mock)
    this.sure.hidden = this.end.hidden = this.clock.hidden = true
    const rows = ids.map((id, i) => {
      const spent = this.skill[id]?.spent
      return h('div', {}, h('dt', {}, `${i + 1}. ${this.papers[i].problem.title}`),
        h('dd', { class: sent[id] ? 'is-right' : '' }, `${sent[id] === undefined ? '내지 않았어요' : sent[id] ? '맞았어요' : '틀렸어요'} · ${KIND_NAMES[PROBLEMS[id][0]]}${spent == null ? '' : ` · ${Math.max(1, Math.round(spent / 60000))}분`}`,
          ...sent[id] ? [] : (found[id]?.labels ?? []).map((each) => { const { title, why } = backText(id, each); return h('p', { class: 'exam-why' }, h('strong', {}, title), rich(why)) })))
    })
    this.body.replaceChildren(h('article', { class: 'exam-text mock-result', tabindex: -1 },
      h('p', {}, MOCK_TEXTS.done(ids.filter((id) => sent[id]).length)),
      h('dl', { class: 'skill-rows' }, ...rows),
      h('h3', {}, '다음에 볼 유형'),
      h('p', {}, kinds.length ? MOCK_TEXTS.next(kinds.map((kind) => KIND_NAMES[kind])) : MOCK_TEXTS.all)))
    this.body.classList.add('is-result')
    this.body.querySelector<HTMLElement>('.mock-result')!.focus()
  }
}
