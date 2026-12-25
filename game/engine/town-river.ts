import { RIVER } from './town-numbers.ts'
import { dice } from './town-map.ts'

/**
 * 뗏목 하나의 형편. ride: 몇 번째로 타는지. x: 떠내려온 칸 수(0이면 아직 부두), y: 물길, got: 이번에 건진 조개,
 * next: 이때부터 다시 탈 수 있다. good: 이어서 잘 탄 횟수
 */
export type Raft = { ride: number; x: number; y: number; got: number; next: number; good: number }

export const newRaft = (): Raft => ({ ride: 0, x: 0, y: START, got: 0, next: 0, good: 0 })
/** 늘 가운데 물길에서 떠난다. */
export const START = (RIVER.lanes - 1) / 2

/** sea[y][x]는 y번 물길에 x번째로 닿는 칸의 조개. 탄 횟수로만 정해져서, 떠나기 전에 읽은 것과 탄 뒤의 것이 늘 같다. */
export function makeSea(seed: number, robot: number, ride: number) {
  const [low, high] = RIVER.shells
  return Array.from({ length: RIVER.lanes }, (_, y) => Array.from({ length: RIVER.length }, (_, x) => {
    const roll = (n: number) => dice(seed, 23, robot, ride, y, x, n)
    return roll(0) < RIVER.share ? low + Math.floor(roll(1) * (high - low + 1)) : 0
  }))
}
