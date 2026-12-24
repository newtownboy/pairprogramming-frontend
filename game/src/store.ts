import type { Saved } from '../engine/world.ts'
import type { Problem } from '../engine/session.ts'
import { defaultSettings, type Settings } from './ui/settings.ts'

/** 브라우저에 남기는 것. 저장소를 못 쓰면 저장 없이 논다. */
export type Store = {
  version: 2
  at: number
  world: Saved | null
  /** 돌고 있는 코드. 멈췄으면 null */
  running: (string | null)[]
  drafts: string[]
  hints: Record<string, number>
  letter: string | null
  settings: Settings
  /** 오류로 멈춘 코드와 그 이유. 다시 왔을 때 보여 준다. */
  stopped: ({ code: string; problem: Problem } | null)[]
}

const KEY = 'living-island'
export const empty = (): Store => ({
  version: 2, at: Date.now(), world: null, running: [], drafts: ['harvest()\n'], hints: {}, stopped: [], letter: null, settings: defaultSettings
})

export function load(): Store {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (saved?.version === 2 && Array.isArray(saved.drafts) && Array.isArray(saved.running)) {
      return { ...empty(), ...saved, settings: { ...defaultSettings, ...saved.settings } }
    }
  } catch { /* 깨졌으면 처음부터 */ }
  return empty()
}

export function save(store: Store) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...store, at: Date.now() })); return true } catch { return false }
}

export const clear = () => { try { localStorage.removeItem(KEY) } catch { /* 저장소를 못 쓴다 */ } }
