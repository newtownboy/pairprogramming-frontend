// 갈림길 섬의 땅 모양과 색. 흰 석회 절벽 위의 납작한 땅에 모랫길이 한 단 낮게 파여 있습니다.
import * as THREE from 'three'
import { clamp, mix, noise, smooth } from './geo.ts'

/** 길인 칸, 물에 잠긴 칸. "x,y"로 적습니다. */
export type Layout = { open: Set<string>; wet: Set<string> }
type Size = { w: number; h: number }

/** 길과 그 밖의 땅의 높이. 친구들은 높이 0.1에 섭니다. */
export const LANE = 0.07, TOP = 0.3
/** 부두 다리가 놓이는 서쪽 물가까지의 칸 */
export const WEST = 1.7

export function townFrame({ w, h }: Size) {
  const m = 1.75 + Math.min(w, h) * 0.04, x0 = -0.5 - m - WEST, x1 = w - 0.5 + m, z0 = -0.9 - m, z1 = h - 0.5 + m
  return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2 }
}

export function townInland(x: number, z: number, s: Size): number {
  const f = townFrame(s), r = Math.min(f.hx, f.hz) * 0.36
  const qx = Math.abs(x - f.cx) - f.hx + r, qz = Math.abs(z - f.cz) - f.hz + r
  const d = r - Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - Math.min(Math.max(qx, qz), 0)
  // 첫 섬보다 물가가 들쭉날쭉합니다.
  return d + (noise(x * 0.55, z * 0.55, 103) - 0.5) * 1.35 + (noise(x * 1.5, z * 1.5, 104) - 0.5) * 0.25
}

/** 가장 가까운 길까지의 거리. 길 안은 0 이하 */
function lane(x: number, z: number, open: Set<string>) {
  const cx = Math.round(x), cz = Math.round(z)
  let best = 9
  for (let j = cz - 1; j <= cz + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
    if (!open.has(`${i},${j}`)) continue
    const dx = Math.abs(x - i) - 0.46, dz = Math.abs(z - j) - 0.46
    best = Math.min(best, Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0))
  }
  return best
}

const LEDGE = -0.34
export function townHeight(x: number, z: number, s: Size, layout?: Layout): number {
  const d = townInland(x, z, s)
  // 윗땅, 중간 턱, 물속으로 이어지는 두 단 절벽
  const wide = 0.12 + noise(x * 0.4, z * 0.4, 105) * 0.35
  let y = mix(LEDGE, TOP, smooth(0.5 + wide, 0.72 + wide, d))
  y = mix(-1.5, y, smooth(-0.02, 0.26, d)) - Math.max(0, -d) * 1.2
  y += (noise(x * 0.9, z * 0.9, 106) - 0.5) * 0.08 * smooth(0.7, 1.4, d)
  // 부두 다리가 지나가는 자리는 낮게
  if (x < -0.4) y = Math.min(y, mix(LANE - 0.03, y, smooth(0.62, 1.2, Math.abs(z))))
  if (layout) y = mix(LANE, y, smooth(0.05, 0.2, lane(x, z, layout.open) + (noise(x * 3, z * 3, 107) - 0.5) * 0.1))
  return y
}

const col = (v: string) => new THREE.Color(v)
const TURF = [col('#5C9A86'), col('#7DB79C'), col('#A9CDA6')], LIME = [col('#8FA6B2'), col('#D5D9D3'), col('#F8F4E8')]
const SAND = [col('#D9BE8C'), col('#F1DDAF')], EDGE = col('#47606A'), DEEP = col('#3F7F78'), WETSAND = col('#A89A78')
const other = new THREE.Color()

/** 자리와 높이, 위를 보는 정도(up)로 땅 색을 정합니다. */
export function townColor(c: THREE.Color, x: number, y: number, z: number, up: number, layout?: Layout) {
  const t = noise(x * 0.35, z * 0.35, 109) + (noise(x * 1.3, z * 1.3, 110) - 0.5) * 0.3
  c.copy(TURF[0]).lerp(TURF[1], clamp(t * 1.7)).lerp(TURF[2], clamp(t * 2 - 1.1) * 0.7)
  if (y < TOP - 0.1) {
    // 절벽의 가로 층
    const band = 0.5 + 0.5 * Math.sin(y * 21 + noise(x * 0.8, z * 0.8, 111) * 3)
    other.copy(LIME[0]).lerp(LIME[1], smooth(-1.25, -0.7, y)).lerp(LIME[2], band * 0.7 * smooth(-1, -0.5, y))
    c.lerp(other, y < LEDGE - 0.08 ? 1 : 1 - smooth(0.72, 0.9, up))
  }
  if (!layout) return c
  const d = lane(x, z, layout.open)
  if (d > 0.55) return c
  // 막힌 칸은 짙은 풀, 길가는 돌 테두리
  c.lerp(DEEP, smooth(0.55, 0.3, d) * 0.55)
  c.lerp(EDGE, smooth(0.27, 0.16, d))
  const i = Math.round(x), j = Math.round(z), wet = layout.wet.has(`${i},${j}`)
  other.copy(SAND[0]).lerp(SAND[1], smooth(0.02, -0.16, d) * 0.7 + noise(x * 2.2, z * 2.2, 112) * 0.3)
  if (wet) other.lerp(WETSAND, 0.6)
  return c.lerp(other, smooth(0.1, 0.05, d))
}

/** 길이 파인 마을 바닥. 바깥 땅보다 촘촘한 그물입니다. */
export function buildFloor(s: Size, layout: Layout): THREE.BufferGeometry {
  const k = 6, x0 = -1.5, z0 = -1.5, nx = Math.round((s.w + 2) * k), nz = Math.round((s.h + 2) * k)
  const P = new Float32Array((nx + 1) * (nz + 1) * 3), C = new Float32Array(P.length), N = new Float32Array(P.length), index: number[] = [], c = new THREE.Color()
  const Y = (i: number, j: number) => P[(j * (nx + 1) + i) * 3 + 1]
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const n = (j * (nx + 1) + i) * 3, x = x0 + i / k, z = z0 + j / k
    P.set([x, townHeight(x, z, s, layout) + 0.012, z], n)
    if (i < nx && j < nz) { const a = n / 3, b = a + nx + 1; index.push(a, b, a + 1, a + 1, b, b + 1) }
  }
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const n = (j * (nx + 1) + i) * 3, l = Math.max(i - 1, 0), r = Math.min(i + 1, nx), u = Math.max(j - 1, 0), d = Math.min(j + 1, nz)
    const gx = ((Y(l, j) - Y(r, j)) * k) / (r - l), gz = ((Y(i, u) - Y(i, d)) * k) / (d - u), len = Math.hypot(gx, 1, gz)
    N.set([gx / len, 1 / len, gz / len], n)
    townColor(c, P[n], P[n + 1], P[n + 2], 1 / len, layout).toArray(C, n)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(P, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3))
  g.setAttribute('color', new THREE.BufferAttribute(C, 3))
  g.setIndex(index)
  return g
}

/** 바닥 그물이 덮는 곳인가. 바깥 땅은 이 밑에서 낮춰 겹치지 않게 합니다. */
export const underFloor = (x: number, z: number, s: Size) => x > -1.05 && z > -1.05 && x < s.w + 0.05 && z < s.h + 0.05
