import type { Goal } from './island.ts'
import type { Town } from './town.ts'
import { UPGRADES } from './town-numbers.ts'

const counted = (id: string, now: (town: Town) => number, need: number): Goal<Town> => ({ id, done: (town) => now(town) >= need, count: (town) => [now(town), need] })
const saving = (id: string): Goal<Town> => ({ id, done: (town) => town.owned.has(id), count: (town) => [town.coins, UPGRADES.find((each) => each.id === id)!.cost] })
const homes = (town: Town) => Object.keys(town.counts).filter((name) => name.startsWith('gave-')).length

/** 갈림길 섬의 목표. 세 단계를 놀아 보는 데 필요한 것만 있다. 글과 힌트는 src/content/town.ts에 있다. */
export const GOALS: Goal<Town>[] = [
  counted('parcel', (town) => town.counts.gives ?? 0, 1),
  counted('again', (town) => town.counts.gives ?? 0, 6),
  counted('three', homes, 3),
  saving('town2'),
  counted('far', homes, 6),
  saving('map'),
  counted('fast', (town) => town.rate(), 120)
]
