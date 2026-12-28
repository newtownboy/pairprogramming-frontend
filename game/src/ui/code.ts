import { h, replay, rich, say } from './dom.ts'
import { icon } from './icons.ts'
import { createKeys } from './keys.ts'

export type CodeState = 'loading' | 'same' | 'edited' | 'sending' | 'stopped'

export type CodeValue = {
  tabs: { id: string; name: string; edited?: boolean }[]
  active: string
  /** loading 준비 중 / same 적용된 코드와 같음 / edited 아직 적용 안 함 / sending 적용 중 / stopped 오류로 멈춤 */
  state: CodeState
  /** 상태 글을 바꾸고 싶을 때만 */
  message?: string
  error?: { line: number | null; text: string; detail?: string } | null
  /** print로 찍은 것 */
  output?: string
  /** 적용 대신 다른 이름을 쓸 때 (예: 편지 문제의 "제출") */
  applyName?: string
  /** 지금 도는 코드를 멈출 수 있으면 */
  canStop?: boolean
  /** 바로 전 코드로 돌아갈 수 있으면 */
  canRevert?: boolean
}

const WORDS: Record<CodeState, string> = {
  loading: '파이썬을 준비하고 있어요',
  same: '토리가 이 코드로 일하고 있어요',
  edited: '고친 내용은 아직 섬에 없어요',
  sending: '새 코드를 건네는 중',
  stopped: '토리가 멈춰서 기다려요'
}

type Handlers = {
  apply: () => void
  tab?: (id: string) => void
  jump?: (line: number) => void
  stop?: () => void
  revert?: () => void
  /** 한 단계씩 보기 */
  peek?: () => void
  guide?: () => void
  settings?: () => void
  pier?: () => void
  /** 손가락용 단추로 넣는 글자 */
  key?: (text: string) => void
  fold?: (folded: boolean) => void
}

export function createCodePanel(on: Handlers) {
  const tabs = h('div', { class: 'tabs', role: 'tablist', 'aria-label': '코드 파일' })
  const tool = (name: string, picture: Parameters<typeof icon>[0], act: () => void) =>
    h('button', { class: 'tool', type: 'button', title: name, 'aria-label': name, onclick: act }, icon(picture, 20))
  const guide = h('button', { class: 'tool with-word', type: 'button', title: '도감', 'aria-label': '도감', onclick: () => on.guide?.() }, icon('guide', 20), h('span', {}, '도감'))
  const pier = h('button', { class: 'tool with-word pier-open', type: 'button', title: '부두', 'aria-label': '부두', hidden: true, onclick: () => on.pier?.() }, icon('boat', 20), h('span', {}, '부두'))
  const fold = tool('코드 칸 접기', 'fold', () => setFolded(!el.classList.contains('is-folded')))
  const editor = h('div', { class: 'editor', id: 'code-editor', role: 'tabpanel' })
  const trouble = h('div', { class: 'trouble', role: 'alert' })
  const output = h('pre', { class: 'output', tabindex: '0', 'aria-label': 'print 결과', hidden: true })
  const state = h('span', { class: 'code-state', role: 'status' })
  const word = h('span', {}, '적용')
  const apply = h('button', { class: 'btn apply', type: 'button', onclick: () => on.apply() }, word, h('kbd', {}, 'Ctrl Enter'))
  const revert = h('button', { class: 'tool with-word', type: 'button', title: '전 코드로', 'aria-label': '전 코드로', onclick: () => on.revert?.() }, icon('undo', 18), h('span', {}, '전 코드로'))
  const peek = h('button', { class: 'tool with-word', type: 'button', title: '한 단계씩 보기', 'aria-label': '한 단계씩 보기', onclick: () => on.peek?.() }, icon('step', 18), h('span', {}, '한 단계씩'))
  const stop = tool('멈추기', 'stop', () => on.stop?.())
  const el = h(
    'section',
    { class: 'code-panel', 'aria-label': '코드' },
    h('div', { class: 'code-top' }, tabs, h('div', { class: 'tools' }, guide, pier, tool('설정', 'settings', () => on.settings?.()), fold)),
    editor,
    createKeys((text) => on.key?.(text)),
    trouble,
    output,
    h('div', { class: 'code-foot' }, apply, state, h('div', { class: 'foot-tools' }, peek, revert, stop))
  )
  let drawn = ''
  let failed = ''

  function setFolded(folded: boolean) {
    el.classList.toggle('is-folded', folded)
    const name = folded ? '코드 칸 펴기' : '코드 칸 접기'
    fold.title = name
    fold.setAttribute('aria-label', name)
    fold.replaceChildren(icon(folded ? 'unfold' : 'fold', 20))
    on.fold?.(folded)
  }

  tabs.addEventListener('keydown', (e) => {
    const all = [...tabs.children] as HTMLElement[]
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const next = all[(all.indexOf(document.activeElement as HTMLElement) + step + all.length) % all.length]
    next.click()
    document.getElementById(next.id)?.focus()
  })

  // 초점이 다른 단추에 있어도 Ctrl+Enter로 적용됩니다. 에디터 안에서는 에디터가 먼저 처리합니다.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || e.defaultPrevented || apply.disabled) return
    const at = document.activeElement
    if (at !== document.body && !el.closest('.ui')?.contains(at)) return
    if (!apply.checkVisibility({ visibilityProperty: true })) return
    e.preventDefault()
    on.apply()
  })

  return {
    el,
    /** CodeMirror를 여기에 넣습니다. */
    editor,
    setFolded,
    /** 부두로 가는 단추. waiting이면 배가 기다린다는 점을 붙입니다. */
    setPier(open: boolean, waiting: boolean) {
      pier.hidden = !open
      pier.classList.toggle('is-waiting', waiting)
      const name = waiting ? '부두, 교역 배가 와 있음' : '부두'
      if (pier.title === name) return
      pier.title = name
      pier.setAttribute('aria-label', name)
    },
    set(value: CodeValue) {
      const key = JSON.stringify([value.tabs, value.active])
      if (key !== drawn) {
        drawn = key
        const focused = tabs.contains(document.activeElement)
        tabs.replaceChildren(
          ...value.tabs.map((tab) => {
            const here = tab.id === value.active
            return h(
              'button',
              { class: 'tab', id: `tab-${tab.id}`, role: 'tab', type: 'button', 'aria-selected': String(here), 'aria-controls': 'code-editor', tabindex: here ? 0 : -1, onclick: () => on.tab?.(tab.id) },
              tab.name,
              tab.edited && h('span', { class: 'edited', title: '아직 적용 안 함' }, h('span', { class: 'sr' }, '아직 적용 안 함'))
            )
          })
        )
        editor.setAttribute('aria-labelledby', `tab-${value.active}`)
        if (focused) (tabs.querySelector('[aria-selected=true]') as HTMLElement)?.focus()
      }

      el.dataset.state = value.state
      say(state, value.message ?? WORDS[value.state])
      say(word, value.applyName ?? '적용')
      // 노란 단추는 지금 눌러야 할 때만 노랗습니다.
      apply.classList.toggle('btn-primary', value.state === 'edited' || value.state === 'stopped')
      revert.hidden = !value.canRevert
      stop.hidden = !value.canStop
      apply.disabled = value.state === 'loading' || value.state === 'sending'

      const error = value.error
      const fail = JSON.stringify(error ?? null)
      if (fail !== failed) {
        failed = fail
        trouble.replaceChildren(
          ...(error
            ? [
                icon('alert', 20),
                h(
                  'div',
                  {},
                  error.line !== null && h('button', { class: 'line-link', type: 'button', onclick: () => (setFolded(false), on.jump?.(error.line!)) }, `${error.line}번째 줄`),
                  h('p', {}, rich(error.text)),
                  error.detail && h('small', {}, error.detail)
                )
              ]
            : [])
        )
        if (error) replay(trouble, 'nudge')
      }
      trouble.hidden = !error

      if (output.textContent !== (value.output ?? '')) {
        output.textContent = value.output ?? ''
        output.scrollTop = output.scrollHeight
      }
      output.hidden = !value.output
    }
  }
}
