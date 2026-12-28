import type { Did, Scene } from '../../engine/rehearsal.ts'
import { h, rich, say } from './dom.ts'
import { icon, toriFace } from './icons.ts'
import './trace.css'

/** 값을 그리는 모양. 모르는 것은 text로 온다. size는 다 못 그릴 때의 진짜 크기 */
export type Shape =
  | { as: 'text'; text: string }
  | { as: 'grid'; rows: string[][]; size: [number, number] }
  | { as: 'row' | 'queue' | 'set'; items: string[]; size: number }
  | { as: 'table'; items: [string, string][]; size: number }

/** 줄 하나를 마친 뒤의 모습 */
export type Step = {
  line: number
  /** 도는 함수의 이름과, 함수 안에서 부른 깊이 */
  name: string
  deep: number
  values: { name: string; shape: Shape }[]
  /** 이 줄이 읽거나 쓴 자리. [이름, 번호나 키, 둘째 번호] */
  spots: [string, ...(number | string)[]][]
  /** 이 줄이 찾았지만 없던 번호. path는 그 앞까지 짚은 자리 */
  miss?: { name: string; path: (number | string)[]; at: number | string; size: number }
  /** 이 단계에서 print가 쓴 글. outCut은 길어서 앞부분만 남겼는지 */
  out?: string
  outCut?: boolean
  kind?: 'call' | 'return'
  gives?: string
  /** 섬 코드일 때만. 이 줄이 부른 명령과, 그 뒤의 섬 */
  did?: Did[]
  scene?: Scene
}

export type TraceValue = {
  title: string
  code: string
  /** 예시마다 들어가는 값을 적은 글 */
  examples: string[]
  example: number
  /** null이면 준비하는 중 */
  steps: Step[] | null
  /** 아직 파이썬을 켜는 중인지 */
  waking?: boolean
  /** 섬 코드일 때만. fails는 명령이 안 된 까닭의 글, alone은 친구가 이 하나뿐인지 */
  island?: { friend: string; alone: boolean; money: string; fails: Record<string, string> }
  end?: { tone: 'good' | 'bad' | 'cut'; say: string; line: number | null }
}

const SPEEDS = [{ name: '느리게', ms: 1300 }, { name: '보통', ms: 650 }, { name: '빠르게', ms: 220 }]
/** 지난 출력은 이만큼만 거슬러 볼 수 있다. */
const MOST_OUT = 4000
const KINDS = { row: '목록', queue: '대기열', set: '집합', table: '표', grid: '칸' }
/** 비어 있거나 아직 안 정해진 값은 흐리게 두어, 채워지는 모습이 보이게 한다. */
const FAINT = new Set(['0', 'False', 'None', '.', "'.'", "''", '-1', ' ', 'inf'])
const TINY: Record<string, string> = { True: 'T', False: 'F', None: '–', inf: '∞' }

/** near는 at이 조금 전 단계의 것인지 */
type Marks = { was?: Shape; at: Set<string>; near: boolean; miss?: Step['miss'] }

/** 답안이 도는 모습을 한 단계씩 보여 주는 창. 플레이어가 쓴 코드와 그 값만 보여 준다. */
export function createTrace(acts: { close: () => void; example?: (index: number) => void }) {
  const title = h('h2'), code = h('ol', { class: 'trace-code', tabindex: 0, 'aria-label': '내 코드' }), values = h('div', { class: 'trace-values', tabindex: 0, role: 'region', 'aria-label': '변수' })
  const examples = h('div', { class: 'trace-examples', role: 'group', 'aria-label': '예시 고르기' })
  const news = h('p', { class: 'trace-news', role: 'status' }), ending = h('p', { class: 'trace-end', hidden: true }), where = h('span', { class: 'trace-where' })
  const printed = h('pre', { class: 'trace-out', tabindex: 0, 'aria-label': 'print 출력', hidden: true })
  const land = h('div', { class: 'trace-land', hidden: true }), note = h('p', { class: 'trace-note', hidden: true })
  const back = control('한 단계 뒤로', '‹', () => move(-1)), next = control('한 단계 앞으로', '›', () => move(1)), play = h('button', { type: 'button', class: 'btn btn-primary trace-play', onclick: () => run(!timer) })
  const speed = h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => { pace = (pace + 1) % SPEEDS.length; paint(); if (timer) run(true) } })
  const bar = h('input', { type: 'range', min: 0, max: 0, value: 0, 'aria-label': '단계', oninput: () => { run(false); go(bar.valueAsNumber) } })
  const el = h('section', { class: 'trace', role: 'dialog', tabindex: -1, 'aria-modal': 'true', 'aria-label': '한 단계씩 보기', hidden: true, onkeydown: keys },
    h('div', { class: 'trace-top' }, title, examples, h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => close() }, icon('close', 16), '닫기')),
    h('div', { class: 'trace-body' }, code, h('div', { class: 'trace-side' }, note, news, ending, land, printed, values)),
    h('div', { class: 'trace-controls' }, back, play, next, bar, where, speed))
  let value: TraceValue | null = null, now = 0, pace = 1, timer = 0

  function control(name: string, sign: string, act: () => void) {
    return h('button', { type: 'button', class: 'btn btn-quiet trace-step', 'aria-label': name, title: name, onclick: () => { run(false); act() } }, sign)
  }

  const last = () => (value?.steps?.length ?? 0) - 1
  function go(to: number) {
    now = Math.max(0, Math.min(last(), to))
    draw()
  }
  const move = (by: number) => go(now + by)

  function run(on: boolean) {
    clearInterval(timer)
    timer = 0
    if (on && last() > 0) {
      if (now >= last()) go(0)
      timer = window.setInterval(() => { move(1); if (now >= last()) run(false) }, SPEEDS[pace].ms)
    }
    // 저절로 넘어가는 동안은 화면 낭독기가 단계마다 읽지 않게 한다.
    news.setAttribute('aria-live', timer ? 'off' : 'polite')
    paint()
  }

  function paint() {
    say(play, timer ? '멈춤' : now >= last() && last() > 0 ? '처음부터' : '재생')
    say(speed, SPEEDS[pace].name)
    speed.setAttribute('aria-label', `빠르기: ${SPEEDS[pace].name}`)
    back.disabled = now <= 0
    next.disabled = now >= last()
    play.disabled = bar.disabled = last() < 1
  }

  function keys(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const jump: Record<string, number> = { ArrowLeft: now - 1, ArrowRight: now + 1, Home: 0, End: last(), PageUp: now - 10, PageDown: now + 10 }
    if (event.key in jump) { run(false); go(jump[event.key]) }
    else if (event.key === 'Escape') close()
    else if (event.key === ' ' && !(event.target as Element).closest('button')) run(!timer)
    else return
    event.preventDefault()
    event.stopPropagation()
  }

  function close() {
    run(false)
    el.hidden = true
    acts.close()
  }

  function draw() {
    const { steps, end, waking } = value!
    const step = steps?.[now], final = !!steps && now >= last()
    bar.max = String(Math.max(0, last()))
    bar.value = String(now)
    bar.setAttribute('aria-valuetext', `${now + 1}단계`)
    say(where, steps?.length ? `${now + 1} / ${steps.length}` : '')
    paint()
    const bad = final && end?.tone === 'bad' ? end.line : null
    ;[...code.children].forEach((row, i) => {
      const lit = i + 1 === step?.line
      row.classList.toggle('is-now', lit)
      row.classList.toggle('is-bad', i + 1 === bad)
      if (lit) row.setAttribute('aria-current', 'step')
      else row.removeAttribute('aria-current')
    })
    follow(code, code.children[(bad ?? step?.line ?? 1) - 1])
    ending.hidden = !final || !end
    if (final && end) { ending.className = `trace-end is-${end.tone}`; ending.replaceChildren(rich(`${end.line ? `${end.line}째 줄: ` : ''}${end.say}`)) }
    drawOut(steps?.slice(0, now + 1) ?? [])
    note.hidden = !value!.island
    if (value!.island) say(note, `섬을 복사해서 이 코드를 처음부터 돌려 본 모습이에요.${value!.island.alone ? '' : ' 다른 친구는 서 있어요.'} 진짜 섬은 그대로예요.`)
    land.hidden = !step?.scene
    if (step?.scene) land.replaceChildren(...scenery(step.scene, steps![now - 1]?.scene, value!.island!.friend))
    if (!step) {
      news.replaceChildren(steps ? '' : waking ? `파이썬을 켜고 있어요. ${value!.island ? '처음 볼 때만' : '편지를 열고 처음 한 번만'} 기다리면 돼요.` : '내 코드를 한 줄씩 돌려 보고 있어요.')
      return values.replaceChildren()
    }
    // 같은 함수의 바로 앞 단계와 견준다. 사이에 다른 함수를 다녀왔을 수 있다.
    let before = now - 1
    while (before >= 0 && steps[before].deep > step.deep) before--
    const old = new Map(step.kind !== 'call' && before >= 0 && steps[before].deep === step.deep ? steps[before].values.map((each) => [each.name, each.shape]) : [])
    const changed = step.kind === 'call' ? [] : step.values.filter(({ name, shape }) => old.get(name) !== shape)
    news.replaceChildren(rich(tell(step, changed.map(({ name, shape }) => shape.as === 'text' ? `\`${name}\`=\`${shape.text}\`` : `\`${name}\``), value!.island)))
    const marks = ({ name, shape }: Step['values'][number]): Marks => {
      const from = touched(steps, now, name)
      return { was: step.kind === 'call' ? shape : old.get(name), at: new Set(steps[from]?.spots.filter((spot) => spot[0] === name).map((spot) => spot.slice(1).join(','))), near: from !== now, miss: step.miss?.name === name ? step.miss : undefined }
    }
    const small = step.values.filter(({ shape }) => shape.as === 'text'), big = step.values.filter(({ shape }) => shape.as !== 'text')
    const top = values.scrollTop
    values.replaceChildren(
      h('div', { class: 'trace-small' }, ...small.map((each) => h('span', { class: changed.includes(each) ? 'is-new' : '' }, h('b', {}, each.name), (each.shape as { text: string }).text))),
      ...big.map((each) => figure(each.name, each.shape, marks(each))),
      big.length ? h('p', { class: 'trace-key' }, h('i', { class: 'is-new' }), '방금 바뀐 칸', h('i', { class: 'is-at' }), '이 줄이 읽거나 쓴 칸', h('i', { class: 'is-near' }), '조금 전에 본 칸', ...step.miss ? [h('i', { class: 'is-missing' }), '찾았지만 없는 칸'] : []) : '')
    values.scrollTop = top
  }

  /** 지금까지의 출력. 이 단계에서 나온 것만 밝게 둔다. */
  function drawOut(past: Step[]) {
    // 출력이 나오는 답이면 처음부터 자리를 두어, 넘기다 아래 그림이 밀리지 않게 한다.
    printed.hidden = !value?.steps?.some((each) => each.out)
    if (printed.hidden) return
    const made = past.map(({ out = '', outCut }) => outCut ? `${out}… 길어서 줄였어요\n` : out), fresh = made.pop()
    const before = made.join('').slice(-MOST_OUT)
    printed.replaceChildren(before || fresh ? before : h('span', {}, 'print로 쓴 것이 여기에 나와요.'), fresh ? h('mark', {}, fresh) : '')
    printed.scrollTop = printed.scrollHeight
  }

  return {
    el,
    /** 준비하는 동안은 steps를 null로 준다. 끝나면 steps와 end를 채워 다시 부른다. */
    set(next: TraceValue) {
      run(false)
      const fresh = next.code !== value?.code, focused = el.contains(document.activeElement)
      value = next
      now = 0
      say(title, next.title)
      if (fresh) code.replaceChildren(...next.code.replace(/\n+$/, '').split('\n').map((line) => h('li', {}, h('code', {}, line || ' '))))
      examples.replaceChildren(...next.examples.map((text, i) => h('button', { type: 'button', class: 'btn btn-quiet small', title: text, 'aria-pressed': String(i === next.example), onclick: () => i !== next.example && acts.example?.(i) }, `예시 ${i + 1}`)))
      draw()
      // 섬 코드는 열자마자 움직여서 무엇을 보는 창인지 알게 한다.
      if (next.island && next.steps) run(true)
      // 누른 예시 단추를 새로 그려도 키보드로 이어서 넘길 수 있게 한다.
      if (focused && !el.contains(document.activeElement)) el.focus()
    },
    open() {
      el.hidden = false
      // 준비하는 동안은 단추가 꺼져 있어 초점을 받지 못한다.
      el.focus()
    }
  }
}

/** 이 이름의 칸을 마지막으로 짚은 단계. 배열을 만지지 않는 줄에서도 보던 자리를 잃지 않게 한다. */
function touched(steps: Step[], now: number, name: string) {
  for (let i = now; i >= 0 && steps[i].deep >= steps[now].deep; i--) {
    if (steps[i].deep > steps[now].deep) continue
    if (steps[i].spots.some((spot) => spot[0] === name)) return i
    if (steps[i].kind === 'call') break
  }
  return -1
}

/** 이 단계에서 일어난 일 한 줄 */
function tell({ line, name, deep, kind, gives, miss, out, did }: Step, changed: string[], island?: TraceValue['island']) {
  // 섬 코드는 함수 밖에서 시작하므로 한 겹 덜 센다.
  if (island) deep = Math.max(0, deep - 1)
  const depth = deep ? ` (${deep + 1}겹째)` : ''
  if (kind === 'call') return `\`${name}\` 함수를 시작해요${depth}.`
  if (kind === 'return') return `${line}째 줄: \`${name}\`${depth} 끝. 돌려준 값은 \`${gives}\`.`
  if (miss) return `${line}째 줄${depth}: 없는 번호를 찾음`
  if (did && island) return `${line}째 줄${depth}: ${did.slice(0, 3).map((each) => act(each, island)).join(' ')}${did.length > 3 ? ` 외 ${did.length - 3}번` : ''}${changed.length ? ` ${changed.join(', ')} 바뀜` : ''}`
  return `${line}째 줄${depth}: ${changed.length ? `${changed.join(', ')} 바뀜` : out ? '`print`로 출력' : '바뀐 값 없음'}`
}

/** 명령 하나가 한 일. 얼마나 걸렸는지도 적어 시간이 새는 곳이 보이게 한다. */
function act({ name, args, gives, earned, ms, fail }: Did, { money, fails }: NonNullable<TraceValue['island']>) {
  return `\`${name}(${args})\`${gives ? ` → \`${gives}\`` : ''}${earned ? `, +${Math.round(earned)}${money}` : ''}${ms ? ` (${(ms / 1000).toFixed(1)}초)` : ''}${fail && fails[fail] ? ` ${fails[fail]}` : '.'}`
}

/** 토리가 있는 자리. 첫 섬은 밭의 칸과 작물까지 그린다. */
function scenery(scene: Scene, was: Scene | undefined, friend: string) {
  const { x, y } = scene
  if ('held' in scene) return [h('p', {}, `${friend}는 지금 (${x}, ${y}) 칸에 있어요. ${scene.held.length ? `든 소포: ${scene.held.join(', ')}` : '빈손이에요.'}`)]
  const { width, crops } = scene, old = was && 'crops' in was ? was.crops : crops
  const rows = Array.from({ length: crops.length / width }, (_, row) => crops.slice(row * width, (row + 1) * width))
  return [h('table', { 'aria-label': `밭. 지금 (${x}, ${y}) 칸` }, h('tr', {}, h('th'), ...rows[0].map((_, i) => h('th', {}, i))),
    ...rows.map((row, j) => h('tr', {}, h('th', {}, j), ...row.map(([kind, ripe], i) => {
      const before = old[j * width + i], here = i === x && j === y
      return h('td', { class: `${ripe ? 'is-ripe' : ''}${here ? ' is-here' : ''}${here && (before?.[0] !== kind || before?.[1] !== ripe) ? ' is-new' : ''}`, title: ripe ? '다 자랐어요' : '자라는 중' }, icon(kind as Parameters<typeof icon>[0], ripe ? 24 : 14), here && friend === '토리' ? toriFace('happy', 22) : '')
    })))), h('p', { class: 'trace-key' }, h('i', { class: 'is-here' }), `${friend}가 있는 칸`, h('i', { class: 'is-new' }), '방금 바뀐 칸', h('span', {}, '· 작고 흐린 그림은 자라는 중'))]
}

/** 보이는 만큼만 굴려서, 넘길 때마다 화면이 튀지 않게 한다. */
function follow(box: HTMLElement, row?: Element) {
  if (!row) return
  const a = box.getBoundingClientRect(), b = row.getBoundingClientRect(), room = Math.min(56, a.height / 4)
  if (b.top < a.top + room) box.scrollTop -= a.top + room - b.top
  else if (b.bottom > a.bottom - room) box.scrollTop += b.bottom - a.bottom + room
}

const cell = (text: string, fresh: boolean, at: boolean, tag: 'td' | 'li' = 'td') =>
  h(tag, { class: `${FAINT.has(text) ? 'is-faint' : ''}${fresh ? ' is-new' : ''}${at ? ' is-at' : ''}`, title: text in TINY ? text : null }, TINY[text] ?? text)

function figure(name: string, shape: Shape, { was, at, near, miss }: Marks) {
  if (shape.as === 'text') throw new Error('글자는 그림이 아니다')
  const shown = shape.as === 'grid' ? `${shape.size[0]}줄` : `${shape.size}개`
  return h('figure', { class: `trace-${shape.as}${near ? ' is-past' : ''}` }, h('figcaption', {}, h('b', {}, name), `${KINDS[shape.as]} ${shown}`), h('div', { class: 'trace-scroll' }, body()), cut())

  function cut() {
    const more = shape.as === 'grid' ? shape.size[0] > shape.rows.length || shape.size[1] > Math.max(...shape.rows.map((row) => row.length)) : (shape as { size: number }).size > (shape as { items: unknown[] }).items.length
    return more ? h('small', {}, '커서 앞부분만 보여요.') : ''
  }
  /** 목록 밖을 가리킨 번호의 빈칸. 0보다 작으면 앞에, 크면 끝에 붙인다. 바로 옆이 아니면 사이가 비었다고 알린다. */
  function around(cells: HTMLElement[], tag: 'td' | 'li', shown: number, on = true) {
    if (!on || !miss) return cells
    const { at, size } = miss, blank = h(tag, { class: 'is-missing', title: `${at}번은 없어요` }, at)
    const gap = (far: boolean) => far ? [h(tag, { class: 'is-gap' }, '…')] : []
    return Number(at) < 0 ? [blank, ...gap(at !== -size - 1), ...cells] : [...cells, ...gap(at !== size || size > shown), blank]
  }
  function body() {
    switch (shape.as) {
      case 'grid': {
        const old = was?.as === 'grid' ? was.rows : null, wide = Math.max(0, ...shape.rows.map((row) => row.length))
        return h('table', {}, h('tr', {}, h('th'), ...Array.from({ length: wide }, (_, x) => h('th', {}, x))),
          ...shape.rows.map((row, y) => h('tr', { class: at.has(String(y)) ? 'is-at' : '' }, h('th', {}, y), ...around(row.map((text, x) => cell(text, old?.[y]?.[x] !== text, at.has(`${y},${x}`))), 'td', row.length, miss?.path[0] === y))),
          miss && !miss.path.length ? h('tr', {}, h('th'), ...around([], 'td', shape.rows.length)) : '')
      }
      case 'table': {
        const old = new Map(was?.as === 'table' ? was.items : [])
        return h('table', {}, ...shape.items.map(([key, text]) => h('tr', {}, h('th', {}, key), cell(text, old.get(key) !== text, at.has(key) || [...at].some((spot) => spot.startsWith(`${key},`))))))
      }
      case 'queue': {
        const old = was?.as === 'queue' ? was.items : [], gone = fallen(old, shape.items)
        return h('div', { class: 'trace-line' }, h('span', { class: 'trace-way' }, '앞'), gone ? h('del', { title: '방금 꺼냄' }, gone) : '',
          h('ol', {}, ...around(shape.items.map((text, i) => cell(text, i >= old.length - (gone ? 1 : 0), at.has(String(i)), 'li')), 'li', shape.items.length, !miss?.path.length)), h('span', { class: 'trace-way' }, '뒤'))
      }
      case 'set': {
        const old = new Set(was?.as === 'set' ? was.items : [])
        return h('ol', {}, ...shape.items.map((text) => cell(text, !old.has(text), at.has(text), 'li')))
      }
      case 'row': {
        const old = was?.as === 'row' ? was.items : []
        return h('ol', { class: 'has-number' }, ...around(shape.items.map((text, i) => cell(text, old[i] !== text, [...at].some((spot) => spot.split(',')[0] === String(i)), 'li')), 'li', shape.items.length, !miss?.path.length))
      }
      default: return ''
    }
  }
}

/** 맨 앞에서 하나 빠졌으면 그 값 */
const fallen = (old: string[], now: string[]) => old.length && old.length === now.length + 1 && now.every((text, i) => text === old[i + 1]) ? old[0] : null
