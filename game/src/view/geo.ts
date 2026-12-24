// 모양을 코드로 만드는 도구. 색은 텍스처 대신 꼭짓점에 넣습니다.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type Vec = [number, number, number]

export function hash(x: number, y: number, seed = 0): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 2147483647 ^ 0x5bd1e995)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export function noise(x: number, y: number, seed = 0): number {
  const ix = Math.floor(x), iy = Math.floor(y)
  const fx = x - ix, fy = y - iy
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed)
  const c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
/** 살짝 넘쳤다 돌아오는 움직임 */
export const pop = (t: number) => {
  const p = clamp(t) - 1
  return 1 + 2.4 * p * p * p + 1.4 * p * p
}

type Opt = { at?: Vec; turn?: Vec | [number, number, number, THREE.EulerOrder]; size?: Vec | number; top?: string; soft?: boolean }

export class Kit {
  private list: THREE.BufferGeometry[] = []

  add(source: THREE.BufferGeometry, color: string, o: Opt = {}): this {
    this.push(source.index ? source.toNonIndexed() : source.clone(), color, o)
    return this
  }

  /** 색이 이미 들어 있는 모양을 그대로 더합니다. */
  raw(g: THREE.BufferGeometry): this {
    this.list.push(g)
    return this
  }

  private push(g: THREE.BufferGeometry, color: string, o: Opt) {
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
    g.computeBoundingBox()
    const box = g.boundingBox!
    const low = new THREE.Color(color), high = new THREE.Color(o.top ?? color), c = new THREE.Color()
    const p = g.getAttribute('position')
    const colors = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) {
      c.copy(low).lerp(high, (p.getY(i) - box.min.y) / Math.max(1e-5, box.max.y - box.min.y))
      c.toArray(colors, i * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    const s = o.size ?? 1
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...(o.at ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...((o.turn ?? [0, 0, 0]) as [number, number, number, THREE.EulerOrder?]))),
      typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)
    )
    g.applyMatrix4(m)
    if (!o.soft) g.computeVertexNormals()
    this.list.push(g)
  }

  done(): THREE.BufferGeometry {
    const g = mergeGeometries(this.list)
    this.list.forEach((x) => x.dispose())
    return g
  }
}

export const tube = (top: number, bottom: number, h: number, n = 6) => new THREE.CylinderGeometry(top, bottom, h, n)
export const cone = (r: number, h: number, n = 6) => new THREE.ConeGeometry(r, h, n)
export const ball = (r: number, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h)

/** 끝이 뾰족한 잎 한 장. 아래가 (0,0,0) */
export function blade(w: number, h: number, bend = 0.3): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry()
  const a = [-w / 2, 0, 0], b = [w / 2, 0, 0], c = [-w * 0.42, h * 0.55, bend * h * 0.35], d = [w * 0.42, h * 0.55, bend * h * 0.35], e = [0, h, bend * h]
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...d, ...a, ...d, ...c, ...c, ...d, ...e], 3))
  g.computeVertexNormals()
  // 잎은 위쪽 빛을 받는 것처럼 보이게 합니다.
  const n = g.getAttribute('normal')
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.9, 0.43)
  return g
}
