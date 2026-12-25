// 섬 그림. 규칙을 모르고 IslandState와 IslandEvent만 봅니다. 쓰는 법은 README의 "섬 그림" 참고.
import * as THREE from 'three'
import type { IslandEvent, IslandState, IslandView, Tile } from '../shared/island.ts'
import { clamp, hash, mix, noise, pop, smooth } from './geo.ts'
import { createReward, type Point } from './reward.ts'
import { CLOUD, SEA, Sea, shadeLand, bounds, buildLand, heightAt, inland, type Span } from './land.ts'
import * as P from './props.ts'
import { isReady, Tori } from './tori.ts'
import { layoutOf, loadTown, TownArt } from './town.ts'

export type Insets = { top: number; right: number; bottom: number; left: number }
export interface IslandViewPlus extends IslandView {
  /** 패널이 가리는 만큼(px). 섬을 남은 자리 가운데에 둡니다. */
  setInsets(insets: Partial<Insets>): void
  /** 신기록 같은 기쁜 순간. 토리들이 뛰고 조각이 날립니다. */
  celebrate(): void
  /** 코인이 날아갈 화면 좌표(px). 없으면 금액이 떠오르기만 합니다. */
  setPurse(find: () => Point | null): void
  /** 뗏목을 타고 나가 부두에 없는 친구들 */
  setAway(ids: number[]): void
  /** 날아가는 돈의 그림(SVG). null이면 코인 */
  setCoin(drawing: string | null): void
  /** 코인이 닿은 순간의 금액. 수확 amount의 합과 이 합은 언제나 같습니다. */
  onLand(callback: (amount: number) => void): void
  /** 손님 배. 작물 이름을 주면 그 작물을 싣고 부두 끝으로 들어오고, null이면 떠납니다. 급한 주문 배와는 따로입니다. */
  visit(state: IslandState): void
  setGuest(kind: string | null): void
  /** 등대가 켜지는 장면. 등대 level이 0에서 오르면 저절로 나옵니다. */
  lightUp(): void
  /** 토리가 병을 열어 쪽지를 읽습니다. 새 코드를 적용한 순간에 부릅니다. 일하는 중이면 하지 않습니다. */
  read(robot?: number): void
  /** 로봇 머리의 화면 위치(px). 말풍선을 붙일 때 씁니다. */
  anchor(robot: number): { x: number; y: number; gap: number } | null
  /** fps는 45장을 그리기 전에는 null입니다. */
  stats(): { fps: number | null; frameMs: number; calls: number; triangles: number; pixelRatio: number }
}

type Item = { x: number; y: number; z: number; turn: number; size: number; born: number; tall?: number; shade?: number }
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), E = new THREE.Euler(), TINT = new THREE.Color()

/** 같은 모양을 한 번에 그리는 묶음 */
class Batch {
  mesh: THREE.InstancedMesh | null = null
  items: Item[] = []
  busy = true
  readonly scene: THREE.Object3D
  readonly geometry: THREE.BufferGeometry
  readonly material: THREE.Material
  readonly shadow: boolean
  constructor(scene: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, shadow = true) {
    this.scene = scene; this.geometry = geometry; this.material = material; this.shadow = shadow
  }
  set(items: Item[]) { this.items = items; this.busy = true }
  /** drop이면 위에서 떨어지고 아니면 커지면서 나타납니다. */
  update(now: number, drop = false) {
    if (!this.busy) return
    this.busy = false
    const n = this.items.length
    if (!n) { if (this.mesh) this.mesh.visible = false; return }
    if (!this.mesh || this.mesh.instanceMatrix.count < n) {
      this.mesh?.removeFromParent()
      this.mesh?.dispose()
      this.mesh = new THREE.InstancedMesh(this.geometry, this.material, Math.ceil(n * 1.3) + 4)
      this.mesh.castShadow = this.shadow
      this.mesh.receiveShadow = true
      this.mesh.frustumCulled = false
      this.scene.add(this.mesh)
    }
    this.mesh.visible = true
    this.mesh.count = n
    for (let i = 0; i < n; i++) {
      const it = this.items[i], t = (now - it.born) / 380
      if (t < 1) this.busy = true
      const k = t >= 1 ? 1 : t <= 0 ? 0.0001 : pop(t)
      Q.setFromAxisAngle(UP, it.turn)
      const s = it.size * (drop ? Math.min(1, k) : k)
      M.compose(V.set(it.x, it.y + (drop && t < 1 ? (1 - Math.min(1, k)) * 1.6 : 0), it.z), Q, S.set(s, s * (it.tall ?? 1), s))
      this.mesh.setMatrixAt(i, M)
      if (it.shade) this.mesh.setColorAt(i, TINT.setScalar(it.shade))
    }
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }
  dispose() { this.mesh?.removeFromParent(); this.mesh?.dispose(); this.geometry.dispose() }
}

/** 흙먼지, 잎, 색종이 */
class Bits {
  private readonly max = 260
  private readonly mesh: THREE.InstancedMesh
  private readonly list: { p: THREE.Vector3; v: THREE.Vector3; r: number; w: number; s: number; t: number; life: number; g: number; flat: boolean }[] = []
  private next = 0
  constructor(scene: THREE.Object3D) {
    this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial(), this.max)
    this.mesh.frustumCulled = false
    for (let i = 0; i < this.max; i++) {
      this.list.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0, w: 0, s: 0, t: 1, life: 1, g: 0, flat: false })
      this.mesh.setColorAt(i, new THREE.Color('#fff'))
      this.mesh.setMatrixAt(i, M.makeScale(0, 0, 0))
    }
    this.mesh.visible = false
    scene.add(this.mesh)
  }
  burst(n: number, at: THREE.Vector3, o: { colors: string[]; speed: number; up: number; size: number; life: number; g?: number; flat?: boolean; spread?: number }) {
    for (let i = 0; i < n; i++) {
      const b = this.list[this.next], a = Math.random() * Math.PI * 2, r = o.speed * (0.4 + Math.random() * 0.6)
      b.p.copy(at).add(V.set(Math.sin(a), 0, Math.cos(a)).multiplyScalar((o.spread ?? 0.15) * Math.random()))
      b.v.set(Math.sin(a) * r, o.up * (0.6 + Math.random() * 0.6), Math.cos(a) * r)
      b.r = a; b.w = (Math.random() - 0.5) * 14; b.s = o.size * (0.6 + Math.random() * 0.7); b.t = 0; b.life = o.life * (0.7 + Math.random() * 0.5); b.g = o.g ?? 5; b.flat = !!o.flat
      this.mesh.setColorAt(this.next, new THREE.Color(o.colors[i % o.colors.length]))
      this.next = (this.next + 1) % this.max
    }
    this.mesh.instanceColor!.needsUpdate = true
  }
  update(dt: number) {
    let any = false
    this.list.forEach((b, i) => {
      if (b.t >= b.life) { if (b.s) { b.s = 0; this.mesh.setMatrixAt(i, M.makeScale(0, 0, 0)) } return }
      any = true
      b.t += dt
      b.v.y -= b.g * dt
      if (b.flat) { b.v.multiplyScalar(1 - dt * 1.6) }
      b.p.addScaledVector(b.v, dt)
      b.r += b.w * dt
      const s = b.s * (1 - smooth(0.55, 1, b.t / b.life))
      Q.setFromEuler(E.set(b.r, b.r * 0.7, 0))
      this.mesh.setMatrixAt(i, M.compose(b.p, Q, b.flat ? S.set(s, s * 0.18, s * 0.6) : S.set(s, s, s)))
    })
    if (any || this.mesh.visible) this.mesh.instanceMatrix.needsUpdate = true
    this.mesh.visible = any
  }
}

type Sky = { p: number; sun: string; power: number; sky: string; ground: string; fill: number; sea: string }
const DAY: Sky[] = [
  { p: 0, sun: '#A9C4FF', power: 1.9, sky: '#6A90D0', ground: '#34557A', fill: 1.9, sea: '#5A7FBE' },
  { p: 0.2, sun: '#A9C4FF', power: 1.0, sky: '#6A86C0', ground: '#3A4A6A', fill: 1.6, sea: '#6C88BE' },
  { p: 0.235, sun: '#FFB38A', power: 0.15, sky: '#9FA8D0', ground: '#6A5A70', fill: 2.0, sea: '#A9A6C8' },
  { p: 0.29, sun: '#FFBE8C', power: 3.4, sky: '#B8C8EA', ground: '#8A7078', fill: 1.7, sea: '#F0D6CC' },
  { p: 0.4, sun: '#FFF0D2', power: 4.0, sky: '#BFE0F2', ground: '#7A8468', fill: 1.4, sea: '#FFFFFF' },
  { p: 0.55, sun: '#FFF0CE', power: 4.1, sky: '#BFE2F2', ground: '#7C8462', fill: 1.4, sea: '#FFFFFF' },
  { p: 0.66, sun: '#FFDA9A', power: 4.7, sky: '#B4CCF0', ground: '#9A8668', fill: 1.9, sea: '#FFF6E6' },
  { p: 0.735, sun: '#FFA860', power: 4.6, sky: '#AAB0E4', ground: '#946E66', fill: 1.8, sea: '#FFCFA6' },
  { p: 0.775, sun: '#FF8658', power: 0.15, sky: '#8C90CE', ground: '#6A5468', fill: 1.8, sea: '#B49CC0' },
  { p: 0.82, sun: '#A9C4FF', power: 1.0, sky: '#6A86C8', ground: '#30486A', fill: 1.6, sea: '#6684C0' },
  { p: 1, sun: '#A9C4FF', power: 1.9, sky: '#6A90D0', ground: '#34557A', fill: 1.9, sea: '#5A7FBE' }
]
const NATURE_SOLID = ['stone', 'crag']

export function createIslandView(host: HTMLElement): IslandViewPlus {
  const calmQuery = matchMedia('(prefers-reduced-motion: reduce)')
  // 게임 설정(<html data-motion>)이 먼저이고, 정하지 않았으면 컴퓨터 설정을 따릅니다.
  const isCalm = () => { const m = document.documentElement.dataset.motion; return m === 'reduced' || (m !== 'full' && calmQuery.matches) }
  let calm = isCalm()
  const onCalm = () => { calm = isCalm() }
  calmQuery.addEventListener('change', onCalm)
  const motionWatch = new MutationObserver(onCalm)
  motionWatch.observe(document.documentElement, { attributeFilter: ['data-motion'] })

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' })
  // 셰이더가 맞는지 묻는 일은 다 만들 때까지 화면을 붙잡으므로 만드는 동안에만 합니다.
  renderer.debug.checkShaderErrors = import.meta.env?.DEV ?? true
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none'
  renderer.domElement.setAttribute('role', 'img')
  renderer.domElement.setAttribute('aria-label', '토리가 일하는 섬')
  host.append(renderer.domElement)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#0B6A7D')
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 400)
  const sun = new THREE.DirectionalLight('#fff', 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.03
  const hemi = new THREE.HemisphereLight('#fff', '#777', 1.5)
  scene.add(sun, sun.target, hemi)

  const time = { value: 0 }
  const solid = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  const leafy = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  const sunny = { value: 1 }
  /** 구름 그늘을 땅과 나무에도 지나가게 합니다. */
  const clouds = (s: { uniforms: Record<string, unknown>; vertexShader: string; fragmentShader: string }) => {
    s.uniforms.uTime = time
    s.uniforms.uSunny = sunny
    // 그늘이 넓고 흐려서 꼭짓점마다 재도 충분합니다.
    s.vertexShader = 'uniform float uTime, uSunny; varying float vShade;' + CLOUD + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 gp = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        gp = instanceMatrix * gp;
      #endif
      vShade = 1. - .2 * uSunny * cloudShade((modelMatrix * gp).xz, uTime);`)
    s.fragmentShader = 'varying float vShade;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= vShade;\n#include <opaque_fragment>')
  }
  solid.onBeforeCompile = clouds
  leafy.onBeforeCompile = (s) => {
    clouds(s)
    // 얇은 잎은 뒷면도 앞면처럼 햇빛을 받습니다.
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float ph = instanceMatrix[3].x * .7 + instanceMatrix[3].z * .5;
        float push = (sin(uTime * 1.5 - ph) + .5 * sin(uTime * 3.7 - ph * 2.3)) * .055 * position.y;
        transformed.x += push; transformed.z -= push * .5;
      #endif`)
  }
  const glowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true })
  const markMaterial = new THREE.MeshBasicMaterial({ vertexColors: true })

  // 모서리 그늘. 섬으로 눈이 모입니다.
  const corner = document.createElement('div')
  corner.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 78% 78% at 50% 48%, #04222c00 52%, #04222c66 100%)'
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative'
  host.append(corner)
  const reward = createReward(() => calm)

  const sea = new Sea()
  const world = new THREE.Group()
  const land = new THREE.Mesh(new THREE.BufferGeometry(), solid)
  land.receiveShadow = land.castShadow = true
  land.frustumCulled = false
  world.add(land)
  scene.add(sea.mesh, world)
  const bits = new Bits(world)

  const tiles = Object.fromEntries(Object.entries(P.TILE).map(([k, make]) => [k, new Batch(world, make(), solid, k === 'rock')]))
  const nature = Object.fromEntries(Object.entries(P.NATURE).map(([k, make]) => [k, new Batch(world, make(), NATURE_SOLID.includes(k) ? solid : leafy, k !== 'tuft' && k !== 'flower')]))
  const crops = new Map<string, Batch>()
  const decorSet = {
    fence: new Batch(world, P.fence(), solid), lamp: new Batch(world, P.lamp(), solid), lampGlow: new Batch(world, P.lampGlow(), glowMaterial, false),
    flag: new Batch(world, P.flag(), leafy), bench: new Batch(world, P.bench(), solid), bed: new Batch(world, P.NATURE.flower(), leafy, false), sheep: new Batch(world, P.sheep(), solid)
  }

  // 빛 번짐과 반딧불. 점 하나로 그려서 값이 쌉니다.
  const haloGeometry = new THREE.BufferGeometry()
  const haloMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: { value: 0 }, uTime: time, uScale: { value: 1 } },
    vertexShader: `attribute float size; uniform float uTime, uScale; varying float vF; void main(){ vec3 p=position; float fly = step(size,.5); float k=position.x*3.+position.z;
      p += fly*vec3(sin(uTime*.6+k)*.7, sin(uTime*.9+k*2.)*.3, cos(uTime*.5+k)*.7); vF = mix(1., .5+.5*sin(uTime*2.+k*5.), fly);
      vec4 v = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*v; gl_PointSize = size*uScale/-v.z; }`,
    fragmentShader: `uniform float uNight; varying float vF; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-r),2.2); gl_FragColor=vec4(vec3(1.,.72,.30)*a*uNight*vF*.75,1.); }`
  })
  const halos = new THREE.Points(haloGeometry, haloMaterial)
  halos.frustumCulled = false
  world.add(halos)

  const picker = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.66, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#FFF6D8', transparent: true, opacity: 0.9, depthWrite: false }))
  picker.visible = false
  world.add(picker)

  const dockMesh = new THREE.Mesh(P.dock(), solid)
  dockMesh.castShadow = dockMesh.receiveShadow = true
  const boatMesh = new THREE.Mesh(P.boat(), solid)
  boatMesh.castShadow = boatMesh.receiveShadow = true
  boatMesh.visible = false
  world.add(dockMesh, boatMesh)
  const boat = { start: -1, leave: Infinity }
  const guest = { start: -1, leave: Infinity, kind: '', group: new THREE.Group() }
  guest.group.visible = false
  guest.group.scale.setScalar(1.2)
  world.add(guest.group)
  function setGuest(kind: string | null) {
    const now = performance.now()
    if (!kind) { if (guest.start >= 0) guest.leave = Math.min(guest.leave, now); return }
    if (kind !== guest.kind) {
      guest.kind = kind
      for (const m of [...guest.group.children] as THREE.Mesh[]) { m.removeFromParent(); m.geometry.dispose() }
      const shape = P.cropShape(kind), ship = new THREE.Mesh(P.boat([P.CROP_COLOR[shape], '#FFF6DC']), solid)
      guest.group.add(ship)
      for (const s of [-1, 1]) {
        const load = new THREE.Mesh(P.cropGeometry(shape, 3), solid)
        load.scale.setScalar(0.62); load.position.set(s * 0.17, 0.56, 0.62 + s * 0.08); load.rotation.y = s
        guest.group.add(load)
      }
      for (const m of guest.group.children) m.castShadow = m.receiveShadow = true
    }
    if (guest.start < 0 || guest.leave < Infinity) guest.start = calm ? now - 1e5 : now
    guest.leave = Infinity
  }
  const far = { arch: new THREE.Mesh(P.arch(), solid), islet: new THREE.Mesh(P.islet(), solid), row: new THREE.Mesh(P.rowboat(), solid) }
  for (const m of Object.values(far)) { m.castShadow = m.receiveShadow = true; m.visible = false; world.add(m) }
  // 등대 빛줄기: 멀어질수록 옅어지는 두 갈래
  const beamShape = new THREE.BufferGeometry()
  {
    const p: number[] = [], f: number[] = []
    for (const s of [1, -1]) for (const [w, h] of [[1, 0.25], [0.35, 1]]) {
      p.push(0, 0, 0, s * 17, -h * 1.6 - 1.4, w * 2.6, s * 17, h * 1.6 - 1.4, -w * 2.6)
      f.push(1, 0, 0)
    }
    beamShape.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    beamShape.setAttribute('fade', new THREE.Float32BufferAttribute(f, 1))
  }
  const beamMaterial = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uPower: { value: 0 } },
    vertexShader: 'attribute float fade; varying float vF; void main(){ vF=fade; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float uPower; varying float vF; void main(){ gl_FragColor=vec4(vec3(1.,.8,.42)*pow(vF,1.5)*uPower,1.); }' })
  const beam = new THREE.Mesh(beamShape, beamMaterial)
  beam.frustumCulled = false
  beam.visible = false
  world.add(beam)
  const show = { start: -1, next: 0, forward: false }
  const gulls = Array.from({ length: 3 }, (_, i) => {
    const g = new THREE.Mesh(P.gull(), solid)
    g.castShadow = true
    g.scale.setScalar(1.1)
    g.userData.i = i
    world.add(g)
    return g
  })

  const town = new TownArt(solid, leafy, glowMaterial)
  world.add(town.group)

  type Built = { group: THREE.Group; body: THREE.Mesh; spin?: THREE.Mesh; speed: number; axis: 'x' | 'y' | 'z'; born: number; key: string; at: { x: number; y: number; z: number } }
  const houses = new Map<string, Built>()
  const robots = new Map<number, Tori>()
  const flying: { mesh: THREE.Mesh; from: THREE.Vector3; t: number }[] = []

  let state: IslandState | null = null
  let gone = new Set<number>()
  let span: Span = { w: 3, h: 3 }, goal: Span = { w: 3, h: 3 }, grow = { from: span, start: -1, ms: 1100 }
  let local: { kind: string; growth: number; stage: number; born: number }[] = []
  let cropsDirty = true
  let blobs: { x: number; z: number; r: number; dark: number }[] = []
  /** 토리를 가리는 앞쪽 작물은 잠깐 숙입니다. */
  let dips = new Float32Array(0), spots: { item: Item; batch: Batch }[] = []
  let day = 0.6, dayGoal = 0.6
  /** 섬이 놓인 칸의 크기. 매번 새로 읽으면 화면 배치를 다시 계산하게 되어 바뀔 때만 읽습니다. */
  let wide = 1, high = 1
  /** 셰이더가 준비되어 그려도 되는지 */
  let ready = false
  const spare: Record<number, { t: Tori; done: boolean }> = {}
  let insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 }
  let quality: 'low' | 'high' = 'high'
  let ratio = 1
  let pick: ((x: number, y: number) => void) | null = null
  const look = { x: 0, z: 0, dist: 40, yaw: 0.61, tx: 0, tz: 0, tdist: 40, zoom: 1, panX: 0, panZ: 0, fresh: true, kick: 0 }
  const meter = { ms: 0, work: 0, frames: 0, sum: 0, slow: 0 }

  const spot = (tile: Tile) => tile.y * goal.w + tile.x
  const batchFor = (kind: string, stage: number) => {
    const shape = P.cropShape(kind), key = stage === 0 ? 'sprout' : `${shape}${stage}`
    let b = crops.get(key)
    if (!b) crops.set(key, (b = new Batch(world, P.cropGeometry(shape, stage), leafy)))
    return b
  }
  const stageOf = (g: number) => (g >= 0.999 ? 3 : g >= 0.6 ? 2 : g >= 0.25 ? 1 : 0)

  const TILT = 0.65
  /** 섬이 모두 보이는 자리. 확대한 동안 큰 일이 생기면 잠깐 여기로 물러섭니다. */
  const home = { x: 0, z: 0, dist: 40, until: 0 }
  /** at을 주면 그곳이 화면 밖일 때만 물러섭니다. 끌거나 확대하면 바로 그만둡니다. */
  function stepBack(ms: number, at?: { x: number; y: number; z: number }) {
    if (look.zoom <= 1) return
    if (at) {
      const p = new THREE.Vector3(at.x, at.y + 1, at.z).project(camera), w = wide, h = high
      const x = ((p.x + 1) / 2) * w, y = ((1 - p.y) / 2) * h
      if (x > insets.left && x < w - insets.right && y > insets.top && y < h - insets.bottom) return
    }
    home.until = Math.max(home.until, performance.now() + ms)
  }
  function frameCamera() {
    const b = bounds(goal)
    const w = wide, h = high
    const fw = Math.max(160, w - insets.left - insets.right), fh = Math.max(160, h - insets.top - insets.bottom)
    const half = Math.tan((camera.fov * Math.PI) / 360)
    // 보이는 땅의 가장자리와 건물 꼭대기를 화면에 비춰 보고, 그만큼만 담습니다.
    const cos = Math.cos(look.yaw), sin = Math.sin(look.yaw), rise = Math.sin(TILT), flat = Math.cos(TILT)
    const seen: number[][] = []
    const add = (x: number, y: number, z: number) => seen.push([x * cos - z * sin, y * flat - (x * sin + z * cos) * rise, y * rise + (x * sin + z * cos) * flat])
    // 길을 보며 노는 마을에서는 바닷가 말고 길이 화면에 차게 합니다.
    const grid = !!goal.town
    if (grid) for (const x of [-0.8, goal.w - 0.2]) for (const z of [-0.8, goal.h - 0.2]) add(x - b.x, -1, z - b.z)
    else for (let i = 0; i < 32; i++) {
      const c = Math.cos((i / 16) * Math.PI), s = Math.sin((i / 16) * Math.PI)
      add(Math.sign(c) * Math.abs(c) ** 0.7 * b.hx, -1.6, Math.sign(s) * Math.abs(s) ** 0.7 * b.hz)
    }
    for (const house of houses.values()) add(house.at.x - b.x, house.at.y + (house.key.startsWith('lighthouse') ? 3.4 : 2) - 1, house.at.z - b.z)
    for (const [x, y, z] of town.tops) add(x - b.x, y - 1, z - b.z)
    let dist = 40, midX = 0, midY = 0
    for (let i = 0; i < 5; i++) {
      const xs = seen.map(([x, , near]) => x / (dist - near)), ys = seen.map(([, y, near]) => y / (dist - near))
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
      dist *= Math.max((x1 - x0) / (fw / h), (y1 - y0) / (fh / h)) / (2 * half)
      midX = ((x0 + x1) / 2) * dist
      midY = ((y0 + y1) / 2) * dist
    }
    // 비스듬한 네모 마을은 모서리가 비어서, 둥근 섬에 맞춘 자리보다 조금 크게 놓아도 부품에 닿지 않습니다. 큰 마을은 모서리가 화면 밖으로 나가서 거의 그대로 둡니다.
    if (grid && insets.left > 0) dist /= goal.w > 15 ? 1.03 : 1.12
    home.dist = dist
    home.x = b.x + midX * cos - (midY / rise) * sin
    home.z = b.z - midX * sin - (midY / rise) * cos
    look.tdist = dist / look.zoom
    look.tx = home.x + look.panX
    look.tz = home.z + look.panZ
    camera.aspect = w / h
    camera.setViewOffset(w, h, w / 2 - (insets.left + fw / 2), h / 2 - (insets.top + fh / 2), w, h)
    if (look.fresh) { look.x = look.tx; look.z = look.tz; look.dist = look.tdist * (calm ? 1 : 1.25); look.fresh = false }
  }

  function scatter(now: number, wave: boolean) {
    if (goal.town) {
      for (const k of Object.keys(nature)) nature[k].set([])
      blobs = []
      if (grow.start < 0) buildLand(span, goal, land.geometry)
      return decorate(now, false)
    }
    const s = goal, b = bounds(s)
    const lists: Record<string, Item[]> = {}
    for (const k of Object.keys(nature)) lists[k] = []
    const taken = [...houses.values()].map((h) => ({ x: h.at.x, z: h.at.z, r: 1.45 }))
    const put = (kind: string, x: number, z: number, size: number, turn: number, gap: number, sink = 0) => {
      if (taken.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < (t.r + gap) ** 2)) return
      if (gap > 0.2) taken.push({ x, z, r: gap })
      const away = Math.hypot(Math.max(-x, x - s.w), Math.max(-z, z - s.h))
      lists[kind].push({ x, y: heightAt(x, z, s) - sink, z, turn, size, born: wave ? now + 350 + away * 90 + hash(x * 9, z * 9) * 260 : 0, tall: 0.9 + hash(x * 7, z * 7, 3) * 0.25 })
    }
    const step = 0.8, tall: [string, number, number, number, number][] = []
    for (let j = Math.floor((b.z - b.hz - 2) / step); j < (b.z + b.hz + 2) / step; j++) for (let i = Math.floor((b.x - b.hx - 2) / step); i < (b.x + b.hx + 2) / step; i++) {
      const x = (i + 0.15 + hash(i, j, 21) * 0.7) * step, z = (j + 0.15 + hash(i, j, 22) * 0.7) * step
      const d = inland(x, z, s), out = Math.hypot(Math.max(-x, x - s.w, 0), Math.max(-z, z - s.h, 0)), y = heightAt(x, z, s)
      const r = hash(i, j, 23), wood = noise(x * 0.3, z * 0.3, 24), front = x > s.w * 0.6 + 0.3 && z > -0.5 ? 1 : z > s.h * 0.6 + 0.3 ? 1 : 0
      if (d < -0.1 && d > -1.5 && r > 0.9 && Math.abs(x - dockMesh.position.x) + Math.max(0, dockMesh.position.z - 1 - z) > 1.9) { lists.crag.push({ x, y: SEA - 0.15, z, turn: r * 60, size: 0.4 + hash(i, j, 25) * 0.55, born: wave ? now + 700 : 0 }); continue }
      if (d < 0.55 || out < 0.6 || y < -0.25) { if (y > -0.7 && y < -0.1 && r > 0.9 && d > 0) put('stone', x, z, 0.5, r * 50, 0.2); continue }
      if (!front && out > 0.9 && r < 0.2 + wood * 0.75) tall.push([y > 1.4 || wood < 0.42 ? 'pine' : hash(i, j, 26) > 0.84 ? 'blossom' : 'round', x, z, 0.72 + hash(i, j, 27) * 0.42, r * 40])
      else if (!front && y > 0.9 && r > 0.9) put('crag', x, z, 0.6 + hash(i, j, 28) * 0.4, r * 50, 0.6, 0.1)
      else if (r > 0.86) put('bush', x, z, 0.7 + hash(i, j, 29) * 0.5, r * 50, 0.3)
      else if (r > 0.8) put('stone', x, z, 0.5 + hash(i, j, 30) * 0.7, r * 50, 0.3)
      else if (r > 0.56) put('flower', x, z, 0.8 + hash(i, j, 31) * 0.4, r * 50, 0.1)
      else put('tuft', x, z, 0.8 + hash(i, j, 32) * 0.7, r * 50, 0.1)
    }
    for (const [k, x, z, size, turn] of tall) put(k, x, z, size, turn, 0.42, 0.06)
    for (const k of Object.keys(nature)) nature[k].set(lists[k])
    blobs = [...houses.values()].map((h) => ({ x: h.at.x, z: h.at.z, r: 2.1, dark: 0.42 }))
    for (const k of ['round', 'pine', 'blossom', 'bush', 'crag']) for (const t of lists[k]) blobs.push({ x: t.x, z: t.z, r: (k === 'bush' ? 0.7 : 1.5) * t.size, dark: k === 'bush' ? 0.22 : 0.3 })
    // 밭 둘레의 옅은 골
    for (let i = -0.5; i <= s.w; i += 1) for (const z of [-0.6, s.h - 0.4]) blobs.push({ x: i, z, r: 0.8, dark: 0.16 })
    for (let i = -0.5; i <= s.h; i += 1) for (const x of [-0.6, s.w - 0.4]) blobs.push({ x, z: i, r: 0.8, dark: 0.16 })
    if (grow.start < 0) { buildLand(span, goal, land.geometry); shadeLand(land.geometry, blobs) }
    decorate(now, wave)
  }

  function decorate(now: number, wave: boolean) {
    const s = goal, on = (n: string) => !!state?.decor.some((d) => d.startsWith(n)), born = wave ? now + 500 : 0
    const fence: Item[] = [], lamps: Item[] = [], glows: number[] = [], sizes: number[] = []
    if (on('fence')) {
      for (let i = 0; i < s.w; i++) if (i !== Math.floor(s.w / 2)) for (const z of [-0.72, s.h - 0.28]) fence.push({ x: i, y: heightAt(i, z, s), z, turn: 0, size: 1, born: born && born + i * 30 })
      for (let i = 0; i < s.h; i++) if (i !== Math.floor(s.h / 2)) for (const x of [-0.72, s.w - 0.28]) fence.push({ x, y: heightAt(x, i, s), z: i, turn: Math.PI / 2, size: 1, born: born && born + i * 30 })
    }
    if (on('lamp') || on('lantern')) for (const [x, z] of [[-0.95, -0.95], [s.w - 0.05, -0.95], [-0.95, s.h - 0.05], [s.w - 0.05, s.h - 0.05]]) {
      const y = heightAt(x, z, s)
      lamps.push({ x, y, z, turn: 0, size: 1, born })
      glows.push(x, y + 1.05, z); sizes.push(3.4)
    }
    for (const h of houses.values()) {
      const top = h.key.startsWith('lighthouse')
      glows.push(h.at.x + 0.25, h.at.y + (top ? 2.9 : 0.75), h.at.z + (top ? 0 : 0.8)); sizes.push(top ? 7 : 3.2)
    }
    for (const at of town.lights) { glows.push(...at); sizes.push(2.2) }
    const b = bounds(s)
    for (let i = 0; i < 26; i++) { glows.push(b.x + (hash(i, 1, 41) - 0.5) * b.hx * 1.5, 0.7 + hash(i, 2, 41) * 0.9, b.z + (hash(i, 3, 41) - 0.5) * b.hz * 1.5); sizes.push(0.45) }
    haloGeometry.setAttribute('position', new THREE.Float32BufferAttribute(glows, 3))
    haloGeometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1))
    decorSet.fence.set(fence)
    decorSet.lamp.set(lamps)
    decorSet.lampGlow.set(lamps.map((l) => ({ ...l })))
    const bed: Item[] = []
    if (on('flowers')) for (let i = 0; i < (s.w + s.h) * 5; i++) {
      const east = i % 2, a = hash(i, 5, 61), z = east ? a * s.h - 0.4 : s.h - 0.05 + hash(i, 6, 61) * 0.7, x = east ? s.w - 0.05 + hash(i, 6, 61) * 0.7 : a * s.w - 0.4
      bed.push({ x, y: heightAt(x, z, s), z, turn: i, size: 1 + hash(i, 7, 61) * 0.5, born: born && born + i * 12 })
    }
    decorSet.bed.set(bed)
    decorSet.flag.set(on('flag') ? [{ x: s.w + 0.6, y: heightAt(s.w + 0.6, -0.9, s), z: -0.9, turn: 0.6, size: 1.1, born }] : [])
    decorSet.bench.set(on('bench') ? [{ x: s.w + 0.9, y: heightAt(s.w + 0.9, s.h * 0.4, s), z: s.h * 0.4, turn: -Math.PI / 2, size: 1, born }] : [])
  }

  function shapeLand() {
    buildLand(span, goal, land.geometry)
    sea.shape(span)
    const b = bounds(goal)
    sea.u.uCenter.value.set(b.x, b.z)
    sea.u.uReach.value = b.r + 3
    // 부두는 모래밭 끝에서 바다로 나갑니다.
    const x = b.x - b.hx * 0.12
    let z = goal.h
    while (z < goal.h + 40 && heightAt(x, z, goal) > SEA + 0.5) z += 0.1
    dockMesh.position.set(x, SEA + 0.42, z - 0.3)
    dockMesh.visible = !goal.town
    // 3칸: 매어 둔 쪽배, 5칸: 바위 문, 7칸: 야자나무 작은 섬
    const wide = goal.town ? 0 : Math.min(goal.w, goal.h)
    far.row.visible = wide >= 3; far.arch.visible = wide >= 5; far.islet.visible = wide >= 7
    far.row.position.set(x + 1.15, SEA + 0.02, dockMesh.position.z + 1.5); far.row.rotation.y = 0.12
    far.arch.position.set(b.x + b.hx + 1.6, SEA - 0.25, b.z - b.hz * 0.5); far.arch.rotation.y = 0.75; far.arch.scale.setScalar(0.85 + wide * 0.03)
    far.islet.position.set(b.x - b.hx - 1.9, SEA - 0.05, b.z + b.hz * 0.62); far.islet.rotation.y = 0.4
    const c = sun.shadow.camera, r = b.r + 3.5
    c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = r * 5 + 20
    c.updateProjectionMatrix()
  }

  function setTiles(now: number, old: Span | null) {
    const lists: Record<string, Item[]> = { soil: [], grass: [], rock: [], water: [] }
    for (const t of goal.town ? [] : state!.tiles) {
      const fresh = old && (t.x >= old.w || t.y >= old.h)
      const delay = fresh ? now + 420 + (Math.max(t.x - old.w, 0) + Math.max(t.y - old.h, 0)) * 90 + (t.x + t.y) * 22 : 0
      lists[t.ground].push({ x: t.x, y: 0.02, z: t.y, turn: 0, size: 1, born: calm ? 0 : delay })
    }
    for (const k of Object.keys(tiles)) tiles[k].set(lists[k])
  }

  /** 글자가 적힌 작은 판 */
  function plate(text: string) {
    const c = document.createElement('canvas'), wide = text.length > 1 ? 160 : 96
    c.width = wide; c.height = 96
    const g = c.getContext('2d')!
    g.fillStyle = '#F3F6E9'; g.beginPath(); g.roundRect(4, 4, wide - 8, 88, 22); g.fill()
    g.fillStyle = '#0E2F38'; g.font = '700 60px "IBM Plex Sans KR", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, wide / 2, 52)
    const map = new THREE.CanvasTexture(c)
    map.colorSpace = THREE.SRGBColorSpace
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, toneMapped: false }))
    sprite.scale.set((0.8 * wide) / 96, 0.8, 1)
    sprite.position.set(-0.22, 1.5, -0.3)
    sprite.renderOrder = 5
    return sprite
  }
  /** 오래 생각하는 친구 머리 위에 잠깐 띄웁니다. */
  function think(r: Tori, ms: number) {
    const cloud = plate('···')
    cloud.position.set(0.3, 2.1, 0)
    r.root.add(cloud)
    setTimeout(() => { cloud.removeFromParent(); cloud.material.map?.dispose(); cloud.material.dispose() }, Math.max(ms, 400))
  }

  function setHouses(now: number, first: boolean) {
    const seen = new Set<string>()
    let changed = false
    for (const b of goal.town ? [] : state!.buildings) {
      // 부두는 물가를 찾아 늘 그려 둡니다.
      if (b.kind === 'dock') continue
      const id = `${b.x},${b.y}`, key = `${P.buildingShape(b.kind)}${b.level}`
      seen.add(id)
      const old = houses.get(id)
      if (old?.key === key) continue
      old?.group.removeFromParent()
      if (!first && old?.key === 'lighthouse0' && b.level > 0) lightUp()
      const h = P.buildHouse(P.buildingShape(b.kind), b.level)
      const group = new THREE.Group(), body = new THREE.Mesh(h.body, solid)
      body.castShadow = body.receiveShadow = true
      group.add(body)
      if (h.glow) group.add(new THREE.Mesh(h.glow, glowMaterial))
      const y = Math.max(heightAt(b.x, b.y, goal), heightAt(b.x + 0.6, b.y + 0.6, goal)) - 0.02
      group.position.set(b.x, y, b.y)
      group.rotation.y = b.x < goal.w && b.x >= 0 ? 0.12 : 0.5
      let spin: THREE.Mesh | undefined
      if (h.spin) {
        spin = new THREE.Mesh(h.spin.g, solid)
        spin.castShadow = true
        spin.position.set(...h.spin.at)
        group.add(spin)
      }
      world.add(group)
      houses.set(id, { group, body, spin, speed: h.spin?.speed ?? 0, axis: h.spin?.axis ?? 'z', born: first || calm ? 0 : now + 80, key, at: { x: b.x, y, z: b.y } })
      if (!first) stepBack(3000, { x: b.x, y, z: b.y })
      if (!first && !calm) { look.kick = 1; bits.burst(26, V.set(b.x, y + 0.1, b.y).clone(), { colors: ['#E9D9B4', '#CDB79A', '#F3F6E9'], speed: 3.4, up: 1.6, size: 0.14, life: 0.9, g: 3, spread: 0.9 }) }
      changed = true
    }
    for (const [id, h] of houses) if (!seen.has(id)) { h.group.removeFromParent(); houses.delete(id); changed = true }
    if (changed) frameCamera()
    return changed
  }

  function setState(next: IslandState) {
    const now = performance.now(), first = !state, before = state
    state = next
    dayGoal = next.dayPart
    if (first) day = dayGoal
    const layout = layoutOf(next)
    if (!layout) town.clear()
    const bigger = goal.w !== next.width || goal.h !== next.height
    const old = first ? null : goal
    if (first || bigger) {
      goal = { w: next.width, h: next.height, town: layout }
      const moved = local
      local = new Array(goal.w * goal.h)
      if (old) moved.forEach((c, i) => { const x = i % old.w, y = Math.floor(i / old.w); if (c && x < goal.w && y < goal.h) local[y * goal.w + x] = c })
      if (first || calm) span = goal
      else { grow = { from: old!, start: now, ms: 1100 }; look.kick = 1 }
      frameCamera()
      if (!first) stepBack(3500)
      shapeLand()
    }
    const groundKey = (s: IslandState) => s.tiles.map((t) => t.ground[0]).join('')
    if (first || bigger || groundKey(before!) !== groundKey(next)) setTiles(now, bigger ? old : null)
    if (layout) goal.town = layout
    const rings = !first && !!layout && next.decor.includes('belltower') && !before!.decor.includes('belltower')
    // 넓히는 동안에는 땅이 다 자란 뒤에 마을을 바꿉니다.
    const drawn = !!layout && grow.start < 0 && town.sync(next, goal, layout, now, calm)
    if (drawn) frameCamera()
    if (rings) lightUp()
    const built = setHouses(now, first) || drawn
    if (first || bigger || built || before!.decor.join() !== next.decor.join()) scatter(now, !first && !calm && bigger)
    for (const t of next.tiles) {
      const i = spot(t), c = local[i], stage = t.crop ? stageOf(t.crop.growth) : -1
      if (!t.crop) { if (c) { delete local[i]; cropsDirty = true } continue }
      if (!c || c.kind !== t.crop.kind || c.stage !== stage) {
        local[i] = { kind: t.crop.kind, growth: t.crop.growth, stage, born: first || calm ? 0 : now }
        cropsDirty = true
      } else c.growth = t.crop.growth
    }
    const ids = new Set(next.robots.map((r) => r.id))
    for (const [id, r] of robots) if (!ids.has(id)) { r.dispose(); robots.delete(id) }
    for (const r of next.robots) {
      let t = robots.get(r.id)
      const fresh = !t
      if (!t) {
        const nth = [...ids].indexOf(r.id)
        // 아직 준비 중이면 다음 소식(1초마다)에서 다시 봅니다.
        if (nth && !spare[nth]?.done) { prepare(nth); continue }
        t = spare[nth]?.t ?? new Tori(solid, markMaterial, nth)
        delete spare[nth]
        robots.set(r.id, t)
        world.add(t.root)
      }
      t.place(r.x, r.y, r.dir, fresh)
      t.load = r.load ?? 0
      if (fresh && !first) stepBack(3500, t.root.position)
      if (fresh && !first && !calm) t.do('cheer', now, 1200)
    }
    if (!first) return prepare(robots.size)
    // 셰이더가 다 되기를 기다리는 동안에도 시작 단추는 바로 눌립니다. 오래 걸리면 그냥 그립니다.
    void Promise.race([renderer.compileAsync(scene, camera), new Promise((done) => setTimeout(done, 5000))]).catch(() => {}).then(() => { ready = true; return loadTown() }).then(() => { if (state && goal.town) setState(state) })
  }

  /** 다른 섬으로 간다. 자라거나 짓는 움직임 없이 그 섬의 모습으로 바로 바꾼다. */
  function visit(next: IslandState) {
    for (const h of houses.values()) h.group.removeFromParent()
    houses.clear()
    for (const f of flying.splice(0)) f.mesh.removeFromParent()
    grow.start = boat.start = guest.start = show.start = -1
    boat.leave = guest.leave = Infinity
    boatMesh.visible = guest.group.visible = beam.visible = false
    Object.assign(look, { zoom: 1, panX: 0, panZ: 0, kick: 0 })
    home.until = 0
    state = null
    local = []
    cropsDirty = true
    setState(next)
    Object.assign(look, { x: look.tx, z: look.tz, dist: look.tdist })
  }

  /** 다음에 올 친구를 미리 만들어 둡니다. 그림과 셰이더가 준비되어 있어야 올 때 화면이 멈칫하지 않습니다. */
  function prepare(nth: number) {
    if (!ready || nth > 2 || spare[nth] || !isReady(nth)) return
    const t = new Tori(solid, markMaterial, nth), one: { t: Tori; done: boolean } = (spare[nth] = { t, done: false })
    t.root.traverse((o) => { const map = o instanceof THREE.Mesh && (o.material as THREE.MeshLambertMaterial).map; if (map) renderer.initTexture(map) })
    void renderer.compileAsync(t.root, camera, scene).catch(() => {}).then(() => { one.done = true })
  }

  function lightUp() {
    stepBack(11000)
    show.start = performance.now()
    show.next = show.start + 1500
    if (goal.town) town.show.ring(show.start, town.lights)
    for (const r of robots.values()) r.do('cheer', show.start + 1400, 5200)
  }

  const at = (e: IslandEvent) => {
    const r = e.robot === undefined ? undefined : robots.get(e.robot)
    return { x: e.x ?? r?.where.x ?? 0, y: e.y ?? r?.where.y ?? 0, r }
  }

  function play(events: IslandEvent[]) {
    const now = performance.now()
    for (const e of events) {
      const { x, y, r } = at(e), ms = e.ms ?? 300, i = y * goal.w + x, rich = !calm && ms >= 90
      // 해류를 타는 동안 섬에서는 자리가 바뀌지 않습니다.
      if (e.kind === 'drift') {
        town.show.drift(e.robot ?? 0, e.lane ?? 0, e.amount ?? 0, ms, now, calm)
        continue
      }
      if (e.type === 'move' && e.ms === 0) r?.place(x, y, 's', true)
      else if (e.type === 'think') { if (r) think(r, ms) }
      else if (e.type === 'pick') { if (r) { r.do('plant', now, ms); r.load = e.load ?? 1 } }
      else if (e.type === 'give') {
        if (r) { r.do('harvest', now, ms); r.load = e.load ?? 0 }
        if (goal.town && e.amount && rich) town.show.pay(x, 0.9, y, e.amount)
        if (e.amount) reward.add(e.amount, () => {
          const p = new THREE.Vector3(x, 1.5, y).project(camera), box = host.getBoundingClientRect()
          return { x: box.left + ((p.x + 1) / 2) * box.width, y: box.top + ((1 - p.y) / 2) * box.height }
        }, clamp(Math.log10(e.amount) - 1, 0, 2.5), false)
      } else if (e.type === 'move') {
        r?.do('move', now, ms, x, y)
        if (rich && e.kind === 'swim') bits.burst(9, new THREE.Vector3(r?.root.position.x ?? x, 0.3, r?.root.position.z ?? y), { colors: ['#DDF8F2', '#8FE5CC', '#FFFFFF'], speed: 1.3, up: 2, size: 0.07, life: 0.7, g: 6 })
        else if (rich && ms > 160) bits.burst(3, new THREE.Vector3(r?.root.position.x ?? x, 0.14, r?.root.position.z ?? y), { colors: ['#D9BE94'], speed: 0.7, up: 0.7, size: 0.05, life: 0.4, g: 2 })
      } else if (e.type === 'plant') {
        r?.do('plant', now, ms)
        if (e.kind) { local[i] = { kind: e.kind, growth: 0, stage: 0, born: calm ? 0 : now + ms * 0.45 }; cropsDirty = true }
        if (rich) bits.burst(7, new THREE.Vector3(x, 0.3, y), { colors: ['#8A5A3C', '#6B4330', '#B9E05A'], speed: 1.1, up: 2, size: 0.055, life: 0.5, g: 8 })
      } else if (e.type === 'harvest') {
        r?.do('harvest', now, ms)
        const kind = P.cropShape(e.kind ?? local[i]?.kind ?? 'wheat')
        if (e.amount) reward.add(e.amount, () => {
          const p = new THREE.Vector3(x, 1.5, y).project(camera), box = host.getBoundingClientRect()
          return { x: box.left + ((p.x + 1) / 2) * box.width, y: box.top + ((1 - p.y) / 2) * box.height }
        }, clamp(Math.log10(e.amount) - 1, 0, 2.5) + (e.lucky ? 0.8 : 0), e.lucky)
        if (e.lucky && !calm) bits.burst(34, new THREE.Vector3(x, 0.7, y), { colors: ['#FFC82E', '#FFE88A', '#FFF7D6'], speed: 2.6, up: 5, size: 0.11, life: 1.2, g: 6 })
        // 뽑히는 힘에 둘레 작물이 휘청합니다.
        if (rich) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (y + dy) * goal.w + x + dx; if (x + dx >= 0 && x + dx < goal.w && dips[j]) dips[j] *= 0.7 }
        if (local[i]) { delete local[i]; cropsDirty = true }
        if (rich) {
          bits.burst(7, new THREE.Vector3(x, 0.15, y), { colors: ['#6B4330', '#8A5A3C', '#A56F49'], speed: 1.6, up: 3.4, size: 0.085, life: 0.6, g: 11 })
          bits.burst(12, new THREE.Vector3(x, 0.45, y), { colors: [P.CROP_COLOR[kind], '#FFF3C4', '#A9D155'], speed: 1.7, up: 3, size: 0.075, life: 0.7, g: 7 })
          if (flying.length < 8) {
            const mesh = new THREE.Mesh(batchFor(kind, 3).geometry, solid)
            mesh.position.set(x, 0.3, y)
            world.add(mesh)
            flying.push({ mesh, from: mesh.position.clone(), t: -0.12 })
          }
        }
      } else if (e.type === 'fail') {
        r?.do('fail', now, Math.max(ms, 700))
        if (rich) bits.burst(6, new THREE.Vector3(r?.root.position.x ?? x, 1.4, r?.root.position.z ?? y), { colors: ['#EE5B3B', '#FFC82E'], speed: 1.8, up: 1.4, size: 0.07, life: 0.6, g: 4 })
      } else if (e.type === 'grow') {
        const c = local[i], g = e.amount ?? 1
        if (c && stageOf(g) !== c.stage) { c.stage = stageOf(g); c.born = calm ? 0 : now; cropsDirty = true }
      } else if (e.type === 'order') {
        if (e.kind === 'leave') boat.leave = now
        else { boat.start = calm ? now - 1e5 : now; boat.leave = Infinity }
      }
    }
  }

  function light(p: number) {
    const i = Math.max(1, DAY.findIndex((d) => d.p >= p)), a = DAY[i - 1], b = DAY[i], t = clamp((p - a.p) / (b.p - a.p))
    const blend = (c: THREE.Color, x: string, y: string) => c.set(x).lerp(new THREE.Color(y), t)
    blend(sun.color, a.sun, b.sun)
    blend(hemi.color, a.sky, b.sky)
    blend(hemi.groundColor, a.ground, b.ground)
    blend(sea.u.uTint.value, a.sea, b.sea)
    sun.intensity = mix(a.power, b.power, t)
    hemi.intensity = mix(a.fill, b.fill, t)
    const daytime = p > 0.235 && p < 0.775, k = clamp((p - 0.235) / 0.54)
    // 아침 해는 오른쪽, 저녁 해는 왼쪽. 늘 화면 앞쪽으로 조금 기울어 앞면이 밝습니다.
    const az = daytime ? mix(1.75, -1.22, k) : -0.75, el = daytime ? mix(24, 47, Math.sin(k * Math.PI)) : 42
    const e = (el * Math.PI) / 180, b0 = bounds(goal)
    V.set(Math.sin(az + 0.05) * Math.cos(e), Math.sin(e), Math.cos(az + 0.05) * Math.cos(e))
    sun.target.position.set(b0.x, 0, b0.z)
    sun.position.copy(sun.target.position).addScaledVector(V, b0.r * 2 + 8)
    sea.u.uSun.value.set(V.x / V.y, V.z / V.y)
    const night = p < 0.5 ? 1 - smooth(0.2, 0.27, p) : smooth(0.73, 0.8, p)
    sea.u.uNight.value = night
    haloMaterial.uniforms.uNight.value = night
    halos.visible = night > 0.01
    glowMaterial.color.set('#2F6570').lerp(new THREE.Color('#FFD77A'), night)
  }

  let last = performance.now(), raf = 0, dead = false, even = false
  function draw(now: number) {
    if (dead) return
    raf = requestAnimationFrame(draw)
    const real = now - last, dt = clamp(real / 1000, 0, 0.06)
    last = now
    if (!state || !ready) return
    const begin = performance.now()
    time.value = calm ? 0 : now / 1000
    sea.u.uTime.value = calm ? 3 : now / 1000
    // 등대가 켜지는 동안에는 밤을 불러왔다가 돌려보냅니다.
    const age = show.start < 0 || calm ? 99 : (now - show.start) / 1000
    if (age < 9.5) show.forward = true
    let gap = (age < 9.5 ? 0.87 : dayGoal) - day
    if (show.forward) { gap = (gap + 1) % 1; if (age >= 9.5 && (gap < 0.02 || gap > 0.98)) show.forward = false }
    if (gap > 0.5 && !show.forward) gap -= 1; else if (gap < -0.5) gap += 1
    day = (day + (Math.abs(gap) < 0.0005 || calm ? gap : gap * (1 - Math.exp(-dt * 2.5))) + 1) % 1
    light(day)
    sunny.value = 1 - sea.u.uNight.value
    const light1 = [...houses.values()].find((h) => h.key === 'lighthouse1'), bell = goal.town && town.show.tower, tower = light1 ?? (bell && { at: bell })
    beam.visible = !!light1 && sea.u.uNight.value > 0.02
    if (tower && (beam.visible || (bell && age < 9.5))) {
      const boost = age < 9.5 ? 1 + smooth(1.2, 2.2, age) * 1.2 : 1
      beam.position.set(tower.at.x, tower.at.y + 2.9, tower.at.z)
      beam.rotation.y = calm ? 0.4 : (now / 1000) * 0.55
      beamMaterial.uniforms.uPower.value = sea.u.uNight.value * 0.3 * boost * (age < 1.2 ? 0 : 1)
      if (age < 8.5 && now > show.next) {
        // 등대 위로 불꽃
        show.next = now + 620
        const n = Math.floor(age * 1.6), at = new THREE.Vector3(tower.at.x + (hash(n, 1, 81) - 0.3) * 6, tower.at.y + 4 + hash(n, 2, 81) * 2.2, tower.at.z + (hash(n, 3, 81) - 0.4) * 5)
        bits.burst(42, at, { colors: [['#FFC82E', '#FFF3C4'], ['#EE5B3B', '#FFB39F'], ['#8FE5CC', '#F3F6E9']][n % 3], speed: 4.2, up: 2.6, size: 0.12, life: 1.5, g: 2.2 })
      }
    }
    if (grow.start >= 0) {
      const t = clamp((now - grow.start) / grow.ms), k = 1 - (1 - t) ** 3
      span = { w: mix(grow.from.w, goal.w, k), h: mix(grow.from.h, goal.h, k), town: goal.town }
      buildLand(span, goal, land.geometry)
      sea.shape(span)
      if (t >= 1) {
        grow.start = -1; span = goal
        if (goal.town) town.sync(state, goal, goal.town, now, calm); else shadeLand(land.geometry, blobs)
        if (goal.town) decorate(now, false)
      }
    }
    if (cropsDirty) {
      cropsDirty = false
      spots = []
      const lists = new Map<Batch, Item[]>([...crops.values()].map((b) => [b, []]))
      local.forEach((c, i) => {
        if (!c) return
        const x = i % goal.w, y = Math.floor(i / goal.w), b = batchFor(c.kind, c.stage)
        if (!lists.has(b)) lists.set(b, [])
        const item: Item = { x, y: 0.12, z: y, turn: Math.floor(hash(x, y, 51) * 4) * 1.57 + (hash(x, y, 52) - 0.5) * 0.3, size: 0.95 + hash(x, y, 53) * 0.14, born: c.born, tall: dips[i] ?? 1, shade: 0.8 + noise(x * 0.45, y * 0.45, 54) * 0.28 + hash(x, y, 55) * 0.12 }
        lists.get(b)!.push(item)
        spots[i] = { item, batch: b }
      })
      for (const [b, items] of lists) b.set(items)
    }
    if (dips.length !== local.length) dips = new Float32Array(local.length).fill(1)
    const low = new Set<number>()
    for (const r of robots.values()) {
      const rx = Math.round(r.root.position.x), ry = Math.round(r.root.position.z)
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (rx + dx < goal.w && ry + dy < goal.h) low.add((ry + dy) * goal.w + rx + dx)
    }
    for (let i = 0; i < dips.length; i++) {
      const want = low.has(i) ? 0.45 : 1
      if (dips[i] === want) continue
      dips[i] = Math.abs(want - dips[i]) < 0.02 || calm ? want : dips[i] + (want - dips[i]) * (1 - Math.exp(-dt * 10))
      const c = spots[i]
      if (c && local[i]) { c.item.tall = dips[i]; c.batch.busy = true }
    }
    for (const b of crops.values()) b.update(now)
    for (const k of Object.keys(tiles)) tiles[k].update(now, true)
    for (const k of Object.keys(nature)) nature[k].update(now)
    const b = bounds(goal)
    if (state.decor.some((d) => d.startsWith('sheep'))) decorSet.sheep.set([0, 1].map((i) => {
      // 조금 걷다가 오래 풀을 뜯습니다.
      const t = calm ? i : now / 9000 + i * 0.5, k = Math.floor(t), go = smooth(0, 0.22, t - k), step = go > 0 && go < 1
      const spotOf = (n: number) => [goal.w * (0.25 + hash(n, i, 71) * 0.6), goal.h + 1.15 + hash(n, i, 72) * 0.7]
      const [ax, az] = spotOf(k), [bx, bz] = spotOf(k + 1), x = mix(ax, bx, go), z = mix(az, bz, go)
      return { x, y: heightAt(x, z, goal) + (step ? Math.abs(Math.sin(now / 110)) * 0.07 : 0), z, turn: Math.atan2(bx - ax, bz - az), size: 1.15, born: 0 }
    }))
    else if (decorSet.sheep.items.length) decorSet.sheep.set([])
    for (const d of Object.values(decorSet)) d.update(now)
    for (const h of houses.values()) {
      const t = (now - h.born) / 620, k = h.born && t < 1 ? Math.max(0.001, pop(t)) : 1
      h.group.scale.set(k < 1 ? k : 2 - k, k, k < 1 ? k : 2 - k)
      if (h.spin && !calm) h.spin.rotation[h.axis] = -(now / 1000) * h.speed
    }
    // 화면에서 키가 50px보다 작으면 가벼운 모델로 그립니다.
    const tallest = (high * ratio) / Math.tan((camera.fov * Math.PI) / 360)
    // 마을이 넓어지면 옆집을 가리지 않게 친구들도 조금 작아집니다.
    const small = goal.town ? clamp(1.12 - goal.w * 0.02, 0.68, 1) : 1
    for (const [id, r] of robots) { r.root.visible = !gone.has(id); r.root.scale.setScalar(small) }
    for (const r of robots.values()) r.update(now, dt, calm, tallest / camera.position.distanceTo(r.root.position) < 50)
    if (goal.town) {
      // 헤엄칠 때는 몸이 물에 잠깁니다.
      for (const r of robots.values()) r.root.position.y -= town.depth(r.root.position.x, r.root.position.z)
      town.show.update(now, dt, calm, gone, robots)
    }
    for (let i = flying.length - 1; i >= 0; i--) {
      const f = flying[i]
      f.t += dt / 0.75
      const t = clamp(f.t)
      f.mesh.position.set(f.from.x, f.from.y + Math.sin(t * Math.PI * 0.62) * clamp(look.dist / 20, 1.9, 4), f.from.z)
      f.mesh.rotation.y += dt * 7 * smooth(0.02, 0.2, t)
      // 멀리서 볼수록 거둔 작물을 크게 띄워 수확이 보이게 합니다.
      f.mesh.scale.setScalar(clamp(look.dist / 38, 0.85, 2.2) * (1 - smooth(0.72, 1, t)) + 0.001)
      // 뿌리가 버티다가 쑥 뽑힙니다.
      const pull = f.t < 0 ? 1 + smooth(-0.12, 0, f.t) * 0.45 : 1 + 0.45 * Math.cos(t * 16) * Math.exp(-t * 7)
      f.mesh.scale.y *= pull; f.mesh.scale.x /= Math.sqrt(pull); f.mesh.scale.z /= Math.sqrt(pull)
      if (f.t >= 1) { f.mesh.removeFromParent(); flying.splice(i, 1) }
    }
    town.update(now, calm, calm ? 1 : 1 - Math.exp(-dt * 9), robots.values())
    bits.update(dt)
    gulls.forEach((g, i) => {
      const a = (calm ? 0 : now / 1000) * (0.16 + i * 0.03) + i * 2.3, high = 3.4 + i * 0.5 + b.r * 0.08
      // 앞쪽을 날 때는 높이만큼 더 멀리 돌아 섬을 가리지 않습니다.
      const r = b.r * (1.05 + i * 0.12) + Math.max(0, Math.cos(a - 0.61)) * (high * 1.33 + 1)
      g.position.set(b.x + Math.sin(a) * r, high + Math.sin(a * 3) * 0.4, b.z + Math.cos(a) * r)
      g.rotation.set(0, a + Math.PI / 2, -0.35 + Math.sin(a * 9) * 0.12)
    })
    if (boat.start >= 0) {
      const inn = clamp((now - boat.start) / 5200), out = clamp((now - boat.leave) / 5200), k = 1 - (1 - inn) ** 3
      const away = (1 - k + out * out) * (b.r * 1.5 + 8), d = dockMesh.position
      boatMesh.visible = out < 1
      boatMesh.position.set(d.x - 1.35 - away * 0.75, SEA + 0.05 + Math.sin(now / 700) * (calm ? 0 : 0.045), d.z + 1.5 + away * 0.62)
      boatMesh.rotation.set(calm ? 0 : Math.sin(now / 900) * 0.03, (out > 0 ? -0.9 : Math.PI - 0.9) * Math.min(1, away / 3) + (away < 3 ? Math.PI * (1 - Math.min(1, away / 3)) : 0), calm ? 0 : Math.sin(now / 800) * 0.05)
    }
    if (guest.start >= 0) {
      // 주문 배는 부두 왼쪽, 손님 배는 부두 앞바다 오른쪽에서 들어옵니다.
      const inn = clamp((now - guest.start) / 5200), out = calm && now > guest.leave ? 1 : clamp((now - guest.leave) / 5200)
      const away = ((1 - inn) ** 3 + out * out) * (b.r * 1.5 + 8), d = dockMesh.position, g = guest.group
      g.visible = out < 1
      if (out >= 1) guest.start = -1
      g.position.set(d.x + 1.5 + away * 0.8, SEA + 0.05 + (calm ? 0 : Math.sin(now / 760 + 2) * 0.045), d.z + 3.3 + away * 0.6)
      g.rotation.set(calm ? 0 : Math.sin(now / 940) * 0.03, 0.93 + Math.PI * (1 - smooth(0, 0.35, out)) + 1.15 * (1 - Math.min(1, away / 5)), calm ? 0 : Math.sin(now / 820) * 0.05)
    }
    // 카메라
    const f = calm ? 1 : 1 - Math.exp(-dt * 2.6)
    const away = now < home.until
    look.x += ((away ? home.x : look.tx) - look.x) * f; look.z += ((away ? home.z : look.tz) - look.z) * f; look.dist += ((away ? home.dist : look.tdist) - look.dist) * f
    look.kick = Math.max(0, look.kick - dt * 1.4)
    const el = TILT, dist = look.dist * (1 - Math.sin(look.kick * Math.PI) * 0.025)
    camera.position.set(look.x + Math.sin(look.yaw) * Math.cos(el) * dist, 1 + Math.sin(el) * dist, look.z + Math.cos(look.yaw) * Math.cos(el) * dist)
    camera.near = Math.max(1, dist * 0.3); camera.far = dist * 6
    camera.lookAt(look.x, 1, look.z)
    camera.updateProjectionMatrix()
    haloMaterial.uniforms.uScale.value = (high * ratio) / (2 * Math.tan((camera.fov * Math.PI) / 360))
    // 밭이 9칸을 넘으면 그림자는 두 장에 한 번만 다시 그립니다.
    renderer.shadowMap.autoUpdate = goal.w * goal.h <= 9
    even = !even
    if (even) renderer.shadowMap.needsUpdate = true
    renderer.render(scene, camera)

    meter.work = performance.now() - begin
    if (real < 250) { meter.frames++; meter.sum += real }
    if (meter.frames >= 45) {
      meter.ms = meter.sum / meter.frames
      meter.frames = meter.sum = 0
      // 느린 PC에서는 선명함부터 한 단계씩 낮춥니다.
      meter.slow = meter.ms > 25 ? meter.slow + 1 : 0
      if (meter.slow >= 3 && ratio > 0.75) { meter.slow = 0; ratio = Math.max(0.75, ratio - 0.25); size() }
    }
  }

  function size() {
    renderer.setPixelRatio(ratio)
    wide = host.clientWidth || 1
    high = host.clientHeight || 1
    renderer.setSize(wide, high, false)
  }
  function resize() { size(); frameCamera() }
  function setQuality(q: 'low' | 'high') {
    quality = q
    ratio = Math.min(devicePixelRatio, quality === 'high' ? 1.5 : 1)
    const m = quality === 'high' ? 2048 : 1024
    sun.shadow.mapSize.set(m, m)
    sun.shadow.map?.dispose()
    sun.shadow.map = null
    meter.slow = 0
    resize()
  }
  const watch = new ResizeObserver(resize)
  watch.observe(host)

  // 누르기, 끌기, 확대
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(UP, -0.15), hit = new THREE.Vector3()
  const ground = (e: PointerEvent | WheelEvent) => {
    const r = host.getBoundingClientRect()
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera)
    return ray.ray.intersectPlane(plane, hit)
  }
  const tileAt = (e: PointerEvent) => {
    const p = ground(e)
    if (!p) return null
    const x = Math.round(p.x), y = Math.round(p.z)
    return x >= 0 && y >= 0 && x < goal.w && y < goal.h ? { x, y } : null
  }
  let drag: { x: number; y: number; panX: number; panZ: number; moved: boolean } | null = null
  const canvas = renderer.domElement
  const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY, panX: look.panX, panZ: look.panZ, moved: false } }
  const move = (e: PointerEvent) => {
    const t = tileAt(e)
    picker.visible = !!t && !drag?.moved
    if (t) picker.position.set(t.x, 0.21, t.y)
    canvas.style.cursor = t && pick ? 'pointer' : 'default'
    if (!drag) return
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y
    if (Math.hypot(dx, dy) > 6) { drag.moved = true; if (!canvas.hasPointerCapture(e.pointerId)) canvas.setPointerCapture(e.pointerId) }
    if (!drag.moved) return
    home.until = 0
    const u = (2 * Math.tan((camera.fov * Math.PI) / 360) * look.dist) / high, c = Math.cos(look.yaw), s = Math.sin(look.yaw), lim = bounds(goal).r * 0.7
    look.panX = clamp(drag.panX - (dx * c + dy * 1.6 * s) * u, -lim, lim)
    look.panZ = clamp(drag.panZ + (dx * s - dy * 1.6 * c) * u, -lim, lim)
    frameCamera()
  }
  const up = (e: PointerEvent) => {
    if (drag && !drag.moved) { const t = tileAt(e); if (t) pick?.(t.x, t.y) }
    drag = null
  }
  const leave = () => { picker.visible = false }
  const wheel = (e: WheelEvent) => {
    e.preventDefault()
    home.until = 0
    look.zoom = clamp(look.zoom * Math.exp(-e.deltaY * 0.0012), 0.75, 3.2)
    if (look.zoom <= 1) look.panX = look.panZ = 0
    frameCamera()
  }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', leave)
  canvas.addEventListener('pointerleave', leave)
  canvas.addEventListener('wheel', wheel, { passive: false })

  const visible = () => {
    cancelAnimationFrame(raf)
    if (!document.hidden && !dead) { last = performance.now(); raf = requestAnimationFrame(draw) }
  }
  document.addEventListener('visibilitychange', visible)
  setQuality('high')
  visible()

  return {
    setState, visit, play, resize, setAway(ids) { gone = new Set(ids) }, setQuality, lightUp, setGuest, setPurse: reward.setPurse, setCoin: reward.setCoin, onLand: reward.onLand,
    focus(x, y) { const b = bounds(goal); look.panX = x - b.x; look.panZ = y - b.z; look.zoom = Math.max(look.zoom, 1.7); frameCamera() },
    onPick(cb) { pick = cb },
    setInsets(i) { insets = { ...insets, ...i }; frameCamera() },
    celebrate() {
      const now = performance.now()
      for (const r of robots.values()) {
        r.do('cheer', now, 1900)
        if (!calm) bits.burst(Math.floor(130 / robots.size), new THREE.Vector3(r.root.position.x, 1.8, r.root.position.z), { colors: ['#FFC82E', '#EE5B3B', '#8FE5CC', '#F3F6E9'], speed: 5, up: 8.5, size: 0.17, life: 2.4, g: 5.5, flat: true })
      }
    },
    read(id) {
      const r = id === undefined ? [...robots.values()][0] : robots.get(id)
      r?.do('read', performance.now(), 4200)
    },
    anchor(id) {
      const r = robots.get(id)
      if (!r) return null
      const p = r.root.position.clone().setY(1.75)
      const gap = (0.95 * high) / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.distanceTo(p))
      p.project(camera)
      return { x: ((p.x + 1) / 2) * wide, y: ((1 - p.y) / 2) * high, gap }
    },
    stats: () => ({ fps: meter.ms ? Math.round(1000 / meter.ms) : null, frameMs: +meter.work.toFixed(1), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, pixelRatio: ratio }),
    dispose() {
      dead = true
      reward.dispose()
      corner.remove()
      cancelAnimationFrame(raf)
      watch.disconnect()
      document.removeEventListener('visibilitychange', visible)
      calmQuery.removeEventListener('change', onCalm)
      motionWatch.disconnect()
      robots.forEach((r) => r.dispose())
      scene.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points) { o.geometry.dispose(); for (const m of [o.material].flat()) m.dispose() } })
      renderer.dispose()
      canvas.remove()
    }
  }
}
