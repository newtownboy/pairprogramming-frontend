// 편지: 첫 섬의 급한 주문과 갈림길 섬의 문제 편지
import { helpSteps, LETTERS, SHELF, WHY_TEXTS } from '../content/index.ts'
import { articles, helped, submitted, type Reading, type Verdict } from '../../engine/habits.ts'
import { advise, nextLetters } from '../../engine/help.ts'
import { settled } from '../../engine/mock.ts'
import { judged, look, openProblem } from '../../engine/skill.ts'
import { Letter } from '../letter.ts'
import { openPost, passGoals, POSTS, solvePost, tryPost, waiting, type Waiting } from '../mail.ts'
import { loadPaper } from '../papers.ts'
import type { Status } from '../messages.ts'
import { store, mail, skill, habits, game, words, engine } from './game.ts'
import { envelope, toasts } from './screen.ts'
import { keep } from './keep.ts'
import { coin } from './money.ts'

export const letter = new Letter(store.letter)

/** 첫 섬의 급한 주문. 배가 와 있을 때만 보인다. */
export function drawOrder(farm: Status['farm']) {
  envelope.set(farm?.order !== 'here' ? null : {
    from: '급한 주문 배의 선장', title: '쿠폰 정산이 급해요', state: 'reading', reward: [coin(farm.orderReward)],
    body: '손님이 몰려서 할인한 금액을 셀 수가 없어요. 함수 하나만 짜 주면 사례하고, 섬에 걸 깃발도 줄게요.\n\n안 해도 손해는 없어요. 섬은 그동안에도 계속 일해요.'
  })
}

function openLetter() {
  envelope.close()
  measure(letter, 'coupon-use')
  document.body.append(letter.el)
  letter.open(skill['coupon-use'].sent === null)
}

/** 실력은 처음 보는 문제의 첫 제출로만 잰다. */
function measure(paper: Letter, id: string) {
  openProblem(skill, id, Date.now())
  paper.onLook = (ms, idle) => look(skill, id, ms, idle)
  paper.onJudged = (verdict, reading, hidden) => { judged(skill, id, verdict === 'pass', Date.now()); submitted(habits, id, reading, verdict, Date.now()); keep(); return aidFor(id, verdict, reading, hidden) }
}

/** 연습 편지에서 막혔을 때 하나씩 여는 도움말 */
function aidFor(id: string, verdict: Verdict, reading: Reading, hidden: boolean) {
  const advice = advise(habits, id, verdict, reading, hidden)
  if (!advice) return null
  const { guide, syntax } = words(), shelf = [...guide, ...syntax]
  const names = articles(id, advice.label, verdict, reading.habits, SHELF, (name) => shelf.some((each) => each.name === name))
  return {
    steps: helpSteps(id, advice, (past) => LETTERS[past]?.title ?? null, names.map((name) => shelf.find((each) => each.name === name)!)), start: advice.start,
    onOpen(step: number) { if (advice.label) { helped(habits, id, advice.label, step as 1 | 2 | 3); keep() } }
  }
}

/** 처음 풀 때 한 번 주는 조개 */
const THANKS = { order: 150, bottle: 300 }
/** 나중에 하기로 한 편지. 다른 편지가 있으면 그것부터 보인다. */
let putOffs: string[] = []
let post: Waiting | null = null

/** 온 편지는 여럿이어도 한 통만 보인다. */
export function drawMail() {
  const all = waiting(mail, Date.now())
  const next = nextLetters(all, settled(skill, store.mock), putOffs, Date.now())[0]
  post = next?.post ?? null
  envelope.set(post && {
    label: post.kind === 'order' ? '급한 주문' : '유리병 편지', note: all.length > 1 ? `온 편지 ${all.length}통` : undefined,
    from: post.from, title: post.title, body: next.why ? `${WHY_TEXTS[next.why]}\n\n${post.body}` : post.body, state: 'reading', reward: [coin(THANKS[post.kind])]
  })
}

export function putOff() {
  envelope.close()
  if (!post || game.kind.id === 'farm') return
  putOffs = [...putOffs.filter((id) => id !== post!.id), post.id]
  drawMail()
}

export const openNews = () => game.kind.id === 'farm' ? openLetter() : void openPaper()

async function openPaper() {
  if (!post || game.reading) return
  const { id, kind: sort } = post
  game.reading = true
  try {
    const paper = new Letter(mail.drafts[id] ?? null, await loadPaper(id, sort))
    envelope.close()
    openPost(mail, id, Date.now())
    measure(paper, id)
    paper.onDraft = (code) => { mail.drafts[id] = code }
    paper.onTry = () => { tryPost(mail, id); keep() }
    paper.onPass = () => { solvePost(mail, id, Date.now()); keep(); drawMail(); thank(id) }
    paper.onClose = () => { game.reading = false; keep() }
    document.body.append(paper.el)
    paper.open(skill[id].sent === null)
    keep()
  } catch {
    game.reading = false
    toasts.show('편지를 펴지 못했어요. 연결을 보고 새로 고친 뒤 다시 열어 주세요.', { kind: 'bad', action: { name: '새로 고침', act: () => location.reload() } })
  }
}

const thank = (id: string) => { const amount = THANKS[POSTS.find((each) => each.id === id)!.kind]; engine.tell({ type: 'mail-done', id, amount }) }

/** 섬을 열 때, 이미 지난 목표의 편지를 부르고 받지 못한 사례를 받는다. 두 번 불러도 처음만 남는다. */
export function checkMail() {
  if (game.kind.id !== 'town') return
  if (store.owed) engine.tell({ type: 'mail-done', ...store.owed })
  passGoals(mail, game.kind.goals.slice(0, game.here.world?.goal ?? 0).map((each) => each.id), Date.now())
  for (const id of Object.keys(mail.solved)) if (POSTS.some((each) => each.id === id)) thank(id)
}
