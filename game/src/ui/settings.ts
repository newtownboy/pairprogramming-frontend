import { h, say } from './dom.ts'
import { icon } from './icons.ts'

export type Settings = { volume: number; codeSize: 13 | 15 | 18; motion: 'system' | 'reduced' | 'full' }
export const defaultSettings: Settings = { volume: 0.6, codeSize: 15, motion: 'system' }

/** 컴퓨터 설정 때문에 움직임이 줄어 있는지. 섬 그림도 같은 기준을 쓰면 됩니다. */
export function isCalm() {
  const motion = document.documentElement.dataset.motion
  return motion === 'reduced' || (motion !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches)
}

/** 글자 크기와 움직임을 화면에 적용합니다. 저장과 소리는 부르는 쪽이 합니다. */
export function applySettings(value: Settings, root = document.documentElement) {
  root.style.setProperty('--code-size', `${value.codeSize}px`)
  root.dataset.motion = value.motion
}

export function createSettings(on: { change: (value: Settings) => void; /** 소리를 바꾼 뒤 한 번 들려주기 */ tryVolume?: () => void; reset?: () => void }) {
  let now = { ...defaultSettings }
  const change = (part: Partial<Settings>) => {
    now = { ...now, ...part }
    show()
    applySettings(now)
    on.change(now)
  }
  const volume = h('input', { type: 'range', min: 0, max: 100, step: 5, id: 'set-volume', oninput: () => change({ volume: +volume.value / 100 }), onchange: () => on.tryVolume?.() })
  const level = h('output', { for: 'set-volume' })
  const speaker = h('button', { class: 'tool', type: 'button', onclick: () => (change({ volume: now.volume ? 0 : 0.6 }), on.tryVolume?.()) })

  const choose = <T extends string | number>(name: string, legend: string, options: [T, string][], pick: (value: T) => void) => {
    const inputs = options.map(([value, label]) => {
      const input = h('input', { type: 'radio', name, value, onchange: () => pick(value) })
      return { value, input, label: h('label', {}, input, h('span', {}, label)) }
    })
    return { el: h('fieldset', {}, h('legend', {}, legend), h('div', { class: 'choices' }, ...inputs.map((i) => i.label))), mark: (value: T) => inputs.forEach((i) => (i.input.checked = i.value === value)) }
  }
  const size = choose<Settings['codeSize']>('set-size', '코드 글자 크기', [[13, '작게'], [15, '보통'], [18, '크게']], (codeSize) => change({ codeSize }))
  const motion = choose<Settings['motion']>('set-motion', '움직임', [['system', '컴퓨터대로'], ['full', '모두 켜기'], ['reduced', '줄이기']], (value) => change({ motion: value }))

  const el = h(
    'dialog',
    { class: 'settings panel', 'aria-label': '설정' },
    h('div', { class: 'drawer-head' }, h('h2', {}, '설정'), h('button', { class: 'tool', type: 'button', 'aria-label': '설정 닫기', title: '닫기 (Esc)', onclick: () => el.close() }, icon('close', 20))),
    h('div', { class: 'volume' }, h('label', { for: 'set-volume' }, '소리'), speaker, volume, level),
    size.el,
    motion.el,
    on.reset && h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => (el.close(), on.reset!()) }, '섬을 처음부터 다시')
  )
  el.addEventListener('click', (e) => e.target === el && el.close())

  function show() {
    volume.value = String(Math.round(now.volume * 100))
    volume.style.setProperty('--at', `${now.volume * 100}%`)
    say(level, now.volume ? `${Math.round(now.volume * 100)}` : '끔')
    speaker.replaceChildren(icon(now.volume ? 'sound' : 'mute', 20))
    speaker.setAttribute('aria-label', now.volume ? '소리 끄기' : '소리 켜기')
    size.mark(now.codeSize)
    motion.mark(now.motion)
  }
  show()

  return {
    el,
    set(value: Settings) {
      now = { ...value }
      show()
      applySettings(now)
    },
    open: () => el.showModal()
  }
}
