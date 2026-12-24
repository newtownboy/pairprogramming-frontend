import { h, rich, say } from './dom.ts'
import { createDrawer } from './drawer.ts'
import { icon } from './icons.ts'

export type GuideEntry = {
  id: string
  group: string
  /** 화면에 크게 보일 이름. 예: harvest() */
  name: string
  what: string
  /** 바로 넣어 볼 수 있는 짧은 코드 */
  example: string
  isNew?: boolean
  /** 아직 못 쓰면 어떻게 여는지 적습니다. */
  locked?: string
}

export function createGuide(on: { insert: (code: string, id: string) => void; close?: () => void }) {
  const drawer = createDrawer('guide', '명령 도감', on.close)
  const search = h('input', { type: 'search', placeholder: '이름이나 하고 싶은 일로 찾기', 'aria-label': '도감에서 찾기', oninput: () => filter() })
  const list = h('div', { class: 'guide-list' })
  const none = h('p', { class: 'guide-none', role: 'status' })
  drawer.body.append(search, list, none)
  let drawn = ''

  function filter() {
    const want = search.value.trim().toLowerCase()
    let left = 0
    for (const group of list.children) {
      let here = 0
      for (const entry of group.querySelectorAll<HTMLElement>('.entry')) {
        entry.hidden = !!want && !entry.dataset.words!.includes(want)
        if (!entry.hidden) here++
      }
      ;(group as HTMLElement).hidden = !here
      left += here
    }
    say(none, left ? '' : `"${search.value.trim()}"에 맞는 명령이 없어요. 더 짧은 말로 찾아보세요.`)
    none.hidden = left > 0
  }

  function entry(e: GuideEntry) {
    const summary = h('summary', {}, h('code', {}, e.name), e.isNew && h('span', { class: 'badge' }, '새것'), e.locked && icon('lock', 14))
    return h(
      'details',
      { class: `entry${e.locked ? ' is-locked' : ''}`, name: 'guide', id: `guide-${e.id}`, 'data-words': `${e.name} ${e.what} ${e.group}`.toLowerCase() },
      summary,
      h('p', {}, rich(e.what)),
      e.locked
        ? h('p', { class: 'how' }, e.locked)
        : h('div', { class: 'example' }, h('pre', {}, e.example), h('button', { class: 'btn small', type: 'button', onclick: () => on.insert(e.example, e.id) }, icon('insert', 16), '코드에 넣기'))
    )
  }

  return {
    ...drawer,
    set(entries: GuideEntry[]) {
      const key = JSON.stringify(entries)
      if (key === drawn) return
      drawn = key
      const openId = list.querySelector('details[open]')?.id
      const groups = [...new Set(entries.map((e) => e.group))]
      list.replaceChildren(...groups.map((g) => h('section', {}, h('h3', {}, g), ...entries.filter((e) => e.group === g).map(entry))))
      if (openId) document.getElementById(openId)?.setAttribute('open', '')
      filter()
    },
    /** 도감을 열고 그 명령을 펼칩니다. */
    show(id: string) {
      drawer.open()
      search.value = ''
      filter()
      const target = list.querySelector<HTMLDetailsElement>(`#guide-${CSS.escape(id)}`)
      if (!target) return
      target.open = true
      target.scrollIntoView({ block: 'nearest' })
      target.querySelector('summary')!.focus()
    }
  }
}
