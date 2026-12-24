import type { Island, IslandKind, Saved } from './island.ts'
import { town } from './town.ts'
import { farm } from './world.ts'

/** 지금 있는 섬들. 새 섬은 여기에 더하면 된다. */
export const ISLANDS: Record<string, IslandKind> = { farm: farm as IslandKind, town: town as IslandKind }

export const kindOf = (saved: Saved | null) => ISLANDS[saved?.island ?? 'farm'] ?? ISLANDS.farm

/** 저장이 없거나 깨졌으면 새 섬으로 시작한다. */
export function openIsland(saved: Saved | null): Island {
  const kind = kindOf(saved)
  try { if (saved) return kind.load(saved) } catch { /* 깨진 저장 */ }
  return kind.create()
}
