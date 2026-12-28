// 막혔을 때 무엇부터 도울지와, 다음에 어느 편지를 권할지를 기록으로 정한다. AI를 부르지 않는다. 글은 src/content/help.ts에 있다.
import { kindOf, type Found, type Habits, type Help, type Label, type Reading, type Verdict } from './habits.ts'
import { PROBLEMS, type Kind, type Skill } from './skill.ts'

// --- 도움말 ------------------------------------------------------------

export type Advice = {
  verdict: Exclude<Verdict, 'pass' | 'running'>
  /** 예시는 모두 맞고 다른 입력에서 막혔는지 */
  hidden: boolean
  /** 확실한 실수가 없으면 null */
  label: Label | null
  line: number | null
  /** 그 문제의 몇 번째 흔한 오답과 같은지 */
  wrong: 1 | 2 | null
  /** 같은 실수를 고친 적 있는 다른 문제 가운데 가장 최근 것 */
  past: string | null
  /** 처음부터 열어 둘 단계. 전에 같은 실수를 고칠 때 통한 단계다. */
  start: Exclude<Help, 0>
}

/** 연습 편지에서만 돕는다. 실력을 재는 문제와 모의고사에서 도우면 잰 값이 달라진다. */
export const helps = (source: string) => PROBLEMS[source]?.[1] === 'practice'

/** 유리병 편지로 와서 실력을 재는 문제 */
const measures = (source: string) => ['day0', 'day7'].includes(PROBLEMS[source]?.[1])

/** 실수가 여럿이면 전에도 자주 한 것부터 말한다. */
export function advise(record: Habits, source: string, verdict: Verdict, { labels }: Reading, hidden = false): Advice | null {
  if (!helps(source) || verdict === 'pass' || verdict === 'running') return null
  const often = (label: Label) => record.notes.filter((each) => each.label === label && each.source !== source).length
  const [top] = [...labels].sort((a, b) => often(b.label) - often(a.label))
  if (!top) return { verdict, hidden, label: null, line: null, wrong: null, past: null, start: 1 }
  const mended = record.notes.filter((each) => each.label === top.label && each.fixed).sort((a, b) => b.at - a.at)
  return { verdict, hidden, label: top.label, line: top.line, wrong: top.wrong ?? null, past: mended.find((each) => each.source !== source)?.source ?? null, start: mended[0]?.help || 1 }
}

/**
 * 유리병 편지에서 한 실수를 돌아본다. 실력은 첫 제출로만 재므로, 그 뒤에 알려 주면 잰 값이 달라지지 않는다.
 * 다 풀었으면 푸는 동안 한 실수를 최근 것부터, 두 번 이상 막혀 창을 닫으면 마지막 답의 실수만 준다. 아는 실수가 없으면 비운다.
 * misses: 이번에 창을 열고 막힌 답들, before: 전에 이미 막힌 적이 있는지
 */
export function lookBack(source: string, misses: Reading[], before: boolean, solved: boolean): Found[] {
  if (!measures(source) || !solved && misses.length + Number(before) < 2) return []
  const found = (solved ? [...misses].reverse() : misses.slice(-1)).flatMap((each) => each.labels.slice(0, 1))
  return found.filter((each, i) => found.findIndex((other) => other.label === each.label && other.wrong === each.wrong) === i).slice(0, 3)
}

// --- 다음 편지 ---------------------------------------------------------

/** week: 7일 뒤 문제가 왔음, weak: 첫 제출로 못 푼 적이 많은 유형, fade: 푼 지 오래된 유형 */
export type Why = 'week' | 'weak' | 'fade'
type Post = { id: string }

/** 이만큼 지나면 잊을 때가 됐다고 본다. 재서 얻은 값이 아니다. */
const FADE = 7 * 86400000

/** 유형마다 첫 제출로 못 푼 것과 푼 것, 마지막으로 푼 때 */
function history(skill: Skill) {
  const kinds = new Map<Kind, { missed: number; right: number; last: number }>()
  let latest: { kind: Kind; at: number } | null = null
  for (const [id, { first, solved }] of Object.entries(skill)) {
    const kind = kindOf(id)
    if (!kind) continue
    const each = kinds.get(kind) ?? { missed: 0, right: 0, last: 0 }
    if (first !== null) each[first ? 'right' : 'missed']++
    if (solved !== null) {
      each.last = Math.max(each.last, solved)
      if (!latest || solved > latest.at) latest = { kind, at: solved }
    }
    kinds.set(kind, each)
  }
  return { kinds, latest: latest?.kind ?? null }
}

/**
 * 온 편지를 권하는 차례로 줄 세운다. 나중에 하기로 한 것(later)은 늘 뒤로 간다.
 * 약한 유형만 잇따라 내면 지치므로 방금 푼 유형은 당기지 않는다.
 * 같은 유형의 재는 문제가 와 있으면 연습을 당기지 않는다. 연습부터 하면 처음 실력을 잴 수 없다.
 */
export function nextLetters<T extends Post>(waiting: T[], skill: Skill, later: string[], now: number): { post: T; why: Why | null }[] {
  const { kinds, latest } = history(skill)
  const measures = new Set(waiting.filter((each) => !helps(each.id)).map((each) => kindOf(each.id)))
  const why = ({ id }: T): Why | null => {
    if (PROBLEMS[id]?.[1] === 'day7') return 'week'
    const kind = kindOf(id), past = kind && kinds.get(kind)
    if (!past || !helps(id) || measures.has(kind) || waiting.length < 2) return null
    if (kind !== latest && past.missed > past.right) return 'weak'
    return past.last && now - past.last >= FADE ? 'fade' : null
  }
  const rank = (reason: Why | null) => reason ? ['week', 'weak', 'fade'].indexOf(reason) : 3
  return waiting.map((post) => ({ post, why: why(post) }))
    .sort((a, b) => later.indexOf(a.post.id) - later.indexOf(b.post.id) || rank(a.why) - rank(b.why))
}
