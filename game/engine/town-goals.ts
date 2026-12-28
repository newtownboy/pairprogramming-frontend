import type { Goal } from './island.ts'
import type { Town } from './town.ts'
import { UPGRADES } from './town-numbers.ts'

const counted = (id: string, now: (town: Town) => number, need: number): Goal<Town> => ({ id, done: (town) => now(town) >= need, count: (town) => [Math.min(now(town), need), need] })
const saving = (id: string): Goal<Town> => ({ id, done: (town) => town.owned.has(id), count: (town) => [town.coins, UPGRADES.find((each) => each.id === id)!.cost] })
/** 이 목표가 나온 뒤에 한 것만 센다. 전에 우연히 한 것으로 지나가면 무엇을 배우는 목표인지 모른다. */
const fresh = (id: string, name: string, need: number): Goal<Town> => ({ ...counted(id, (town) => town.counts[name] ?? 0, need), begin: (town) => { town.counts[name] = 0 } })
const homes = (town: Town) => Object.keys(town.counts).filter((name) => name.startsWith('gave-')).length

/**
 * 갈림길 섬의 목표. 글과 힌트는 src/content/town.ts에 있다.
 * 저장에는 몇 번째 목표인지만 남는다. 순서를 바꾸거나 사이에 넣으면 하던 저장이 다른 목표로 가니, 새 목표는 끝에 더한다.
 */
export const GOALS: Goal<Town>[] = [
  counted('parcel', (town) => town.counts.gives ?? 0, 1),
  counted('again', (town) => town.counts.gives ?? 0, 6),
  counted('three', homes, 3),
  saving('town2'),
  fresh('memo', 'direct', 3),
  saving('map'),
  fresh('short', 'short', 10),
  fresh('ebb', 'ebb', 5),
  counted('choose', (town) => town.steadyRate(), 280),
  fresh('full', 'full', 3),
  { ...fresh('split', 'split', 10), begin: (town) => town.forgetShares() },
  counted('drift', (town) => Math.max(...town.rafts.map((raft) => raft.good)), 3),
  saving('belltower')
]
