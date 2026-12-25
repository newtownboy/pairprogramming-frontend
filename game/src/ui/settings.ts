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

export type Backup = {
  save: () => void
  /** 열지 못해 따로 남겨 둔 저장이 있을 때만 */
  saveLost?: () => void
  /** 고른 파일을 살펴본다. 쓸 수 있으면 무엇이 들었는지 한 줄, 아니면 null */
  look: (file: File) => Promise<string | null>
  /** 살펴본 것으로 바꾼다. 못 바꾸면 false */
  use: () => boolean
}

export function createSettings(on: { change: (value: Settings) => void; /** 소리를 바꾼 뒤 한 번 들려주기 */ tryVolume?: () => void; reset?: () => void; backup?: Backup; skill?: () => void; /** 풀이 기록 지우기 */ forget?: () => void }) {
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

  const told = h('p', { class: 'backup-say', role: 'status' })
  const swap = h('div', { class: 'backup-row', hidden: true },
    h('button', { class: 'btn btn-dark small', type: 'button', onclick: () => { swap.hidden = true; if (!on.backup!.use()) say(told, '이 브라우저에 저장하지 못했어요. 지금 진행은 그대로예요.') } }, '바꾸기'),
    h('button', { class: 'btn btn-quiet small', type: 'button', onclick: () => { swap.hidden = true; say(told, '') } }, '그만두기'))
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
    const picked = file.files?.[0]
    if (!picked) return
    const found = await on.backup!.look(picked).catch(() => null)
    file.value = ''
    swap.hidden = !found
    say(told, found ? `${found} 지금 진행이 이것으로 바뀌고, 되돌릴 수 없어요. 코드는 적용을 눌러야 돌아요.` : '토리의 섬에서 내보낸 파일이 아니거나 깨졌어요. 지금 진행은 그대로예요.')
  } })
  const backup = on.backup && h('fieldset', { class: 'backup' }, h('legend', {}, '진행 지키기'),
    h('p', {}, '진행은 이 브라우저에만 있어요. 파일로 내보내 두면 지워져도 되찾을 수 있어요.'),
    h('div', { class: 'backup-row' },
      h('button', { class: 'btn btn-quiet small', type: 'button', onclick: () => { swap.hidden = true; on.backup!.save(); say(told, '파일로 내보냈어요.') } }, '내보내기'),
      h('button', { class: 'btn btn-quiet small', type: 'button', onclick: () => file.click() }, '가져오기'), file),
    on.backup.saveLost && h('button', { class: 'btn btn-quiet small', type: 'button', onclick: () => { swap.hidden = true; on.backup!.saveLost!(); say(told, '열지 못한 저장을 파일로 내보냈어요.') } }, '열지 못한 저장 내보내기'),
    told, swap)

  const forgot = h('p', { class: 'backup-say', role: 'status' })
  const sure = h('div', { class: 'backup-row', hidden: true },
    h('button', { class: 'btn btn-dark small', type: 'button', onclick: () => { sure.hidden = true; on.forget!(); say(forgot, '풀이 기록을 지웠어요.') } }, '지우기'),
    h('button', { class: 'btn btn-quiet small', type: 'button', onclick: () => { sure.hidden = true; say(forgot, '') } }, '그만두기'))
  const records = on.skill && h('fieldset', { class: 'backup' }, h('legend', {}, '풀이 기록'),
    h('p', {}, '첫 제출, 걸린 시간, 실수의 이름을 이 브라우저에만 적어 두고 밖으로 보내지 않아요.'),
    h('div', { class: 'backup-row' },
      h('button', { class: 'btn btn-quiet small', type: 'button', onclick: () => (el.close(), on.skill!()) }, '내 실력 보기'),
      on.forget && h('button', { class: 'btn btn-quiet small', type: 'button', onclick: () => { sure.hidden = false; say(forgot, '실력과 실수의 기록이 지워지고, 되돌릴 수 없어요. 섬과 푼 편지는 그대로예요.') } }, '기록 지우기')),
    forgot, sure)

  const el: HTMLDialogElement = h(
    'dialog',
    { class: 'settings panel', 'aria-label': '설정' },
    h('div', { class: 'drawer-head' }, h('h2', {}, '설정'), h('button', { class: 'tool', type: 'button', 'aria-label': '설정 닫기', title: '닫기 (Esc)', onclick: () => el.close() }, icon('close', 20))),
    h('div', { class: 'volume' }, h('label', { for: 'set-volume' }, '소리'), speaker, volume, level),
    size.el,
    motion.el,
    records,
    backup,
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
    open: () => { swap.hidden = sure.hidden = true; say(told, ''); say(forgot, ''); el.showModal() }
  }
}
