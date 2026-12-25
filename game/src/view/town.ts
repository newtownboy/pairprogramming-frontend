// 갈림길 섬의 그림: 바닥, 집과 문패, 바위, 울타리, 부두 다리. 규칙은 모르고 IslandState만 봅니다.
import * as THREE from 'three'
import type { Building, IslandState } from '../shared/island.ts'
import { clamp, hash, mix, noise, pop, smooth } from './geo.ts'
import { SEA, bounds, heightAt, inland, type Span } from './land.ts'
import { model, readModels } from './models.ts'
import { buildFloor, LANE, TOP, type Layout } from './town-land.ts'
import { TownShow } from './town-show.ts'
import url from './town.glb?url'

/** 문패 테두리와 집 앞 깔개의 색. 지붕 색(art/world/town.py)과 같습니다. */
const ROOFS = ['#2C8C8A', '#8E5A9C', '#3F6EA8', '#5F9B52', '#CC5F7B']
/** 카메라가 보는 방향. 문패가 이쪽을 봅니다. */
const YAW = 0.61, TILT = 0.65

let loading: Promise<void> | null = null, loaded = false
/** 모델은 처음 화면이 뜬 뒤에 읽습니다. 못 읽으면 다음에 다시 읽습니다. */
export function loadTown() {
  return (loading ??= readModels(url).then(() => { loaded = true }).catch(() => { loading = null }))
}

/** 길 위에 부두가 있으면 갈림길 섬입니다. */
export function layoutOf(state: IslandState): Layout | undefined {
  if (!state.buildings.some((b) => b.kind === 'dock' && b.x >= 0 && b.y >= 0 && b.x < state.width && b.y < state.height)) return
  const spots = (...grounds: string[]) => new Set(state.tiles.filter((t) => grounds.includes(t.ground)).map((t) => `${t.x},${t.y}`))
  return { open: spots('path', 'water'), wet: spots('water') }
}

type Item = { x: number; y: number; z: number; turn: number; size: number; tall?: number; shade?: number; born?: number }
type Home = Item & { building: Building; roof: number; cell: { x: number; y: number } }
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), TINT = new THREE.Color()

export class TownArt {
  readonly group = new THREE.Group()
  /** 밤에 번지는 빛의 자리 */
  lights: [number, number, number][] = []
  /** 문패 꼭대기. 화면에 모두 담을 때 씁니다. */
  tops: [number, number, number][] = []
  /** 문패마다 자리와 지금 올라간 만큼 */
  private plates: { mesh: THREE.Mesh; list: { x: number; z: number; low: number; up: number }[] } | null = null
  private readonly solid: THREE.Material
  private readonly leafy: THREE.Material
  private readonly glow: THREE.Material
  private readonly water = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false })
  private readonly sign = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false })
  private parts: THREE.Object3D[] = []
  private floor: THREE.Mesh | null = null
  private pools: THREE.Mesh | null = null
  private wet = new Set<string>()
  private risen = 0
  private ebbing: { mesh: THREE.Mesh; since: number }[] = []
  readonly show: TownShow
  private growing: { mesh: THREE.InstancedMesh; items: Item[] }[] = []
  private known = new Set<string>()
  private built = ''

  constructor(solid: THREE.Material, leafy: THREE.Material, glow: THREE.Material) {
    this.solid = solid; this.leafy = leafy; this.glow = glow
    this.group.visible = false
    this.show = new TownShow(solid, glow)
    this.group.add(this.show.group)
  }

  clear() {
    if (!this.built && !this.floor) return
    this.show.clear()
    for (const e of this.ebbing.splice(0)) this.drop(e.mesh)
    for (const p of this.parts.splice(0)) this.drop(p)
    for (const p of [this.floor, this.pools]) if (p) this.drop(p)
    this.floor = this.pools = null
    this.growing = []
    this.lights = []
    this.tops = []
    this.plates = null
    this.known.clear()
    this.built = ''
    this.group.visible = false
  }

  private drop(o: THREE.Object3D) {
    o.removeFromParent()
    if (o instanceof THREE.Mesh) o.geometry.dispose()
    if (o instanceof THREE.InstancedMesh) o.dispose()
  }

  private put(name: string, items: Item[], material = this.solid, shadow = true) {
    if (!items.length) return
    const mesh = new THREE.InstancedMesh(model(name), material, items.length)
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    items.forEach((it, i) => { this.pose(mesh, i, it, 1); if (it.shade) mesh.setColorAt(i, TINT.setScalar(it.shade)) })
    if (items.some((it) => it.born)) this.growing.push({ mesh, items })
    this.parts.push(mesh)
    this.group.add(mesh)
  }

  private pose(mesh: THREE.InstancedMesh, i: number, it: Item, k: number) {
    mesh.setMatrixAt(i, M.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.turn), S.set(it.size * k, it.size * k * (it.tall ?? 1), it.size * k)))
  }

  /** 땅, 물때, 집이 바뀌었을 때만 다시 만듭니다. 바뀐 것이 있으면 true */
  sync(state: IslandState, s: Span, layout: Layout, now: number, calm: boolean) {
    this.group.visible = true
    const ground = `${s.w}x${s.h}:${[...layout.wet]}`
    if (this.floor?.userData.key !== ground) {
      if (this.floor) this.drop(this.floor)
      this.floor = new THREE.Mesh(buildFloor(s, layout), this.solid)
      this.floor.userData.key = ground
      this.floor.receiveShadow = true
      this.group.add(this.floor)
      // 물때가 바뀔 때만 물이 서서히 차오르고 빠집니다.
      this.flood(layout, now, calm || !this.built)
      this.wet = layout.wet
    }
    if (!loaded) { void loadTown(); return false }
    const names = `${ground}:${state.buildings.map((b) => `${b.name}${b.x},${b.y}`)}${state.decor}`
    if (names === this.built) return false
    this.built = names
    for (const p of this.parts.splice(0)) this.drop(p)
    this.growing = []
    this.build(state, s, layout, now, calm)
    return true
  }

  /** 물에 잠긴 길. 물가는 거품이 지고, 마른 길 쪽은 옅어집니다. */
  private flood(layout: Layout, now: number, still: boolean) {
    if (this.pools) this.ebbing.push({ mesh: this.pools, since: still ? -1e9 : now })
    this.pools = null
    if (!layout.wet.size) return
    const k = 5, half = 0.68, P: number[] = [], C: number[] = [], at = new Map<string, number>(), index: number[] = []
    const wet = [...layout.wet].map((spot) => spot.split(',').map(Number))
    const far = (x: number, z: number) => Math.min(...wet.filter(([i, j]) => Math.abs(i - x) < 1.3 && Math.abs(j - z) < 1.3).map(([i, j]) => Math.hypot(Math.max(Math.abs(x - i) - 0.42, 0), Math.max(Math.abs(z - j) - 0.42, 0))))
    const point = (i: number, j: number) => {
      const id = `${i},${j}`, old = at.get(id)
      if (old !== undefined) return old
      const x = i / k, z = j / k, d = far(x, z), foam = smooth(0.06, 0.14, d) * (1 - smooth(0.2, 0.28, d)), n = P.length / 3
      P.push(x, 0, z)
      C.push(mix(0.13, 0.86, foam), mix(0.62, 0.97, foam), mix(0.66, 0.94, foam), mix(0.8, 0, smooth(0.16, 0.3, d)))
      at.set(id, n)
      return n
    }
    const done = new Set<string>()
    for (const [x, z] of wet) for (let j = Math.floor((z - half) * k); j < (z + half) * k; j++) for (let i = Math.floor((x - half) * k); i < (x + half) * k; i++) {
      if (done.has(`${i},${j}`)) continue
      done.add(`${i},${j}`)
      const a = point(i, j), b = point(i + 1, j), c = point(i, j + 1), d = point(i + 1, j + 1)
      index.push(a, c, b, b, c, d)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4))
    g.setIndex(index)
    this.pools = new THREE.Mesh(g, this.water)
    this.pools.frustumCulled = false
    this.risen = still ? -1e9 : now
    this.group.add(this.pools)
  }

  /** 이 자리에서 몸이 물에 잠기는 깊이 */
  depth(x: number, z: number) {
    if (!this.pools || !this.wet.size) return 0
    let d = 9
    for (let j = Math.round(z) - 1; j <= Math.round(z) + 1; j++) for (let i = Math.round(x) - 1; i <= Math.round(x) + 1; i++) if (this.wet.has(`${i},${j}`)) d = Math.min(d, Math.hypot(Math.max(Math.abs(x - i) - 0.3, 0), Math.max(Math.abs(z - j) - 0.3, 0)))
    return 0.42 * (1 - smooth(0.05, 0.45, d))
  }

  private build(state: IslandState, s: Span, layout: Layout, now: number, calm: boolean) {
    const open = (x: number, y: number) => layout.open.has(`${x},${y}`)
    const first = !this.known.size, taken = new Set<string>()
    // 집은 길을 막지 않게 옆의 막힌 칸(북, 서, 동)에 걸쳐 짓습니다. 화면에서 서로 가리는 집이 가장 적은 쪽을 고릅니다.
    const cos = Math.cos(YAW), sin = Math.sin(YAW), named = state.buildings.filter((b) => b.name || b.kind === 'dock')
    const free = named.map((b) => ([[0, -1, 0], [-1, 0, Math.PI / 2], [1, 0, 0]] as [number, number, number][]).filter(([dx, dy]) => !open(b.x + dx, b.y + dy) && !(b.x + dx < 0 && b.y === 0)))
    const picked = free.map((sides) => sides[0] as [number, number, number] | undefined)
    const clash = (i: number, side: [number, number, number]) => named.reduce((sum, b, j) => {
      const other = picked[j] ?? [0, 0, 0]
      if (i === j) return sum
      if (named[i].x + side[0] === b.x + other[0] && named[i].y + side[1] === b.y + other[1]) return sum + 9
      const x = named[i].x - b.x + (side[0] - other[0]) * 0.8, z = named[i].y - b.y + (side[1] - other[1]) * 0.8
      return sum + (Math.abs(x * cos - z * sin) < 1 && Math.abs(x * sin + z * cos) < 1.9 ? 1 : 0)
    }, 0)
    for (let round = 0; round < 3; round++) free.forEach((sides, i) => { for (const side of sides) if (clash(i, side) < clash(i, picked[i]!)) picked[i] = side })
    // 그래도 겹치면 조금 작게 짓고 화면에서 옆으로 떼어 놓습니다.
    const crowd = named.map((b, i) => {
      const at = (j: number) => { const x = named[j].x + (picked[j]?.[0] ?? 0) * 0.8, z = named[j].y + (picked[j]?.[1] ?? 0) * 0.8; return [x * cos - z * sin, x * sin + z * cos] }
      const [x, z] = at(i), j = named.findIndex((_, k) => k !== i && Math.abs(at(k)[0] - x) < 1 && Math.abs(at(k)[1] - z) < 1.9)
      return b.name && j >= 0 ? Math.sign(x - at(j)[0]) : 0
    })
    const homes: Home[] = named.map((b, i) => {
      const side = picked[i], apart = crowd[i] * 0.24
      const [dx, dy, turn] = side ?? [-0.35, -0.45, 0], id = `${b.name ?? 'dock'}${b.x},${b.y}`
      if (side) taken.add(`${b.x + dx},${b.y + dy}`)
      const roof = b.name ? (b.name.charCodeAt(0) - 65) % ROOFS.length : -1
      const born = first || calm || this.known.has(id) ? 0 : now + 900 + hash(b.x, b.y, 120) * 700
      this.known.add(id)
      return { building: b, roof, cell: b, x: b.x + dx * (side ? 0.8 : 1) + apart * cos, y: side ? TOP : LANE, z: b.y + dy * (side ? 0.8 : 1) - apart * sin, turn: turn + (hash(b.x, b.y, 121) - 0.5) * 0.16, size: side ? (apart ? 0.52 : 0.6) : 0.4, born }
    })
    for (let i = 0; i < ROOFS.length; i++) {
      const same = homes.filter((h) => h.roof === i)
      this.put(`home${i + 1}`, same)
      this.put(`home${i + 1}_glow`, same, this.glow, false)
    }
    this.put('depot', homes.filter((h) => h.roof < 0))
    this.lights = homes.filter((h) => h.roof >= 0).map((h) => [h.x + 0.1, h.y + 0.4, h.z + 0.4])
    this.stones(layout, homes)
    this.signs(homes)

    // 막힌 칸마다 바위. 뒤의 길이 보이게 낮게 둡니다.
    const rocks: Item[][] = [[], [], []], heather: Item[] = []
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      if (open(x, y) || taken.has(`${x},${y}`)) continue
      const r = hash(x, y, 122), jog = (k: number) => (hash(x, y, k) - 0.5) * 0.14
      rocks[Math.floor(r * 3)].push({ x: x + jog(123), y: TOP - 0.02, z: y + jog(124), turn: hash(x, y, 125) * 6.3, size: 0.86 + hash(x, y, 126) * 0.2, tall: 0.85 + hash(x, y, 127) * 0.35, shade: 0.9 + hash(x, y, 128) * 0.2 })
      if (hash(x, y, 129) > 0.6) heather.push({ x: x + 0.27, y: TOP - 0.02, z: y + 0.24, turn: r * 9, size: 0.6 + r * 0.3 })
    }

    // 마을 둘레의 밧줄 울타리. 집과 부두 다리 앞은 비웁니다.
    const spots = this.show.place(s, (id) => state.decor.includes(id))
    const ropes: Item[] = [], near = (x: number, z: number) => homes.some((h) => Math.hypot(h.x - x, h.z - z) < 0.95) || spots.some((h) => Math.hypot(h.x - x, h.z - z) < h.r)
    const rope = (x: number, z: number, turn: number) => { if (!near(x, z)) ropes.push({ x, y: heightAt(x, z, s) - 0.02, z, turn, size: 1 }) }
    for (let x = 0; x < s.w; x++) for (const z of [-0.85, s.h - 0.15]) rope(x, z, 0)
    for (let z = 0; z < s.h; z++) for (const x of [-0.85, s.w - 0.15]) if (z || x > 0) rope(x, z, Math.PI / 2)
    this.put('rope', ropes)

    // 둘레의 풀과 나무. 키 큰 나무는 길을 가리지 않는 뒤쪽에만 섭니다.
    const b = bounds(s), trees: Item[] = [], reeds: Item[] = [], stacks: Item[] = [], step = 0.62
    for (let z = b.z - b.hz - 1.6; z < b.z + b.hz + 1.6; z += step) for (let x = b.x - b.hx - 1.6; x < b.x + b.hx + 1.6; x += step) {
      const i = Math.round(x * 9), j = Math.round(z * 9), r = hash(i, j, 131), px = x + (hash(i, j, 132) - 0.5) * 0.5, pz = z + (hash(i, j, 133) - 0.5) * 0.5
      const d = inland(px, pz, s), out = Math.max(-px, px - s.w + 1, -pz, pz - s.h + 1), turn = r * 60
      if (d < -0.5 && d > -1.7 && r > 0.955 && Math.abs(pz) > 1.6) stacks.push({ x: px, y: SEA - 0.1, z: pz, turn, size: 0.5 + hash(i, j, 134) * 0.6 })
      if (out < 1.05 || d < 0.35 || (px < 0 && Math.abs(pz) < 1.1) || near(px, pz)) continue
      const y = heightAt(px, pz, s) - 0.02, back = pz < -0.9 || px < -0.9, wood = noise(px * 0.5, pz * 0.5, 135)
      if (y < TOP - 0.15 ? r > 0.5 : r > 0.86) reeds.push({ x: px, y, z: pz, turn, size: 0.9 + r * 0.3 })
      else if (d > 0.9 && back && r < wood * 0.42) trees.push({ x: px, y, z: pz, turn, size: 0.8 + hash(i, j, 136) * 0.4 })
      else if (d > 0.6 && r < 0.2 + wood * 0.55) heather.push({ x: px, y, z: pz, turn, size: 0.8 + hash(i, j, 137) * 0.5 })
      else if (d > 0.8 && r > 0.78) rocks[i & 1].push({ x: px, y, z: pz, turn, size: 0.4 + hash(i, j, 138) * 0.3 })
    }
    rocks.forEach((items, i) => this.put(`rock${i + 1}`, items))
    this.put('heather', heather, this.leafy, false)
    this.put('reed', reeds, this.leafy, false)
    this.put('cypress', trees, this.leafy)
    this.put('stack', stacks)
    this.put('pier', [{ x: -0.62, y: LANE + 0.05, z: 0, turn: -Math.PI / 2, size: 1 }])
  }

  /** 칸마다 디딤돌 하나. 칸을 눈으로 셀 수 있습니다. 집 앞은 지붕과 같은 색의 고리입니다. */
  private stones(layout: Layout, homes: Home[]) {
    const flat = (g: THREE.BufferGeometry, items: { x: number; y: number; color: string; turn: number }[]) => {
      g.rotateX(-Math.PI / 2)
      const mesh = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial(), items.length)
      items.forEach((it, i) => { mesh.setMatrixAt(i, M.makeRotationY(it.turn).setPosition(it.x, LANE + 0.026, it.y)); mesh.setColorAt(i, TINT.set(it.color)) })
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      this.parts.push(mesh)
      this.group.add(mesh)
    }
    const spots = [...layout.open].filter((each) => !layout.wet.has(each)).map((each) => each.split(',').map(Number))
    flat(new THREE.CircleGeometry(0.27, 9), spots.map(([x, y]) => ({ x, y, color: '#FFFAEA', turn: hash(x, y, 113) * 6 })))
    flat(new THREE.RingGeometry(0.3, 0.45, 28), homes.map((h) => ({ ...h.cell, turn: 0, color: ROOFS[h.roof] ?? '#D8513B' })))
  }

  /** 문패를 그림 한 장에 모아 한 번에 그립니다. */
  private signs(homes: Home[]) {
    const n = 4, size = 128, c = document.createElement('canvas')
    c.width = c.height = n * size
    const g = c.getContext('2d')!, P: number[] = [], U: number[] = [], index: number[] = []
    const right = new THREE.Vector3(Math.cos(YAW), 0, -Math.sin(YAW)), up = new THREE.Vector3(-Math.sin(YAW) * Math.sin(TILT), Math.cos(TILT), -Math.cos(YAW) * Math.sin(TILT))
    const lows = spread(homes.slice(0, n * n))
    homes.slice(0, n * n).forEach((h, i) => {
      const x = (i % n) * size, y = Math.floor(i / n) * size, text = h.building.name ?? '부두'
      g.fillStyle = ROOFS[h.roof] ?? '#D8513B'
      g.beginPath(); g.moveTo(x + 48, y + 98); g.lineTo(x + 64, y + 124); g.lineTo(x + 80, y + 98); g.fill()
      g.beginPath(); g.roundRect(x + 10, y + 6, 108, 98, 26); g.fill()
      g.fillStyle = '#FFFDF2'; g.beginPath(); g.roundRect(x + 20, y + 16, 88, 78, 18); g.fill()
      g.fillStyle = '#0E2F38'; g.textAlign = 'center'; g.textBaseline = 'middle'
      g.font = `700 ${text.length > 1 ? 40 : 68}px "IBM Plex Sans KR", sans-serif`; g.fillText(text, x + 64, y + 58)
      const at = V.set(h.x, lows[i], h.z).clone(), k = 0.5
      for (const [a, b] of [[-1, 0], [1, 0], [1, 2], [-1, 2]]) {
        const p = at.clone().addScaledVector(right, a * k).addScaledVector(up, b * k)
        P.push(p.x, p.y, p.z); U.push((x + (a > 0 ? size : 0)) / c.width, 1 - (y + (b ? 0 : size)) / c.height)
      }
      index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3)
    })
    const plane = new THREE.BufferGeometry()
    plane.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
    plane.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2))
    plane.setIndex(index)
    this.sign.map?.dispose()
    this.sign.map = new THREE.CanvasTexture(c)
    this.sign.map.colorSpace = THREE.SRGBColorSpace
    this.sign.map.anisotropy = 4
    this.sign.needsUpdate = true
    const mesh = new THREE.Mesh(plane, this.sign)
    mesh.renderOrder = 5
    mesh.frustumCulled = false
    const list = homes.slice(0, n * n).map((h, i) => ({ x: h.x, z: h.z, low: lows[i], up: 0 }))
    this.plates = { mesh, list }
    this.tops = list.map(({ x, z, low }) => [x, low + 0.8, z])
    this.parts.push(mesh)
    this.group.add(mesh)
  }

  /** 물이 차오르고 빠지는 움직임 */
  private tide(now: number, calm: boolean) {
    const level = (k: number, i: number) => LANE - 0.06 + 0.2 * k + (calm ? 0 : Math.sin(now / 900 + i) * 0.012)
    if (this.pools) this.pools.position.y = level(smooth(0, 1, clamp((now - this.risen) / 2600)), 0)
    for (let i = this.ebbing.length - 1; i >= 0; i--) {
      const { mesh, since } = this.ebbing[i], t = clamp((now - since) / 2200)
      mesh.position.y = level(1 - smooth(0, 1, t), 1)
      if (t >= 1) { this.drop(mesh); this.ebbing.splice(i, 1) }
    }
  }

  /** ease는 문패가 따라가는 빠르기(0~1) */
  update(now: number, calm: boolean, ease: number, friends: Iterable<{ root: THREE.Object3D; load: number }>) {
    this.tide(now, calm)
    if (this.plates) {
      // 친구가 와 있으면 얼굴을 가리지 않게 문패를 머리 위로 올립니다.
      const { mesh, list } = this.plates, p = mesh.geometry.getAttribute('position'), near = [...friends]
      list.forEach((it, i) => {
        let top = it.low
        for (const f of near) if (Math.hypot(f.root.position.x - it.x, f.root.position.z - it.z) < 1.1) top = Math.max(top, f.load ? 2.75 : 1.95)
        const move = (top - it.low - it.up) * ease
        if (Math.abs(move) < 0.0005) return
        it.up += move
        for (let n = i * 4; n < i * 4 + 4; n++) p.setY(n, p.getY(n) + move)
        p.needsUpdate = true
      })
    }
    // 새로 지은 집이 솟아오릅니다.
    for (let n = this.growing.length - 1; n >= 0; n--) {
      const { mesh, items } = this.growing[n]
      let busy = false
      items.forEach((it, i) => {
        const t = it.born ? (now - it.born) / 520 : 1
        if (t < 1) busy = true
        this.pose(mesh, i, it, t >= 1 ? 1 : t <= 0 ? 0.0001 : pop(t))
      })
      mesh.instanceMatrix.needsUpdate = true
      if (!busy) this.growing.splice(n, 1)
    }
  }
}

const side = (h: Home) => h.size > 0.5

/** 문패의 높이. 화면에서 겹치는 문패는 뒤에 있는 것을 위로 올립니다. */
function spread(homes: Home[]) {
  const lows = homes.map((h) => h.y + (side(h) ? 1.12 : 0.8))
  const across = (h: Home) => h.x * Math.cos(YAW) - h.z * Math.sin(YAW), depth = (h: Home) => h.x * Math.sin(YAW) + h.z * Math.cos(YAW)
  const order = homes.map((_, i) => i).sort((a, b) => depth(homes[b]) - depth(homes[a]))
  const tall = (i: number) => lows[i] * Math.cos(TILT) - depth(homes[i]) * Math.sin(TILT)
  order.forEach((i, k) => {
    for (const j of order.slice(0, k)) if (Math.abs(across(homes[i]) - across(homes[j])) < 0.86) {
      const gap = tall(i) - tall(j)
      if (gap > -0.4 && gap < 0.84) lows[i] += (0.84 - gap) / Math.cos(TILT)
    }
  })
  return lows
}
