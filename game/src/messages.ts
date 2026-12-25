import type { Problem, Working } from '../engine/session.ts'
import type { Saved, ShopItem } from '../engine/island.ts'
import type { TrialResult } from '../engine/trial.ts'
import type { TownStatus } from '../engine/town.ts'
import type { FarmStatus } from '../engine/world.ts'
import type { IslandEvent, IslandState } from './shared/island.ts'

/** 섬과 따로 한 번 돌려 본다. 섬의 시계와 저장은 그대로다. */
export type Trying = { type: 'try'; code: string } & ({ of: 'river' | 'small'; day: string; number?: undefined } | { of: 'ship'; number: number; day?: undefined })
export type Tried = { type: 'tried'; of: 'river' | 'small' | 'ship'; day?: string; number?: number; result: TrialResult }

export type ToWorker =
  | Trying
  /** 섬을 연다. 떠난 뒤에 다시 보내면 파이썬은 그대로 두고 다른 섬을 연다. */
  | { type: 'open'; saved: Saved | null; codes: (string | null)[]; awayMs: number }
  | { type: 'apply'; robot: number; code: string }
  | { type: 'stop'; robot: number }
  | { type: 'buy'; id: string }
  | { type: 'order-done' }
  /** 갈림길 섬의 편지를 풀었다. 같은 편지를 다시 알려도 보상은 한 번뿐이다. */
  | { type: 'mail-done'; id: string; amount: number }
  /** 섬을 멈추고 마지막 저장을 달라. 답은 left */
  | { type: 'leave' }

export type RobotStatus = { name: string; working: Working; problem: Problem | null; line: number | null; output: string[] }

export type Status = {
  time: number
  coins: number
  rate: number
  shop: ShopItem[]
  owned: string[]
  goal: number
  /** 지금 목표를 어디까지 했는지. 셀 수 없으면 null */
  progress: [now: number, need: number] | null
  robots: RobotStatus[]
  /** 첫 섬일 때만 */
  farm?: FarmStatus
  /** 갈림길 섬일 때만 */
  town?: TownStatus
}

export type FromWorker =
  | Tried
  | { type: 'ready'; awayCoins: number }
  | { type: 'broken'; message: string }
  | { type: 'left'; saved: Saved }
  /** 0.1초마다. state와 saved는 1초마다, 또는 밭이나 건물이 바뀌었을 때만 들어 있다. */
  | { type: 'beat'; events: IslandEvent[]; status: Status; state?: IslandState; saved?: Saved }
  /** ok가 false면 읽을 수 없는 코드라 이전 코드가 계속 돈다. */
  | { type: 'applied'; robot: number; ok: boolean }
  | { type: 'bought'; id: string }
  | { type: 'passed'; ids: string[] }
  | { type: 'compared'; robot: number; before: number; after: number }
  /** id는 갈림길 섬에서 받은 것(편지나 교역 배)일 때만 */
  | { type: 'rewarded'; amount: number; id?: string }
  | { type: 'woke'; coins: number; ms: number }
