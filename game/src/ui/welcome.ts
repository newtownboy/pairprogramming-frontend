import { count, h, rich, say } from './dom.ts'
import { isCalm } from './settings.ts'
import { icon, toriFace, type IconName } from './icons.ts'

export type StartValue = { /** 줄을 바꿀 곳에 \n */ title: string; line: string; /** 이어서 할 게 있으면 그때의 섬을 한 줄로 */ saved?: string | null; loading?: string | null }
export type BackValue = {
  /** 예: "3시간 12분" */
  away: string
  earned: { icon: IconName; name: string; amount: number }[]
  /** 상한이나 멈춘 이유처럼 솔직하게 알릴 것 */
  notes?: string[]
}

function motionNote(turnOn: () => void) {
  const note = h('p', { class: 'welcome-motion' }, '컴퓨터 설정에 맞춰 움직임을 줄였어요.', h('button', { class: 'btn btn-quiet small', type: 'button', onclick: () => (turnOn(), note.replaceChildren('움직임을 켰어요. 설정에서 바꿀 수 있어요.')) }, '움직임 켜기'))
  return note
}

/** 시작 화면과 다녀온 뒤 정리. 섬이 뒤에 그대로 보입니다. */
export function createWelcome(on: { /** 컴퓨터 설정 때문에 움직임이 꺼져 있을 때 켜기 단추를 보여 줍니다. */ motion?: () => void; start: () => void; fresh?: () => void; back?: () => void }) {
  const el = h('section', { class: 'welcome', hidden: true })
  const finish = (act?: () => void) => () => {
    el.hidden = true
    act?.()
  }
  const waking = h('p', { class: 'welcome-saved', role: 'status' })
  return {
    el,
    /** 기다리던 글만 바꿉니다. 줄을 없애거나 다시 그리면 누르려던 단추가 밀립니다. */
    awake: (text: string) => say(waking, text),
    showStart(value: StartValue) {
      el.className = 'welcome is-start'
      el.setAttribute('aria-label', '시작')
      const begin = h('button', { class: 'btn btn-primary big', type: 'button', onclick: finish(on.start) }, value.saved ? '이어서 하기' : '섬으로 가기')
      say(waking, value.loading ?? '')
      let sure = false
      const fresh = h('button', { class: 'btn btn-quiet', type: 'button' }, '처음부터')
      fresh.addEventListener('click', () => {
        if (sure) return finish(on.fresh)()
        sure = true
        fresh.textContent = '지금 섬을 지우고 처음부터 할까요? 한 번 더 누르세요'
      })
      el.replaceChildren(
        h('h1', {}, ...value.title.split('\n').flatMap((part, i) => (i ? [' ', h('span', {}, part)] : [h('span', {}, part)]))),
        h('p', { class: 'welcome-line' }, rich(value.line)),
        h('div', { class: 'welcome-foot' }, begin, value.saved ? fresh : ''),
        value.saved ? h('p', { class: 'welcome-saved' }, value.saved) : '',
        value.loading ? waking : '',
        on.motion && isCalm() && document.documentElement.dataset.motion !== 'reduced' ? motionNote(on.motion) : ''
      )
      el.hidden = false
      begin.focus({ preventScroll: true })
    },
    showBack(value: BackValue) {
      el.className = 'welcome is-back'
      el.setAttribute('aria-label', '다녀온 사이')
      const go = h('button', { class: 'btn btn-primary', type: 'button', onclick: finish(on.back) }, '받고 계속하기')
      el.replaceChildren(
        h(
          'div',
          { class: 'back-note panel' },
          h('div', { class: 'back-tori' }, toriFace('happy', 84)),
          h('h2', {}, `${value.away} 동안 토리가 거둔 것`),
          h('ul', {}, ...value.earned.map((e) => h('li', {}, icon(e.icon, 32), h('b', {}, `+${count(e.amount)}`), h('span', {}, e.name)))),
          ...(value.notes ?? []).map((note) => h('p', {}, rich(note))),
          go
        )
      )
      el.hidden = false
      go.focus({ preventScroll: true })
    }
  }
}
