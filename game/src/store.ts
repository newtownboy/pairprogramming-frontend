import type { Saved } from '../engine/island.ts'
import { ISLANDS } from '../engine/islands.ts'
import type { Problem } from '../engine/session.ts'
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
  settings: Settings
}

const KEY = 'toris-island'
/** 섬이 하나일 때(판 2)의 저장. 읽기만 하고 그대로 둔다. */
const OLD_KEY = 'living-island'

export const emptyIsland = (kind = ISLANDS.farm): IslandStore => ({ at: Date.now(), world: null, running: [], drafts: [kind.firstCode], hints: {}, stopped: [] })
export const empty = (): Store => ({ version: 3, now: 'farm', islands: { farm: emptyIsland() }, letter: null, settings: defaultSettings })

const read = (key: string) => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null } }
const whole = (island: any) => Array.isArray(island?.drafts) && Array.isArray(island.running)

/** 옛 저장은 첫 섬으로 옮긴다. */
export function upgrade(old: any): Store | null {
  if (old?.version !== 2 || !whole(old)) return null
  const { at, world, running, drafts, hints, stopped, letter, settings } = old
  const farm = { ...emptyIsland(), ...JSON.parse(JSON.stringify({ at, world, running, drafts, hints, stopped })) }
  return { ...empty(), islands: { farm }, letter: letter ?? null, settings: { ...defaultSettings, ...settings } }
}

export function load(): Store {
  const saved = read(KEY)
  if (saved?.version !== 3 || !whole(saved.islands?.farm)) return upgrade(read(OLD_KEY)) ?? empty()
  const islands = Object.fromEntries(Object.entries(saved.islands).filter(([, each]) => whole(each)).map(([id, each]) => [id, { ...emptyIsland(), ...each as IslandStore }]))
  return { ...empty(), ...saved, now: islands[saved.now] ? saved.now : 'farm', islands, settings: { ...defaultSettings, ...saved.settings } }
}

export function save(store: Store) {
  store.islands[store.now].at = Date.now()
  try { localStorage.setItem(KEY, JSON.stringify(store)); return true } catch { return false }
}

export const clear = () => { try { for (const key of [KEY, OLD_KEY]) localStorage.removeItem(key) } catch { /* 저장소를 못 쓴다 */ } }
