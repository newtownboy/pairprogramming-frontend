import {
  bestPath, canCompare, daysBetween, percentOf, recentDays, recordRiver, recordShip, riverOf, sendShip, shipHere, shipOrder, SHIP_DAYS, smallRiverOf, startOf, dayOf,
  type Daily, type DayRiver, type ShipOrder
} from '../engine/daily.ts'
import type { TrialResult } from '../engine/trial.ts'
import { DAILY_MISSED, DAILY_TEXTS, hintSteps, RIVER_FIRST_CODE, RIVER_GUIDE, RIVER_TEXTS, SHIP_FIRST_CODE, SHIP_GUIDE, SHIP_TEXTS, shareText, SMALL_FIRST_CODE, SMALL_GUIDE, type Entry } from './content/index.ts'
import { Editor } from './editor.ts'
import type { Tried, Trying } from './messages.ts'
import { h, rich } from './ui/dom.ts'
import { icon } from './ui/icons.ts'
import { createKeys } from './ui/keys.ts'
import { createRiver } from './ui/river.ts'

/** small: 첫 섬에서 타는 작은 물길 */
export type PierTab = 'river' | 'small' | 'ship'
const riverAt = (tab: PierTab, day: string) => tab === 'small' ? smallRiverOf(day) : riverOf(day)
const FIRST_CODES: Record<PierTab, string> = { river: RIVER_FIRST_CODE, small: SMALL_FIRST_CODE, ship: SHIP_FIRST_CODE }
const GUIDES: Record<PierTab, Entry[]> = { river: RIVER_GUIDE, small: SMALL_GUIDE, ship: SHIP_GUIDE }

type Asks = {
  /** 코드를 섬의 Worker로 보낸다. 보낼 수 없으면 false */
  run(message: Trying): boolean
  /** 섬에서 쓰던 해류 코드. 없으면 null */
  islandCode(): string | null
  /** 지금 열려 있는 것 */
  open(): PierTab[]
  send(sent: { id: string; amount: number }): boolean
  keep(): void
  close(): void
}

/** 섬과 따로, 한 번에 돌려 보는 창. 오늘의 물길과 교역 배가 함께 쓴다. */
export class Pier {
  el: HTMLElement
  private daily: Daily
  private asks: Asks
  private tab: PierTab
  /** 창을 연 날. 열어 둔 채 자정이 지나도 보던 물길은 바뀌지 않는다. */
  private days = recentDays(Date.now())
  private river: DayRiver
  private order: ShipOrder
  private hints = 0
  /** 휴대폰에서는 코드 칸이 바로 보이게 접어 둔다. */
  private guideOpen = matchMedia('(min-width: 761px)').matches
  private busy = false
  private playing = 0
  /** 가장 좋은 길을 겹쳐 보고 있는지. 물길을 바꾸면 다시 끈다. */
  private comparing = false
  /** 그림에 지금 보이는 만큼의 길 */
  private shown: { lane: number; shells: number }[] = []
  private loaded: number[] = []
  private title = h('h2')
  private side = h('article', { class: 'exam-text' })
  private board = createRiver()
  private legend = h('p', { class: 'pier-legend' })
  private text = h('p', { class: 'exam-say', role: 'status' })
  private output = h('pre', { class: 'output', tabindex: '0', 'aria-label': 'print 결과', hidden: true })
  private go = h('button', { class: 'btn btn-primary', type: 'button', onclick: () => this.run() })
  private more = h('div', { class: 'pier-more' })
  private host = h('div', { class: 'editor' })
  private editor: Editor

  constructor(daily: Daily, tab: PierTab, asks: Asks) {
    this.daily = daily
    this.asks = asks
    this.tab = tab
    this.river = riverAt(tab, this.days[0])
    this.order = shipOrder(daily.ship.number)
    this.editor = new Editor(this.host, '부두에서 돌려 볼 코드')
    this.el = h('section', { class: 'exam pier', role: 'dialog', 'aria-label': '부두' },
      h('div', { class: 'exam-top' }, this.title, h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => this.close() }, '섬으로 돌아가기')),
      h('div', { class: 'exam-body' }, this.side, h('div', { class: 'exam-code' }, this.host, createKeys((key) => this.editor.type(key)), this.output, h('div', { class: 'pier-foot' }, this.text, this.go, this.more))))
    this.el.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !event.defaultPrevented) this.close() })
    this.editor.onApply = () => this.run()
    this.show(tab)
  }

  focus() { this.editor.focus() }

  close() {
    this.playing++
    this.el.remove()
    this.asks.keep()
    this.asks.close()
  }

  private show(tab: PierTab) {
    this.tab = tab
    this.el.classList.toggle('is-small', tab === 'small')
    if (tab !== 'ship') this.river = riverAt(tab, this.river.day)
    this.hints = 0
    this.comparing = false
    this.loaded = []
    this.playing++
    // 앞 창의 코드를 바꾸는 동안 다른 쪽 코드로 적히지 않게 한다.
    this.editor.onChange = () => {}
    this.editor.guide = GUIDES[tab]
    this.editor.value = this.code(tab) ?? FIRST_CODES[tab]
    this.editor.onChange = (code) => {
      if (tab === 'river') this.daily.riverCode = code
      else if (tab === 'small') this.daily.smallCode = code
      else this.daily.ship.code = code
    }
    this.editor.showProblem(null)
    this.say(this.away() ? DAILY_TEXTS.shipAway : DAILY_TEXTS[tab].text)
    this.print([])
    this.draw()
  }

  private code(tab: PierTab) { return tab === 'river' ? this.daily.riverCode : tab === 'small' ? this.daily.smallCode : this.daily.ship.code }
  /** 지금 보는 물길의 날짜별 기록 */
  private rides() { return this.tab === 'small' ? this.daily.small : this.daily.river }
  private words() { return this.tab === 'ship' ? SHIP_TEXTS[this.order.kind] : RIVER_TEXTS[this.river.kind] }
  private away() { return this.tab === 'ship' && !shipHere(this.daily, Date.now()) }

  private say(message: string, tone = '') {
    this.text.className = `exam-say ${tone}`
    this.text.replaceChildren(rich(message))
  }

  private print(lines: string[]) {
    this.output.hidden = !lines.length
    this.output.textContent = lines.slice(-12).join('\n')
  }

  // --- 돌리기 ---------------------------------------------------------------

  private run() {
    if (this.busy || this.away()) return
    const message: Trying = this.tab === 'ship' ? { type: 'try', of: 'ship', number: this.order.number, code: this.editor.value } : { type: 'try', of: this.tab, day: this.river.day, code: this.editor.value }
    if (!this.asks.run(message)) return this.say('섬이 아직 깨어나는 중이에요. 조금 뒤에 다시 눌러 주세요.', 'bad')
    this.busy = this.go.disabled = true
    this.editor.showProblem(null)
    this.say('코드를 돌려 보고 있어요.')
  }

  /** 섬이 답을 주지 못하고 꺼졌을 때 */
  lost() {
    if (!this.busy) return
    this.busy = this.go.disabled = false
    this.say('끝나지 않는 계산이 있는 것 같아 멈췄어요. 반복이 끝나는 때가 있는지, 너무 큰 수를 쓰는 곳이 있는지 봐 주세요.', 'bad')
  }

  /** better는 지금까지의 기록을 넘었는지. 기록은 창이 닫혀 있어도 남게 play/news.ts가 적는다. */
  hear({ of, day, number, result }: Tried, better: boolean) {
    this.busy = this.go.disabled = false
    if (of !== this.tab || (of === 'ship' ? number !== this.order.number : day !== this.river.day)) return this.draw()
    this.editor.showProblem(result.problem)
    this.print(result.output)
    if (of !== 'ship') void this.replay(result as TrialResult<{ lane: number; shells: number }>, better)
    else {
      this.loaded = (result.moves as { id: number }[]).map((each) => each.id)
      this.draw()
      this.judge(result, better)
    }
  }

  private judge({ score, best, problem, endless, missed, moves }: TrialResult, better: boolean) {
    const river = this.tab !== 'ship', percent = percentOf(score, best)
    const unit = river || this.order.kind !== 'many' ? '조개' : ''
    const got = river ? `조개 ${count(score)}개` : this.order.kind === 'many' ? `짐 ${score}개` : `값 ${count(score)}${unit}`
    const lines = [problem && `${problem.line ? `${problem.line}째 줄: ` : ''}${problem.message.replace(/ 반복 안에 `harvest.*/, ' 반복이 끝나는 때가 있는지 봐 주세요.')}`, endless && DAILY_TEXTS.endless]
    if (moves.length || !problem) {
      lines.push(`${got}, 가장 좋은 ${river ? '길' : '짐'}의 ${percent}%예요.`)
      if (score === best) lines.push(river ? DAILY_TEXTS.best : DAILY_TEXTS.bestLoad)
      else if (better) lines.push(DAILY_TEXTS.better)
      if (river && !problem && !endless && moves.length < this.river.sea[0].length) lines.push(DAILY_TEXTS.short)
      lines.push(...Object.keys(missed).map((why) => DAILY_MISSED[why]))
    }
    this.say(lines.filter(Boolean).join(' '), problem || endless ? 'bad' : better || score === best ? 'good' : '')
  }

  /** 답은 벌써 나왔지만, 어디로 갔는지 볼 수 있게 한 칸씩 떠내려간다. */
  private async replay(result: TrialResult<{ lane: number; shells: number }>, better: boolean) {
    const mine = ++this.playing, { moves } = result
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    this.drawRiver([])
    this.board.el.scrollIntoView({ block: 'nearest' })
    for (let i = still ? moves.length : 1; i <= moves.length; i++) {
      this.drawRiver(moves.slice(0, i))
      await new Promise((next) => setTimeout(next, 110))
      if (mine !== this.playing) return
    }
    this.draw(moves)
    this.judge(result, better)
  }

  private drawRiver(moves: { lane: number; shells: number }[]) {
    const other = this.comparing ? bestPath(this.river) : null
    this.shown = moves
    this.legend.hidden = !other
    if (other) this.legend.replaceChildren(h('span', {}, h('i', { class: 'is-mine' }), '색칠한 칸: 내 길'), h('span', {}, h('i', { 'aria-hidden': 'true' }, '◆'), '마름모와 점선: 가장 좋은 길'), h('span', { class: 'sr' }, `. 물길 번호는 차례로 ${other.join(', ')}`))
    this.board.set({
      name: '토리', title: this.river.day === this.days[0] ? DAILY_TEXTS[this.tab].title : `${dayName(this.river.day)}의 물길`, sea: this.river.sea, path: moves.map((each) => each.lane),
      // 떠나기 전에는 가운데 물길의 왼쪽 끝에 걸쳐 둔다.
      x: moves.length ? moves.length - 1 : -0.4, y: moves.at(-1)?.lane ?? startOf(this.river.sea), got: moves.reduce((sum, each) => sum + each.shells, 0), need: this.river.best, other
    })
  }

  // --- 그리기 ---------------------------------------------------------------

  private draw(moves: { lane: number; shells: number }[] = []) {
    const { title, text, hint } = this.words(), open = this.asks.open(), river = this.tab !== 'ship', away = this.away()
    this.title.textContent = DAILY_TEXTS[this.tab].title
    const tabs = open.length > 1 && h('div', { class: 'pier-tabs' }, ...open.map((each) => this.pick(DAILY_TEXTS[each].title, each === this.tab, () => this.show(each))))
    const steps = hintSteps(hint), seen = steps.slice(0, this.hints)
    if (river) this.drawRiver(moves)
    const focused = this.side.contains(document.activeElement)
    this.side.replaceChildren(...[
      tabs,
      river && h('div', { class: 'pier-tabs', role: 'group', 'aria-label': '날짜' }, ...this.days.map((day, i) => this.pick(dayLabel(day, i), day === this.river.day, () => { this.river = riverAt(this.tab, day); this.show(this.tab) }, this.record(day)))),
      away ? h('p', {}, this.wait()) : h('h3', {}, title),
      !away && h('p', {}, rich(text)),
      this.tab === 'small' && h('div', { class: 'pier-count', 'aria-hidden': 'true' }, ...this.river.sea[0].map((_, x) => h('span', {}, x ? x : 'x = 0'))),
      river ? this.board.el : !away && this.drawGoods(),
      river && this.legend,
      ...away ? [] : [
        ...seen.map((each) => h('p', { class: 'pier-hint' }, rich(each === hint.example ? `\`${each}\`` : each))),
        this.hints < steps.length && h('button', { class: 'btn btn-quiet small', type: 'button', onclick: () => { this.hints++; this.draw(moves) } }, icon('hint', 18), this.hints ? '힌트 더 보기' : '힌트')
      ],
      h('details', { open: this.guideOpen, ontoggle: (event: Event) => { this.guideOpen = (event.target as HTMLDetailsElement).open } }, h('summary', {}, '여기서 쓰는 명령'), h('dl', { class: 'pier-guide' }, ...GUIDES[this.tab].flatMap((each) => [h('dt', {}, h('code', {}, each.call)), h('dd', {}, rich(`${each.text} ${each.when} ${each.more}`))])))
    ].filter((each) => each instanceof Node))
    // 누른 단추를 새로 그려도 자판으로 이어서 다닐 수 있게 한다.
    if (focused) (this.side.querySelector<HTMLElement>('button.small') ?? this.go).focus({ preventScroll: true })
    this.go.textContent = river ? '떠나기' : '실어 보기'
    this.go.hidden = away
    this.drawMore()
  }

  private drawMore() {
    const buttons: (HTMLElement | false)[] = []
    if (this.tab !== 'ship') {
      const mine = this.rides()[this.river.day], code = this.tab === 'river' ? this.asks.islandCode() : null
      buttons.push(code !== null && code !== this.editor.value && h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => { this.editor.value = code; this.drawMore() } }, '섬의 코드 넣기'))
      buttons.push(canCompare(mine) && h('button', { class: 'btn btn-quiet pier-compare', type: 'button', onclick: () => this.compare() }, this.comparing ? DAILY_TEXTS.compareOff : DAILY_TEXTS.compare))
      buttons.push(Boolean(mine) && h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => void this.copy() }, '기록 복사'))
    } else if (!this.away() && this.daily.ship.best) {
      buttons.push(h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => this.sendAway() }, '가장 잘 실은 짐으로 보내기', icon('shell', 20), count(this.pay())))
    }
    this.more.replaceChildren(...buttons.filter((each) => each instanceof Node))
  }

  private compare() {
    this.comparing = !this.comparing
    this.drawRiver(this.shown)
    this.drawMore()
    this.board.el.scrollIntoView({ block: 'nearest' })
    this.more.querySelector<HTMLElement>('.pier-compare')?.focus({ preventScroll: true })
  }

  private pay() { return sendShip(structuredClone(this.daily), Date.now())?.amount ?? 0 }

  private pick(name: string, on: boolean, act: () => void, small = '') {
    return h('button', { type: 'button', class: 'pier-tab', 'aria-pressed': String(on), onclick: () => { if (!this.busy) act() } }, name, small && h('small', {}, small))
  }

  private record(day: string) {
    const mine = this.rides()[day]
    return mine ? `${percentOf(mine.got, riverAt(this.tab, day).best)}%` : ''
  }

  private wait() {
    const { sentOn } = this.daily.ship
    return sentOn ? `다음 배는 ${SHIP_DAYS - daysBetween(sentOn, dayOf(Date.now()))}일 뒤에 와요.` : ''
  }

  private drawGoods() {
    const { goods, room, most, kind } = this.order, on = goods.filter((each) => this.loaded.includes(each.id))
    const weight = on.reduce((sum, each) => sum + each.weight, 0), price = on.reduce((sum, each) => sum + each.price, 0)
    return h('div', { class: 'pier-goods' },
      h('p', {}, `무게 ${weight} / ${room}`, kind === 'price' ? '' : `, 짐 ${on.length}${kind === 'few' ? ` / ${most}` : ''}개`, kind === 'many' ? '' : `, 값 ${count(price)}`),
      h('table', {}, h('thead', {}, h('tr', {}, ...['번호', '이름', '값', '무게'].map((each) => h('th', { scope: 'col' }, each)))),
        h('tbody', {}, ...goods.map((each) => h('tr', { class: this.loaded.includes(each.id) ? 'is-on' : '' }, h('td', {}, each.id), h('td', {}, each.name, this.loaded.includes(each.id) && h('span', { class: 'sr' }, ' 실었어요')), h('td', {}, each.price), h('td', {}, each.weight))))))
  }

  private async copy() {
    const { day, kind, best } = this.river, { got, tries } = this.rides()[day]
    const text = shareText({ day, kind, got, best, percent: percentOf(got, best), tries })
    try {
      await navigator.clipboard.writeText(text)
      this.say(DAILY_TEXTS.copied)
    } catch {
      // 복사를 막은 브라우저에서는 직접 고를 수 있게 글을 보여 준다.
      this.say('여기서는 복사할 수 없어요. 아래 글을 직접 골라 복사해 주세요.')
      this.print(text.split('\n'))
    }
  }

  private sendAway() {
    if (this.busy) return
    const next = structuredClone(this.daily), sent = sendShip(next, Date.now())
    if (!sent) return
    // 섬이 받을 수 있을 때만 배를 떠나보낸다.
    if (!this.asks.send(sent)) return this.say('섬이 아직 깨어나는 중이에요. 조금 뒤에 다시 눌러 주세요.', 'bad')
    this.daily.ship = next.ship
    this.close()
  }
}

/** 결과를 기록에 적는다. 지난 기록을 넘었으면 true. 처음 남긴 기록은 넘은 것이 아니다. */
export function record(daily: Daily, { of, day, number, result }: Tried) {
  // 읽을 수 없는 코드는 한 번 탄 것으로 치지 않는다.
  if (result.problem && !result.moves.length) return false
  if (of !== 'ship') {
    const again = Boolean(daily[of][day!])
    return recordRiver(daily, day!, result, of) && again
  }
  // 돌리는 사이에 배를 보냈으면 다음 배의 기록으로 적지 않는다.
  if (number !== daily.ship.number) return false
  const again = daily.ship.best > 0
  return recordShip(daily, result) && again
}

const count = (value: number) => value.toLocaleString('ko-KR')
const dayName = (day: string) => `${Number(day.slice(5, 7))}월 ${Number(day.slice(8))}일`
const dayLabel = (day: string, ago: number) => ago === 0 ? '오늘' : ago === 1 ? '어제' : `${Number(day.slice(5, 7))}/${Number(day.slice(8))}`
