import { LETTERS, type LetterText } from './content/letters.ts'

export const DAY_MS = 24 * 60 * 60 * 1000

/** order: 급한 주문(연습), bottle: 유리병 편지(측정). 먼저 본 문제로는 실력을 잴 수 없어, 측정 문제는 도착하기 전에 어디에도 보이지 않는다. */
export type Post = {
  id: string
  kind: 'order' | 'bottle'
  /** 갈림길 섬의 이 목표를 끝냈거나(goal), 앞 문제를 푼(solved) 뒤 */
  after: { goal: string } | { solved: string }
  days: number
}

const order = (id: string, goal: string, days = 0): Post => ({ id, kind: 'order', after: { goal }, days })
/** 앞의 연습 문제를 푼 다음 날에 오는 연습 문제. 앞에서 배운 것에 새 생각 하나를 더한다. */
const next = (solved: string, id: string): Post => ({ id, kind: 'order', after: { solved }, days: 1 })
/** 목표를 끝낸 날(또는 앞 문제를 푼 날) 첫날 문제, 그 문제를 푼 7일 뒤 다음 문제 */
const pair = (after: string | { solved: string }, first: string, later: string): Post[] => [
  { id: first, kind: 'bottle', after: typeof after === 'string' ? { goal: after } : after, days: 0 },
  { id: later, kind: 'bottle', after: { solved: first }, days: 7 }
]

/** 갈림길 섬의 편지. 첫 섬의 쿠폰 주문은 배와 함께 오므로 여기에 없다. */
export const POSTS: Post[] = [
  // 새로 더한 세 유형은 섬에서 배우지 않은 도구를 쓴다. 연습 편지에서 도구를 알려 주고, 그 문제를 푼 뒤에 첫날 문제가 온다.
  order('time-sheet', 'three'), ...pair({ solved: 'time-sheet' }, 'notice-board', 'parcel-strip'), order('light-sign', 'three', 3), next('light-sign', 'drying-ring'),
  ...pair('memo', 'repeat-call', 'card-trade'), order('stamp-rally', 'memo'), next('stamp-rally', 'lunch-tags'),
  ...pair('map', 'room-heat', 'strong-rival'), order('office-seats', 'map'), order('sign-board', 'map', 3),
  ...pair('short', 'exit-guide', 'meeting-spot'), order('slope-walk', 'short'), order('contact-chain', 'short', 3), next('contact-chain', 'chat-rooms'),
  order('fridge-repair', 'choose'),
  // 이 유형의 측정 문제는 heapq를 쓴다. 선물 상자에서 처음 배우므로, 그 문제를 푼 뒤에 첫날 문제가 온다.
  order('gift-wrap', 'full'), ...pair({ solved: 'gift-wrap' }, 'day-work', 'photo-order'),
  order('jam-jars', 'split'), ...pair({ solved: 'jam-jars' }, 'kitchen-board', 'market-tags'), order('roof-lights', 'split', 3),
  ...pair('drift', 'drone-battery', 'trip-dinner'), order('snow-slope', 'drift'), order('bundle-price', 'drift', 3),
  order('ferry-wait', 'belltower'), ...pair({ solved: 'ferry-wait' }, 'stage-carpets', 'lantern-oil'), order('radio-songs', 'belltower', 3)
]

/** 새 문제와, 그 자리에 있던 옛 문제. 옛 문제를 이미 푼 사람에게도 7일 뒤 편지는 그때부터 세어 온다. */
const REPLACED: Record<string, string> = { 'kitchen-board': 'bike-rental' }

/** 저장하는 것. 때는 모두 1970년부터의 ms */
export type Mail = {
  goals: Record<string, number>
  /** 문제를 처음 연 때, 제출한 횟수, 푼 때 */
  opened: Record<string, number>
  tries: Record<string, number>
  solved: Record<string, number>
  drafts: Record<string, string>
}

const newMail = (): Mail => ({ goals: {}, opened: {}, tries: {}, solved: {}, drafts: {} })

/** 저장된 편지함을 읽는다. 시계가 앞서 있던 때의 기록은 지금으로 당긴다. 그대로 두면 다음 편지가 몇 년 뒤에 올 수도 있다. */
export function openMail(saved: Partial<Mail> | null | undefined, now: number): Mail {
  const mail = { ...newMail(), ...structuredClone(saved ?? {}) }
  for (const times of [mail.goals, mail.opened, mail.solved]) for (const id in times) times[id] = Math.min(times[id], now)
  return mail
}

/** 처음 있었던 때만 남긴다. 다시 풀거나 다시 불러도 7일을 새로 세지 않는다. */
const once = (times: Record<string, number>, id: string, now: number) => { times[id] ??= now }

export const passGoals = (mail: Mail, ids: string[], now: number) => { for (const id of ids) once(mail.goals, id, now) }
export const openPost = (mail: Mail, id: string, now: number) => once(mail.opened, id, now)
export const tryPost = (mail: Mail, id: string) => { mail.tries[id] = (mail.tries[id] ?? 0) + 1 }
export const solvePost = (mail: Mail, id: string, now: number) => once(mail.solved, id, now)

/** 편지가 오는 때. 아직 정해지지 않았으면 null */
export function arrival({ after, days }: Post, mail: Mail): number | null {
  const from = 'goal' in after ? mail.goals[after.goal] : mail.solved[REPLACED[after.solved]] ?? mail.solved[after.solved]
  return from === undefined ? null : from + days * DAY_MS
}

export type Waiting = Post & LetterText & { at: number }

/** 도착했고 아직 풀지 않은 편지. 온 차례로, 같은 때 왔으면 연습으로 유형을 떠올리기 전에 풀도록 유리병이 먼저 */
export function waiting(mail: Mail, now: number): Waiting[] {
  return POSTS.flatMap((post) => {
    const at = arrival(post, mail)
    return at === null || at > now || mail.solved[post.id] !== undefined ? [] : [{ ...post, ...LETTERS[post.id], at }]
  }).sort((a, b) => a.at - b.at || a.kind.localeCompare(b.kind))
}
