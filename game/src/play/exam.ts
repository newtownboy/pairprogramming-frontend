// 내 실력과 모의고사
import { forgetHabits } from '../../engine/habits.ts'
import { settled, startMock } from '../../engine/mock.ts'
import { forgetSkill, mockExam } from '../../engine/skill.ts'
import { MockExam } from '../mock.ts'
import { loadPaper } from '../papers.ts'
import { store, skill, habits, game } from './game.ts'
import { skillView, toasts, editor } from './screen.ts'
import { keep } from './keep.ts'
import { pier } from './pier.ts'

export function openSkillView() {
  const { mock } = store
  skillView.open(settled(skill, mock), habits, { fresh: mockExam(skill, 0) !== null, left: mock && !mock.over ? Math.ceil(mock.left / 60000) : null, seen: Boolean(mock?.over) })
}

export function forget() {
  forgetSkill(skill)
  forgetHabits(habits)
  if (store.mock?.over) delete store.mock
  keep()
}

export async function openMockExam(what: 'start' | 'go' | 'result') {
  if (game.reading || pier) return
  const mock = what === 'start' ? startMock(skill, Date.now()) : store.mock
  if (!mock) return
  game.reading = true
  try {
    const papers = await Promise.all(mock.ids.map((id) => loadPaper(id, 'mock')))
    store.mock = mock
    const exam = new MockExam(mock, skill, habits, papers, { keep, close: () => { game.reading = false; editor.focus() } })
    document.body.append(exam.el)
    exam.open()
  } catch {
    game.reading = false
    toasts.show('모의고사를 펴지 못했어요. 연결을 보고 새로 고친 뒤 다시 열어 주세요.', { kind: 'bad', action: { name: '새로 고침', act: () => location.reload() } })
  }
}
