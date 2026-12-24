import type { Problem, Working } from '../engine/session.ts'
import type { Upgrade } from '../engine/numbers.ts'
import type { Saved } from '../engine/world.ts'
import type { IslandEvent, IslandState } from './shared/island.ts'

export type ToWorker =
  | { type: 'open'; saved: Saved | null; codes: (string | null)[]; awayMs: number }
  | { type: 'apply'; robot: number; code: string }
  | { type: 'stop'; robot: number }
  | { type: 'buy'; id: string }
  | { type: 'order-done' }

export type RobotStatus = { name: string; working: Working; problem: Problem | null; line: number | null; output: string[] }

export type Status = {
  time: number
  coins: number
  rate: number
  prices: Record<string, number>
  fullPrices: Record<string, number>
  /** 와 있는 손님 배가 찾는 작물과 떠날 때까지 남은 시간(ms) */
  feast: { kind: string; left: number } | null
  shop: (Upgrade & { affordable: boolean })[]
  owned: string[]
  goal: number
  /** 지금 목표를 어디까지 했는지. 셀 수 없으면 null */
  progress: [now: number, need: number] | null
  order: 'none' | 'here' | 'done'
  orderReward: number
  robots: RobotStatus[]
}

export type FromWorker =
  | { type: 'ready'; awayCoins: number }
  | { type: 'broken'; message: string }
  /** 0.1초마다. state와 saved는 1초마다, 또는 밭이나 건물이 바뀌었을 때만 들어 있다. */
  | { type: 'beat'; events: IslandEvent[]; status: Status; state?: IslandState; saved?: Saved }
  /** ok가 false면 읽을 수 없는 코드라 이전 코드가 계속 돈다. */
  | { type: 'applied'; robot: number; ok: boolean }
  | { type: 'bought'; id: string }
  | { type: 'passed'; ids: string[] }
  | { type: 'compared'; robot: number; before: number; after: number }
  | { type: 'rewarded'; amount: number }
  | { type: 'woke'; coins: number; ms: number }
