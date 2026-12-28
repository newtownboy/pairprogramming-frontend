// 자주 하는 실수와 코드 버릇을 쌓고, 지금 막힌 것과 닮은 지난 기록을 찾는다.
// 이름표는 engine/python/habits.py가 붙이고, 이름표의 글은 src/content/habits.ts에 있다.
// 코드는 담지 않는다. 글은 이름표에서 찾을 수 있으니 저장에는 이름표만 둔다.
import { PROBLEMS } from './skill.ts'
import type { Kind } from './skill.ts'

export const LABELS = [
  'no-start', 'other-island', 'no-quotes', 'no-call', 'name-not-price', 'shared-rows', 'returns-early', 'edge-missed',
  'one-way', 'one-side', 'cut-average', 'square-only', 'set-drops-twins', 'stops-before-first', 'late-mark', 'search-again',
  // 아래는 코드의 모양으로 알 수 없어, 흔한 오답과 견주어 붙인다(mistakes.py).
  'near-sighted', 'once-only', 'counts-twice', 'order-missed', 'condition-missed'
] as const
export type Label = (typeof LABELS)[number]

export const HABITS = ['nested-loop', 'index-loop', 'dict', 'set', 'comprehension', 'sort', 'queue', 'heap', 'own-function'] as const
export type Habit = (typeof HABITS)[number]

/** 도움의 단계: 1 어디를 볼지, 2 무엇이 어긋났는지, 3 어떤 개념이 필요한지. 0은 도움 없이 */
export type Help = 0 | 1 | 2 | 3

export type Note = {
  /** 편지 문제나 목표의 id */
  source: string
  label: Label
  /** 마지막으로 그런 때 */
  at: number
  /** 고치기 전까지 같은 실수로 낸 횟수 */
  times: number
  /** 고칠 때까지 본 도움의 단계 */
  help: Help
  fixed: boolean
}

/** styles: 문제마다 마지막으로 맞힌 코드의 버릇. 오래된 것부터 있다. */
export type Habits = { notes: Note[]; styles: [string, Habit[]][] }

export const MOST = { notes: 200, styles: 60, days: 180, found: 3, articles: 2 }
const DAY = 86400000

/** wrong: 그 문제의 몇 번째 흔한 오답과 같은지 */
export type Found = { label: Label; line: number | null; wrong?: 1 | 2 | null }
/** habits.py와 mistakes.py의 답 */
export type Reading = { labels: Found[]; habits: Habit[] }
export const NO_READING: Reading = { labels: [], habits: [] }
/** 채점의 답. 섬에서 돌고 있는 코드는 running */
export type Verdict = 'pass' | 'wrong' | 'slow' | 'error' | 'running'

/** 섬의 목표에는 유형이 없다. */
export const kindOf = (source: string): Kind | null => PROBLEMS[source]?.[0] ?? null

function trim(record: Habits, now: number) {
  record.notes = record.notes.filter((each) => now - each.at < MOST.days * DAY).sort((a, b) => a.at - b.at).slice(-MOST.notes)
  record.styles = record.styles.slice(-MOST.styles)
}

/** 코드를 낼 때마다 부른다. 이름표는 채점 결과에 따라 달리 붙어서, 안 보인다고 고친 것은 아니다. 통과해야 고친 것으로 적는다. */
export function submitted(record: Habits, source: string, reading: Reading, verdict: Verdict, now: number) {
  const open = record.notes.filter((each) => each.source === source && !each.fixed)
  const found = new Set(reading.labels.map((each) => each.label))
  for (const note of open) {
    if (found.has(note.label)) { note.times++; note.at = now } else if (verdict === 'pass') note.fixed = true
  }
  for (const label of found) if (!open.some((each) => each.label === label)) record.notes.push({ source, label, at: now, times: 1, help: 0, fixed: false })
  if (verdict === 'pass') record.styles = [...record.styles.filter(([id]) => id !== source), [source, reading.habits]]
  trim(record, now)
}

/** 도움을 연 단계를 적는다. 고친 뒤에 어느 단계가 통했는지 알 수 있다. */
export function helped(record: Habits, source: string, label: Label, step: Help) {
  for (const note of record.notes) if (note.source === source && note.label === label && !note.fixed) note.help = Math.max(note.help, step) as Help
}

/**
 * 지금 막힌 것과 닮은 지난 기록. 같은 실수를 앞에, 그다음 같은 유형, 그 안에서는 최근 것부터.
 * 닮은 것이 없으면 비운다. 지금 문제의 아직 못 고친 기록은 지난 일이 아니라서 뺀다.
 */
export function similar(record: Habits, source: string, labels: Label[]): Note[] {
  const kind = kindOf(source)
  const near = (note: Note) => (labels.includes(note.label) ? 2 : 0) + (kind && kindOf(note.source) === kind ? 1 : 0)
  return record.notes.filter((each) => near(each) && (each.source !== source || each.fixed))
    .sort((a, b) => near(b) - near(a) || b.at - a.at).slice(0, MOST.found)
}

type Tool = { name: string; habit: Habit }
export type Shelf = { labels: Record<Label, string[]>; kinds: Record<Kind, Tool[]> }

/**
 * 도감에서 볼 글의 이름. 실수를 알면 그 실수의 글만 준다. 모르면 유형에 맞는 도구의 글을 주되,
 * 이미 그런 도구를 썼거나 오류로 멈췄으면 막힌 까닭이 아니므로 주지 않는다. exists: 지금 도감에 있는지
 */
export function articles(source: string, label: Label | null, verdict: Verdict, used: Habit[], shelf: Shelf, exists: (name: string) => boolean): string[] {
  const kind = kindOf(source), tools = kind && verdict !== 'error' ? shelf.kinds[kind] : []
  const names = label ? shelf.labels[label] : tools.some((each) => used.includes(each.habit)) ? [] : tools.map((each) => each.name)
  return names.filter(exists).slice(0, MOST.articles)
}

/** 맞힌 문제 가운데 그 버릇이 나온 문제의 수 */
export function tally(record: Habits) {
  const used = Object.fromEntries(HABITS.map((each) => [each, record.styles.filter(([, habits]) => habits.includes(each)).length]))
  return { problems: record.styles.length, used: used as Record<Habit, number> }
}

const isMock = (note: Note) => PROBLEMS[note.source]?.[1] === 'mock'
/** 모의고사의 실수. 답을 한 번만 내니 고칠 수 없다. */
export const fromMocks = (record: Habits) => gather(record.notes.filter(isMock))
/** 고친 실수 */
export const mended = (record: Habits) => gather(record.notes.filter((each) => each.fixed))
/** 아직 고치는 중인 실수의 수 */
export const unmended = (record: Habits) => record.notes.filter((each) => !each.fixed && !isMock(each)).length

/** 이름표마다 모은다. 여러 문제에서 한 것부터. */
function gather(notes: Note[]) {
  const count = new Map<Label, number>()
  for (const { label } of notes) count.set(label, (count.get(label) ?? 0) + 1)
  return [...count].map(([label, times]) => ({ label, times })).sort((a, b) => b.times - a.times)
}

export function forgetHabits(record: Habits) {
  record.notes = []
  record.styles = []
}

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
/** 저장해 둔 이름표를 읽는다. 모르는 것은 버린다. */
export function openReading(saved: unknown): Reading {
  const { labels, habits } = (saved ?? {}) as Record<string, unknown>
  const found = list(labels).filter((each): each is Found => LABELS.includes((each as Found)?.label))
  return { labels: found.map(({ label, line, wrong }) => ({ label, line: Number.isInteger(line) ? line : null, wrong: wrong === 1 || wrong === 2 ? wrong : null })), habits: HABITS.filter((each) => list(habits).includes(each)) }
}

/** 저장을 읽는다. 모르는 이름표와 모양이 틀린 것은 버린다. */
export function openHabits(saved: unknown, now: number): Habits {
  const { notes, styles } = (saved ?? {}) as Partial<Habits>
  const record: Habits = { notes: [], styles: [] }
  for (const each of Array.isArray(notes) ? notes : []) {
    if (!each || typeof each.source !== 'string' || each.source.length > 40 || !LABELS.includes(each.label) || !Number.isFinite(each.at) || each.at < 0) continue
    record.notes.push({
      source: each.source, label: each.label, at: Math.min(each.at, now), times: Number.isInteger(each.times) && each.times > 0 ? each.times : 1,
      help: [0, 1, 2, 3].includes(each.help) ? each.help : 0, fixed: each.fixed === true
    })
  }
  for (const each of Array.isArray(styles) ? styles : []) {
    if (Array.isArray(each) && PROBLEMS[each[0]] && Array.isArray(each[1])) record.styles.push([each[0], HABITS.filter((habit) => each[1].includes(habit))])
  }
  trim(record, now)
  return record
}
