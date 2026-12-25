import type { Saved } from '../engine/island.ts'
import { ISLANDS, openSaved } from '../engine/islands.ts'
import type { Daily } from '../engine/daily.ts'
import type { Habits } from '../engine/habits.ts'
import type { Problem } from '../engine/session.ts'
import type { Mock } from '../engine/mock.ts'
import type { Skill } from '../engine/skill.ts'
import type { Mail } from './mail.ts'
import { defaultSettings, type Settings } from './ui/settings.ts'

/** 섬마다 따로 남기는 것 */
export type IslandStore = {
  /** 이 섬을 마지막으로 돌린 때 */
  at: number
  world: Saved | null
  /** 돌고 있는 코드. 멈췄으면 null */
  running: (string | null)[]
  drafts: string[]
  hints: Record<string, number>
  /** 오류로 멈춘 코드와 그 이유. 다시 왔을 때 보여 준다. */
  stopped: ({ code: string; problem: Problem } | null)[]
}

/** 브라우저에 남기는 것. 저장소를 못 쓰면 저장 없이 논다. */
export type Store = {
  version: 3
  /** 지금 있는 섬 */
  now: string
  islands: Record<string, IslandStore>
  letter: string | null
  /** 갈림길 섬의 편지함 */
  mail?: Mail
  /** 문제마다의 첫 제출 기록 */
  skill?: Skill
  /** 자주 하는 실수와 코드 버릇. 코드는 담지 않는다. */
  habits?: Habits
  /** 보고 있거나 마지막으로 본 모의고사 */
  mock?: Mock
  /** 오늘의 물길 기록과 교역 배 */
  daily?: Daily
  /** 배를 보내고 아직 섬에 닿지 않은 사례 */
  owed?: { id: string; amount: number }
  settings: Settings
}

const KEY = 'toris-island'
/** 섬이 하나일 때(판 2)의 저장. 읽기만 하고 그대로 둔다. */
const OLD_KEY = 'living-island'

export const emptyIsland = (kind = ISLANDS.farm): IslandStore => ({ at: Date.now(), world: null, running: [], drafts: [kind.firstCode], hints: {}, stopped: [] })
export const empty = (): Store => ({ version: 3, now: 'farm', islands: { farm: emptyIsland() }, letter: null, settings: defaultSettings })

const text = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const parse = (text: string | null) => { try { return JSON.parse(text ?? 'null') } catch { return null } }
const whole = (island: any) => Array.isArray(island?.drafts) && Array.isArray(island.running)

/** 옛 저장은 첫 섬으로 옮긴다. */
export function upgrade(old: any): Store | null {
  if (old?.version !== 2 || !whole(old)) return null
  const { at, world, running, drafts, hints, stopped, letter, settings } = old
  const farm = { ...emptyIsland(), ...JSON.parse(JSON.stringify({ at, world, running, drafts, hints, stopped })) }
  return { ...empty(), islands: { farm }, letter: letter ?? null, settings: { ...defaultSettings, ...settings } }
}

const opens = (id: string, world: Saved | null) => { try { if (world) openSaved(id, world); return true } catch { return false } }

/** 섬 하나를 연다. 못 여는 섬은 새로 시작하되, 읽을 수 있는 코드는 남긴다. */
function openOne(id: string, each: any, lose: (id: string) => void): IslandStore {
  const kind = ISLANDS[id]
  if (whole(each) && opens(id, each.world ?? null)) return { ...emptyIsland(kind), ...each }
  lose(id)
  const drafts = Array.isArray(each?.drafts) ? each.drafts.filter((code: unknown) => typeof code === 'string') : []
  return { ...emptyIsland(kind), ...drafts.length && { drafts }, world: id === 'farm' ? null : kind.create().save() }
}

/** 열지 못한 것이 있으면 lost로 그 섬들과 원래 저장을 알린다. 섬이 비어 있으면 저장 전체를 못 읽은 것이다. */
export function load(lost: (ids: string[], text: string) => void = () => {}): Store {
  const current = text(KEY), saved = parse(current), ids: string[] = []
  if (saved?.version !== 3 || !saved.islands?.farm) {
    if (current) lost([], current)
    const old = text(OLD_KEY), store = upgrade(parse(old))
    if (!store) return empty()
    store.islands.farm = openOne('farm', store.islands.farm, (id) => ids.push(id))
    if (ids.length) lost(ids, old!)
    return store
  }
  // 모르는 섬은 더 새 판에서 만든 것일 수 있어 그대로 둔다.
  const islands = Object.fromEntries(Object.entries(saved.islands).map(([id, each]) => [id, ISLANDS[id] ? openOne(id, each, (id) => ids.push(id)) : each as IslandStore]))
  if (ids.length) lost(ids, current!)
  return { ...empty(), ...saved, now: islands[saved.now] && ISLANDS[saved.now] ? saved.now : 'farm', islands, settings: { ...defaultSettings, ...saved.settings } }
}

export function save(store: Store) {
  store.islands[store.now].at = Date.now()
  try { localStorage.setItem(KEY, JSON.stringify(store)); return true } catch { return false }
}

export const clear = () => { try { for (const key of [KEY, OLD_KEY]) localStorage.removeItem(key) } catch { /* 저장소를 못 쓴다 */ } }
