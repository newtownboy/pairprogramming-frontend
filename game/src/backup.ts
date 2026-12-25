import { openDaily } from '../engine/daily.ts'
import { openHabits } from '../engine/habits.ts'
import { ISLANDS, openSaved } from '../engine/islands.ts'
import { openMock } from '../engine/mock.ts'
import { openSkill } from '../engine/skill.ts'
import type { Mail } from './mail.ts'
import { empty, type IslandStore, type Store } from './store.ts'

const GAME = 'toris-island'
/** 다 키운 두 섬이 수십 KB라서 이보다 크면 우리 파일이 아니다. */
export const LARGEST = 2_000_000
const LONGEST_CODE = 100_000

/** 파일로 내보낼 글. 설정은 기기마다 다르니 넣지 않는다. */
export const pack = (store: Store) => wrap(store)

export function wrap({ version, now, islands, letter, mail, skill, habits, mock, daily, owed }: Partial<Store>) {
  return JSON.stringify({ game: GAME, version, now, islands, letter, mail, skill, habits, mock, daily, owed })
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const isCode = (value: unknown): value is string => typeof value === 'string' && value.length <= LONGEST_CODE
const only = <T>(from: unknown, fits: (value: unknown) => value is T) =>
  Object.fromEntries(Object.entries(isObject(from) ? from : {}).filter((each): each is [string, T] => fits(each[1])))
const isCount = (value: unknown): value is number => Number.isFinite(value) && (value as number) >= 0

function island(id: string, from: any): IslandStore {
  const { world, drafts, running, hints } = from
  if (!Array.isArray(drafts) || !drafts.length || drafts.length > 9 || !drafts.every((each) => each === null || isCode(each))) throw new Error('코드가 이상하다')
  let saved = null
  if (world !== null) {
    // 그 섬이 다시 적어 준 것만 쓴다.
    saved = openSaved(id, world).save()
  }
  const first = drafts.find(isCode) ?? ISLANDS[id].firstCode
  return {
    at: Date.now(), world: saved, hints: only(hints, isCount), stopped: [],
    drafts: drafts.map((each, i) => each ?? (Array.isArray(running) && isCode(running[i]) ? running[i] : first)),
    // 남이 준 파일일 수도 있으니 코드는 적용을 눌러야 돈다.
    running: drafts.map(() => null)
  }
}

/** 가져온 글을 살펴본다. 조금이라도 이상하면 null */
export function unpack(text: string): Omit<Store, 'settings'> | null {
  if (text.length > LARGEST) return null
  try {
    const from = JSON.parse(text)
    if (from?.game !== GAME || from.version !== 3 || !isObject(from.islands) || !from.islands.farm) return null
    const islands = Object.fromEntries(Object.keys(ISLANDS).filter((id) => (from.islands as object).hasOwnProperty(id)).map((id) => [id, island(id, from.islands[id])]))
    const { goals, opened, tries, solved, drafts } = isObject(from.mail) ? from.mail : {}
    const mail: Mail = { goals: only(goals, isCount), opened: only(opened, isCount), tries: only(tries, isCount), solved: only(solved, isCount), drafts: only(drafts, isCode) }
    const daily = openDaily(from.daily, Date.now())
    if (!isCode(daily.riverCode)) daily.riverCode = null
    if (!isCode(daily.smallCode)) daily.smallCode = null
    if (!isCode(daily.ship.code)) daily.ship.code = null
    // 받을 사례는 배가 줄 수 있는 만큼까지만 믿는다.
    const owed = isObject(from.owed) && /^ship-\d+-[\d-]{10}$/.test(String(from.owed.id)) && isCount(from.owed.amount) && from.owed.amount <= 1000 ? { id: String(from.owed.id), amount: Math.floor(from.owed.amount) } : undefined
    return { version: empty().version, now: Object.hasOwn(islands, from.now) ? from.now : 'farm', islands, letter: isCode(from.letter) ? from.letter : null, mail, skill: openSkill(from.skill, mail, Date.now()), habits: openHabits(from.habits, Date.now()), mock: openMock(from.mock), daily, ...owed && { owed } }
  } catch { return null }
}
