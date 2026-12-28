import { firstMeets, forecast, growth, KINDS, missedInMocks, samples, type Exam, type Skill } from '../../engine/skill.ts'
import { fromMocks, HABITS, mended, openHabits, tally, unmended, type Habits } from '../../engine/habits.ts'
import { HABIT_NAMES, HABIT_TEXTS, MISTAKES } from '../content/habits.ts'
import { CHANGE_TEXTS, EXAM_TEXTS, forecastText, growthText, KIND_NAMES, MOCK_TEXTS, rangeText, SKILL_TEXTS } from '../content/skill.ts'
import { h, rich } from './dom.ts'
import { icon } from './icons.ts'

/** 푼 기록으로 늘었는지와 합격 어림을 보여 주는 창. 계산에 0.1~0.3초가 걸려 열 때와 시험을 바꿀 때만 센다. */
export type MockState = { /** 새로 볼 문제가 있는지 */ fresh: boolean; /** 풀던 것의 남은 시간(분) */ left: number | null; /** 지난 결과가 있는지 */ seen: boolean }

export function createSkill(on: { mock: (what: 'start' | 'go' | 'result') => void }) {
  let exam: Exam = 'normal', skill: Skill = {}, habits: Habits = openHabits(null, 0), mock: MockState = { fresh: false, left: null, seen: false }
  const body = h('div', { class: 'skill-body' })
  const exams = h('div', { class: 'choices', role: 'radiogroup', 'aria-label': '시험' }, ...(Object.keys(EXAM_TEXTS) as Exam[]).map((id) =>
    h('label', {}, h('input', { type: 'radio', name: 'skill-exam', value: id, checked: id === exam, onchange: () => { exam = id; draw() } }), h('span', {}, EXAM_TEXTS[id].title))))
  const el = h('dialog', { class: 'settings panel skill', 'aria-label': SKILL_TEXTS.title },
    h('div', { class: 'drawer-head' }, h('h2', {}, SKILL_TEXTS.title), h('button', { class: 'tool', type: 'button', 'aria-label': '내 실력 닫기', title: '닫기 (Esc)', onclick: () => el.close() }, icon('close', 20))),
    body)
  el.addEventListener('click', (event) => event.target === el && el.close())

  function draw() {
    const list = samples(skill), told = forecast(list, exam), { chance, note, plan } = forecastText(told), grown = growth(list)
    // 유형은 힌트가 된다. 냈지만 아직 못 푼 문제의 유형은 어디에도 적지 않는다.
    const solved = list.filter((each) => skill[each.id].solved !== null), seen = new Set(solved.map((each) => each.id))
    const pairs = grown.pairs.filter(({ before, after }) => seen.has(before.id) && seen.has(after.id))
    const meets = firstMeets(list).filter((each) => seen.has(each.id))
    const old = Object.values(skill).some((each) => each.solved !== null && each.spent === null)
    const mistakes = mended(habits), open = unmended(habits), mocks = fromMocks(habits)
    const { problems, used } = tally(habits), styles = HABITS.filter((each) => used[each])
    const picked = document.activeElement instanceof HTMLInputElement && exams.contains(document.activeElement) ? document.activeElement : null
    body.replaceChildren(h('div', {},
      h('h3', {}, SKILL_TEXTS.forecast), exams, h('p', { class: 'skill-soft' }, EXAM_TEXTS[exam].text),
      chance && h('p', { class: 'skill-chance' }, chance), h('p', {}, note), plan && h('p', {}, plan), old && h('p', { class: 'skill-soft' }, SKILL_TEXTS.old),
      h('details', {}, h('summary', {}, '어떻게 어림했나요?'), h('ul', {}, ...SKILL_TEXTS.how.map((each) => h('li', {}, each)))),
      h('h3', {}, SKILL_TEXTS.growth), h('p', {}, growthText(grown)),
      pairs.length > 0 && rows(pairs.map(({ kind, change }) => [KIND_NAMES[kind], CHANGE_TEXTS[change]])),
      told.ready && h('h3', {}, SKILL_TEXTS.kinds),
      told.ready && rows(told.kinds.map(({ kind, range }) => [KIND_NAMES[kind], range && solved.some((each) => each.kind === kind) ? rangeText(range) : SKILL_TEXTS.noRange])),
      meets.length > 0 && h('h3', {}, SKILL_TEXTS.meets),
      meets.length > 0 && rows(KINDS.flatMap((kind) => meets.filter((each) => each.kind === kind)).map(({ kind, right, taught }) => [KIND_NAMES[kind], `${right ? SKILL_TEXTS.meetRight : SKILL_TEXTS.meetNot}${taught ? '' : ` ${SKILL_TEXTS.untaught}`}`])),
      h('h3', {}, HABIT_TEXTS.mistakes),
      mistakes.length > 0 && rows(mistakes.map(({ label, times }) => [MISTAKES[label].title, `${rich(MISTAKES[label].why).textContent} ${HABIT_TEXTS.times(times)}`])),
      (open > 0 || !mistakes.length) && h('p', {}, open ? HABIT_TEXTS.open(open) : HABIT_TEXTS.none),
      mocks.length > 0 && h('h3', {}, HABIT_TEXTS.mocks),
      mocks.length > 0 && rows(mocks.map(({ label, times }) => [MISTAKES[label].title, `${rich(MISTAKES[label].why).textContent} ${HABIT_TEXTS.found(times)}`])),
      styles.length > 0 && h('h3', {}, HABIT_TEXTS.styles),
      styles.length > 0 && rows(styles.map((each) => [HABIT_NAMES[each], HABIT_TEXTS.used(problems, used[each])])),
      ...drawMock()
    ))
    picked?.focus()
  }

  function drawMock() {
    const { fresh, left, seen } = mock
    const go = (what: 'start' | 'go' | 'result', name: string) => h('button', { class: `btn ${what === 'result' ? 'btn-quiet' : 'btn-dark'}`, type: 'button', onclick: () => (el.close(), on.mock(what)) }, name)
    return [
      h('h3', {}, MOCK_TEXTS.title), ...(left !== null || fresh ? [`${MOCK_TEXTS.text} ${MOCK_TEXTS.pause}`] : [MOCK_TEXTS.none, MOCK_TEXTS.after(missedInMocks(skill).map((kind) => KIND_NAMES[kind])), MOCK_TEXTS.letters]).map((text) => h('p', {}, text)),
      h('div', { class: 'backup-row' }, left !== null ? go('go', `이어서 풀기 (${left}분 남음)`) : fresh && go('start', '모의고사 시작하기'), seen && go('result', '지난 결과 보기'))
    ]
  }

  return {
    el,
    open(value: Skill, record: Habits, exams: MockState) {
      skill = value
      habits = record
      mock = exams
      draw()
      el.showModal()
    }
  }
}

const rows = (list: [string, string][]) => h('dl', { class: 'skill-rows' }, ...list.map(([name, text]) => h('div', {}, h('dt', {}, name), h('dd', {}, text))))
