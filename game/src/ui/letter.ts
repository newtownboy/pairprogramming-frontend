import { h, rich } from './dom.ts'
import { createDrawer } from './drawer.ts'
import { icon, type IconName } from './icons.ts'

export type LetterValue = {
  /** 봉투에 적는 말. 없으면 "급한 주문" */
  label?: string
  note?: string
  from: string
  title: string
  /** 문단은 빈 줄로 나눕니다. 백틱은 코드 글자가 됩니다. */
  body: string
  examples?: { input: string; output: string; why?: string }[]
  reward?: { icon: IconName; name: string; amount: number }[]
  /** reading 읽는 중 / solving 푸는 중 / solved 풀었음 */
  state: 'reading' | 'solving' | 'solved'
}

/** 급한 주문. 도착하면 작은 봉투만 보이고, 열어야 편지가 펼쳐집니다. */
export function createLetter(on: { accept: () => void; later: () => void }) {
  const drawer = createDrawer('letter', '급한 주문')
  const small = h('small', {}, '안 해도 손해는 없어요')
  const notice = h('button', { class: 'envelope', type: 'button', hidden: true, onclick: () => drawer.open() }, icon('letter', 36), h('span', {}, h('b', {}, '급한 주문'), small))
  let drawn = ''
  return {
    ...drawer,
    /** 섬 위에 뜨는 봉투. layout에 함께 넣습니다. */
    notice,
    set(value: LetterValue | null) {
      const key = JSON.stringify(value)
      if (key === drawn) return
      drawn = key
      notice.hidden = !value || value.state === 'solved'
      if (!value) return drawer.close()
      notice.querySelector('b')!.textContent = value.state === 'solving' ? '주문 다시 보기' : value.label ?? '급한 주문'
      small.textContent = value.note ?? '안 해도 손해는 없어요'
      drawer.title.textContent = value.title
      drawer.body.replaceChildren(
        h('span', { class: 'stamp', 'aria-hidden': 'true' }, icon('boat', 30)),
        h('p', { class: 'letter-from' }, value.from === '유리병' ? '유리병에 담겨 왔어요' : `${value.from} 드림`),
        ...value.body.split(/\n\s*\n/).map((text) => h('p', {}, rich(text))),
        ...(value.examples ?? []).map((e, i) =>
          h('section', { class: 'letter-example' }, h('h3', {}, `예시 ${i + 1}`), h('dl', {}, h('dt', {}, '받는 값'), h('dd', {}, h('code', {}, e.input)), h('dt', {}, '돌려줄 값'), h('dd', {}, h('code', {}, e.output))), e.why && h('p', {}, rich(e.why)))
        ),
        value.reward?.length ? h('p', { class: 'letter-reward' }, '사례 ', ...value.reward.map((r) => h('span', {}, icon(r.icon, 20), h('b', {}, r.amount.toLocaleString('ko-KR')), ` ${r.name}`))) : '',
        value.state === 'reading'
          ? h(
              'div',
              { class: 'letter-foot' },
              h('button', { class: 'btn btn-dark', type: 'button', onclick: () => on.accept() }, '풀어 보기'),
              h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => (drawer.close(), on.later()) }, '나중에'),
              value.label ? '' : h('small', {}, '풀지 않아도 잃는 것은 없어요.')
            )
          : h('p', { class: 'letter-done' }, value.state === 'solved' ? '배가 짐을 싣고 떠났어요. 고마워요!' : '코드 칸에서 풀고 제출하세요.')
      )
    }
  }
}
