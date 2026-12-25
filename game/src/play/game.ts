// 지금 하고 있는 놀이. 저장한 것, 지금 있는 섬, 섬이 도는 Worker를 여기서 꺼내 쓴다.
import type { IslandKind } from '../../engine/island.ts'
import { openDaily } from '../../engine/daily.ts'
import { ISLANDS } from '../../engine/islands.ts'
import type { FarmSaved } from '../../engine/world.ts'
import { Coach } from '../coach.ts'
import { GOAL_TEXTS, GUIDE, SITUATIONS, SYNTAX, TOWN_FAILS, TOWN_GOAL_TEXTS, TOWN_GUIDE, TOWN_SITUATIONS, TOWN_SYNTAX } from '../content/index.ts'
import { Engine } from '../engine.ts'
import { openHabits } from '../../engine/habits.ts'
import { openMock } from '../../engine/mock.ts'
import { openSkill } from '../../engine/skill.ts'
import { openMail } from '../mail.ts'
import type { Status } from '../messages.ts'
import { keepAside } from '../rescue.ts'
import { emptyIsland, load } from '../store.ts'

/** 열지 못한 저장. kept가 false면 따로 남기지도 못했다. */
export let lost: { ids: string[]; text: string; kept: boolean } | null = null
export const store = load((ids, text) => { lost = { ids, text, kept: keepAside(text) } })
/** 한 번이라도 거뒀거나 다른 섬에 가 본 사람은 다시 온 사람이다. */
export const returning = Boolean(lost || Object.keys(store.islands).length > 1 || (store.islands.farm.world as FarmSaved | null)?.counts?.harvests)
if (!returning) Object.assign(store, { now: 'farm', islands: { farm: emptyIsland() } })
export const mail = store.mail = openMail(store.mail, Date.now())
export const skill = store.skill = openSkill(store.skill, store.mail, Date.now())
export const habits = store.habits = openHabits(store.habits, Date.now())
store.mock = openMock(store.mock)
export const daily = store.daily = openDaily(store.daily, Date.now())

/** 지금 있는 섬의 저장과 규칙 */
/** 지금 섬에서만 쓰는 것. 다른 섬으로 건너가면 모두 처음으로 돌린다. */
export const freshIsland = () => ({
  status: null as Status | null,
  coach: new Coach(),
  /** 지금 보이는 도움말과, 거기서 연 단계 수 */
  tipShown: null as string | null,
  tipSteps: 0,
  /** 지금 코드 바로 전에 잘 돌던 코드 */
  previous: [] as (string | null)[],
  /** 방금 적용하기 전에 돌던 코드 */
  before: [] as (string | null)[],
  /** 새 코드를 넣은 뒤 분당 수입이 어떻게 바뀌었는지 */
  compared: null as { before: number; after: number | null; until: number } | null,
  history: [] as { value: number; applied?: boolean }[],
  nextPoint: 0,
  /** 다음 점에 "코드를 바꿈" 표시를 할지 */
  flagged: false,
  /** 거뒀지만 아직 위쪽 숫자로 날아가는 중인 코인 */
  flying: 0,
  /** 친구마다 마지막으로 무언가 한 섬 시각 */
  acted: [] as number[],
  rides: [] as (Ride | undefined)[],
  failures: [] as string[],
  guest: undefined as string | undefined,
  ownedShown: '',
  newCommands: new Set<string>()
})

export const game = {
  /** 지금 있는 섬의 저장과 규칙 */
  here: store.islands[store.now],
  kind: ISLANDS[store.now] ?? ISLANDS.farm,
  /** 코드 칸에 보이는 친구 */
  tab: 0,
  /** 첫 화면을 지나 섬에 들어왔는지 */
  started: false,
  /** 건너가는 중인 섬 */
  going: null as IslandKind | null,
  /** 적용한 코드의 답을 기다리는지 */
  sending: false,
  /** 문제지를 펴는 중이거나 풀고 있는지 */
  reading: false,
  size: { width: 0, height: 0 },
  ...freshIsland()
}

/** 섬마다 다른 글 */
export const words = () => game.kind.id === 'town'
  ? { goals: TOWN_GOAL_TEXTS, guide: TOWN_GUIDE, syntax: TOWN_SYNTAX, situations: TOWN_SITUATIONS, fails: TOWN_FAILS }
  : { goals: GOAL_TEXTS, guide: GUIDE, syntax: SYNTAX, situations: SITUATIONS, fails: Object.fromEntries(Object.entries(SITUATIONS).map(([id, { say }]) => [id, say])) }

export const engine = new Engine(() => new Worker(new URL('../engine.worker.ts', import.meta.url), { type: 'module' }))

/** 친구마다 이번에 해류를 탄 기록. 부두에 닿는 순간 규칙은 다음 물길로 넘어가므로, 마지막 모습은 여기 남은 것으로 보인다. */
type Ride = { sea: number[][] | null; path: number[]; got: number; ended: number | null }

/** 배로 갈 수 있는 섬. 등대를 켠 뒤에 길이 열린다. */
export function nextIsland() {
  const other = Object.values(ISLANDS).find((each) => each.id !== game.kind.id)
  // 첫 섬을 잃어 등대가 없어도, 가 본 섬에는 다시 갈 수 있다.
  return other && (game.kind.id !== 'farm' || game.status?.owned.includes('lighthouse') || store.islands[other.id]?.world) ? other : null
}
