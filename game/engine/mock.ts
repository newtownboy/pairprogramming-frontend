import { NO_READING, openReading, submitted, type Habits, type Reading } from './habits.ts'
import { judged, KINDS, LONGEST_LOOK, MOCK, mockExam, PROBLEMS, type Kind, type Skill } from './skill.ts'

/** 보고 있거나 마지막으로 본 모의고사 */
export type Mock = {
  ids: string[]
  /** 남은 시간(ms). 창을 닫거나 화면이 가려진 동안에는 줄지 않는다. */
  left: number
  /** 보고 있던 문제의 차례 */
  at: number
  drafts: Record<string, string>
  /** 낸 문제가 맞았는지. 문제마다 한 번만 낸다. */
  sent: Record<string, boolean>
  /** 낸 답의 실수 이름표. 맞았는지 알 수 있으니 끝날 때까지 여기에만 둔다. */
  found: Record<string, Reading>
  over: boolean
}

export function startMock(skill: Skill, seed: number, all = PROBLEMS): Mock | null {
  const ids = mockExam(skill, seed, all)
  return ids && { ids, left: MOCK.minutes * 60000, at: 0, drafts: {}, sent: {}, found: {}, over: false }
}

/** 지난 시간만큼 줄인다. 잠든 PC처럼 오래 건너뛴 시간은 세지 않는다. */
export function passTime(mock: Mock, ms: number) {
  if (!mock.over && ms > 0 && ms <= LONGEST_LOOK) mock.left = Math.max(0, mock.left - ms)
}

export function answer(mock: Mock, id: string, right: boolean, reading = NO_READING) {
  if (mock.over || mock.sent[id] !== undefined) return
  mock.sent[id] = right
  mock.found[id] = reading
}

/** 보고 있는 모의고사를 뺀 기록. 다른 창에서 맞았는지나 유형을 미리 알 수 없게 한다. */
export const settled = (skill: Skill, mock: Mock | undefined): Skill =>
  !mock || mock.over ? skill : Object.fromEntries(Object.entries(skill).filter(([id]) => !mock.ids.includes(id)))

/** 끝낸다. 열어 보고 내지 않은 문제는 못 푼 것으로 적는다. 열지 않은 문제는 처음 보는 문제로 남는다. */
export function finishMock(mock: Mock, skill: Skill, habits: Habits, now: number) {
  if (mock.over) return
  mock.over = true
  for (const id of mock.ids) if (skill[id] && mock.sent[id] === undefined) judged(skill, id, false, now)
  for (const [id, right] of Object.entries(mock.sent)) submitted(habits, id, mock.found[id] ?? NO_READING, right ? 'pass' : 'wrong', now)
}

/** 다음에 볼 유형. 맞히지 못한 문제의 유형 */
export const review = (mock: Mock): Kind[] => KINDS.filter((kind) => mock.ids.some((id) => PROBLEMS[id][0] === kind && !mock.sent[id]))

const objectOf = (value: unknown) => (typeof value === 'object' && value !== null && !Array.isArray(value) ? value : {}) as Record<string, unknown>

/** 저장을 읽는다. 문제가 바뀌어 더는 없는 모의고사는 버린다. */
export function openMock(saved: unknown, all = PROBLEMS): Mock | undefined {
  const { ids, left, at, drafts, sent, found, over } = objectOf(saved)
  if (!Array.isArray(ids) || ids.length !== MOCK.problems || new Set(ids).size !== ids.length) return
  if (!ids.every((id) => typeof id === 'string' && Object.hasOwn(all, id) && all[id][1] === 'mock') || !Number.isFinite(left)) return
  const only = <T>(from: unknown, type: string) => Object.fromEntries(Object.entries(objectOf(from)).filter(([id, value]) => ids.includes(id) && typeof value === type)) as Record<string, T>
  return {
    ids, left: Math.min(Math.max(0, left as number), MOCK.minutes * 60000), at: ids[at as number] ? at as number : 0,
    drafts: only<string>(drafts, 'string'), sent: only<boolean>(sent, 'boolean'),
    found: Object.fromEntries(Object.entries(only<object>(found, 'object')).map(([id, each]) => [id, openReading(each)])), over: over === true
  }
}
