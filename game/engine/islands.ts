import type { Island, IslandKind, Saved } from './island.ts'
import { town } from './town.ts'
import { farm } from './world.ts'

/** 지금 있는 섬들. 새 섬은 여기에 더하면 된다. */
export const ISLANDS: Record<string, IslandKind> = { farm: farm as IslandKind, town: town as IslandKind }

export const kindOf = (saved: Saved | null) => ISLANDS[saved?.island ?? 'farm'] ?? ISLANDS.farm

/** 저장을 끝까지 열어 본다. 이 섬의 것이 아니거나 어디 하나라도 깨졌으면 던진다. */
export function openSaved(id: string, saved: Saved): Island {
  if (kindOf(saved).id !== id) throw new Error('다른 섬의 저장이다')
  const island = ISLANDS[id].load(saved)
  island.state()
  island.details()
  island.shop()
  island.rate()
  return island
}

/** 저장이 없거나 깨졌으면 새 섬으로 시작한다. */
export function openIsland(saved: Saved | null): Island {
  const kind = kindOf(saved)
  try { if (saved) return kind.load(saved) } catch { /* 깨진 저장 */ }
  return kind.create()
}
