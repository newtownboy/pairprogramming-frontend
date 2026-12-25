// 섬 친구들. 모델과 뼈대는 art/tori에서 만들고, 움직임은 여기서 뼈를 돌려 만듭니다.
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { bytes } from '../again.ts'
import { Kit, ball, clamp, hash, mix, pop, smooth, tube } from './geo.ts'
import type { Direction } from '../shared/island.ts'
import tori from './tori.glb?url'
import bori from './bori.glb?url'
import nari from './nari.glb?url'

const loader = new GLTFLoader()
// 게임 페이지의 보안 설정(connect-src)은 blob: 주소를 막습니다. 허용된 <img>로 텍스처를 읽습니다.
// 그림을 미리 다 풀어 두면, 섬에 처음 나올 때 화면이 멈칫하지 않습니다.
const pictures = {
  load(url: string, done: (t: THREE.Texture) => void, _: unknown, fail: (e: unknown) => void) {
    const img = new Image()
    // 창이 가려져 있으면 크롬은 decode()를 보일 때까지 끝내지 않습니다. 그림을 다 읽었으면 조금만 기다리고 넘어갑니다.
    const read = new Promise((yes, no) => { img.onload = yes; img.onerror = no })
    img.src = url
    read.then(() => Promise.race([img.decode(), new Promise((done) => setTimeout(done, 300))])).then(() => createImageBitmap(img, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then((bitmap) => {
      const t = new THREE.Texture(bitmap)
      t.flipY = false
      t.needsUpdate = true
      done(t)
    }).catch(fail)
  }
}
loader.register((parser) => { parser.textureLoader = pictures as unknown as THREE.TextureLoader; return { name: 'image-tag' } })
/** 토리 해달, 보리 하늘다람쥐, 나리 레서판다. 뼈대가 같아 움직임을 함께 씁니다. */
const read = async (url: string) => (await loader.parseAsync(await bytes(url), '')).scene
const MODELS: (THREE.Group | null)[] = [await read(tori), null, null]
// 나중에 오는 친구들은 첫 화면이 뜬 뒤에 읽습니다. 끝내 못 읽으면 토리 모습으로 옵니다.
void (async () => {
  for (const [i, url] of [bori, nari].entries()) MODELS[i + 1] = await read(url).catch(() => MODELS[0])
})()
/** 모델을 다 읽어 섬에 나올 수 있는지 */
export const isReady = (nth: number) => MODELS[nth % MODELS.length] !== null

type Act = 'idle' | 'move' | 'plant' | 'harvest' | 'fail'
const TURN: Record<Direction, number> = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 }

/** 머리 위 느낌표 */
function markShape() {
  return new Kit().add(tube(0.085, 0.045, 0.3, 8), '#EE5B3B', { at: [0, 0.27, 0], top: '#FF8262' }).add(ball(0.065, 8, 6), '#EE5B3B', {}).done()
}
/** 조는 숨소리 */
function snoreShape() {
  const z = new Kit()
  for (const [size, x, y] of [[1, 0, 0], [0.7, 0.2, 0.24]]) z.add(new THREE.BoxGeometry(0.17, 0.035, 0.03), '#F3F6E9', { at: [x, y + 0.08 * size, 0], size }).add(new THREE.BoxGeometry(0.17, 0.035, 0.03), '#F3F6E9', { at: [x, y - 0.08 * size, 0], size }).add(new THREE.BoxGeometry(0.2, 0.035, 0.03), '#F3F6E9', { at: [x, y, 0], size, turn: [0, 0, 0.8] })
  return z.done()
}
/** 발밑 고리 */
function ringMesh() {
  return new THREE.Mesh(new THREE.RingGeometry(0.4, 0.5, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#FFF1B0', transparent: true, opacity: 0.95, depthWrite: false }))
}

/** 표정 칸: [가로, 세로] */
const FACES = { calm: [0, 0], happy: [1, 0], focus: [0, 1], wow: [1, 1], ouch: [0, 2], sleep: [1, 2] } as const
type Face = keyof typeof FACES
/** 팔 자세: 팔꿈치, 손목, 손끝 자리(왼팔 기준. x 바깥, y 위, z 앞) */
type Arm = readonly number[]
const HUG: Arm = [0.88, 1.14, 0.52, 0.56, 0.9, 0.93, 0.36, 0.8, 1.13]
const SIDE: Arm = [0.93, 1.12, 0.05, 1.15, 0.92, 0.08, 1.36, 0.73, 0.1]
const UP: Arm = [1.02, 1.5, 0.2, 1.42, 1.88, 0.3, 1.6, 2.12, 0.34]
const DOWN: Arm = [0.8, 0.98, 0.62, 0.6, 0.6, 1.02, 0.5, 0.38, 1.2]
const CHEEK: Arm = [1.14, 1.42, 0.68, 1.2, 1.9, 1.06, 0.98, 2.16, 1.16]
const RAISE: Arm = [0.9, 1.12, 0.62, 0.62, 1.02, 1.12, 0.4, 0.98, 1.34]
const BELLY: Arm = [0.98, 1.1, 0.4, 0.7, 0.86, 0.84, 0.42, 0.78, 1.0]
const blend = (a: Arm, b: Arm, t: number) => a.map((v, i) => mix(v, b[i], t))

const SIZE = 0.55
/** 머리에 인 소포의 높이(모델 기준) */
const BOX = 3.75
const Y = new THREE.Vector3(0, 1, 0)
interface Joint { bone: THREE.Bone; at: THREE.Vector3; turn: THREE.Quaternion; local: THREE.Vector3; up: THREE.Quaternion }

export class Tori {
  readonly root = new THREE.Group()
  private readonly lean = new THREE.Group()
  private readonly joints: Record<string, Joint> = {}
  private readonly near: THREE.Object3D[] = []
  private readonly far: THREE.Object3D[] = []
  private readonly face: THREE.Texture
  private readonly mark: THREE.Mesh
  private readonly snore: THREE.Mesh
  private readonly paper: THREE.Mesh
  private readonly ring = ringMesh()
  private readonly own: { dispose(): void }[] = []
  private act: Act | 'read' = 'idle'
  private start = 0
  private length = 1
  private rest = performance.now()
  private from = new THREE.Vector2()
  private to = new THREE.Vector2()
  private yaw = 0
  private aim = 0
  private gaze = 0
  private swing = 0
  private joy = { from: 0, until: 0 }
  /** 병이 있는 곳. 0 품, 1 등 */
  private carry = 0
  /** 누운 정도 */
  private lie = 0
  private wag = 0
  private readonly nth: number
  private readonly box: THREE.Mesh
  /** 들고 있는 소포의 수 */
  load = 0
  private held = 0

  constructor(solid: THREE.MeshLambertMaterial, glow: THREE.Material, nth = 0) {
    this.nth = nth
    const body = clone(MODELS[nth % MODELS.length]!)
    const meshes: THREE.SkinnedMesh[] = []
    body.traverse((o) => { if (o instanceof THREE.SkinnedMesh) meshes.push(o) })
    const skeleton = meshes[0].skeleton
    skeleton.bones.forEach((bone, i) => {
      const at = new THREE.Vector3(), turn = new THREE.Quaternion()
      skeleton.boneInverses[i].clone().invert().decompose(at, turn, new THREE.Vector3())
      this.joints[bone.name] = { bone, at, turn, local: at, up: turn }
    })
    for (const j of Object.values(this.joints)) {
      const p = this.joints[j.bone.parent?.name ?? '']
      j.up = p ? p.turn.clone().invert() : new THREE.Quaternion()
      j.local = p ? j.at.clone().sub(p.at).applyQuaternion(j.up) : j.at.clone()
    }
    const lambert = (map: THREE.Texture, more: THREE.MeshLambertMaterialParameters = {}) => {
      const m = new THREE.MeshLambertMaterial({ map, ...more })
      // 섬과 같은 구름 그늘을 받습니다.
      m.onBeforeCompile = (s, renderer) => {
        solid.onBeforeCompile(s, renderer)
        // 밤에만: 위쪽 가장자리에 달빛 테두리, 보는 쪽에 푸른 빛을 조금. 낮의 색은 그대로입니다.
        s.fragmentShader = 'uniform float uSunny;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
          float night = 1. - uSunny;
          vec3 eye = normalize(vViewPosition);
          float edge = pow(1. - clamp(dot(normal, eye), 0., 1.), 2.2) * smoothstep(-.35, .75, normal.y);
          outgoingLight += night * (diffuseColor.rgb * vec3(.30, .36, .50) * (.35 + .65 * clamp(dot(normal, normalize(vec3(-.35, .55, .75))), 0., 1.)) + vec3(.36, .55, .78) * edge * .62);
          #include <opaque_fragment>`)
      }
      this.own.push(m)
      return m
    }
    const picture = (name: string) => (meshes.find((m) => m.name === name)!.material as THREE.MeshStandardMaterial).map!
    const skin = lambert(picture('tori'))
    // 표정은 토리마다 다르니 텍스처 자리를 따로 둡니다. 그림 자체는 함께 씁니다.
    this.face = picture('face').clone()
    this.own.push(this.face)
    const mask = lambert(this.face, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
    // 짙은 윤곽선: 법선 쪽으로 조금 부푼 뒷면
    const edge = new THREE.MeshBasicMaterial({ color: '#2B1A14', side: THREE.BackSide })
    edge.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normal * .03;') }
    this.own.push(edge)
    for (const m of meshes) {
      m.frustumCulled = false
      m.material = m.name === 'face' ? mask : skin
      m.castShadow = m.name !== 'face'
      if (m.name === 'tori') this.near.push(m)
      if (m.name === 'tori-far') this.far.push(m)
      if (m.name === 'tori-far') {
        const line = new THREE.SkinnedMesh(m.geometry, edge)
        line.bind(m.skeleton, m.bindMatrix)
        line.frustumCulled = false
        m.parent!.add(line)
      }
    }
    body.scale.setScalar(SIZE)
    const sheet = new Kit().add(new THREE.BoxGeometry(0.62, 0.78, 0.03), '#F6E9C8', { top: '#FFFDF4' })
    for (const [x, y, w] of [[-0.08, 0.22, 0.3], [0.04, 0.08, 0.36], [0.02, -0.06, 0.32], [-0.1, -0.2, 0.24]]) for (const z of [-0.018, 0.018]) sheet.add(new THREE.BoxGeometry(w, 0.055, 0.01), '#2F8F88', { at: [x, y, z] })
    this.paper = new THREE.Mesh(sheet.done(), solid)
    this.paper.castShadow = true
    this.paper.visible = false
    body.add(this.paper)
    // 머리에 이는 소포. 어느 쪽으로 걸어도 보입니다.
    // 가방에 여럿 담으면 셋까지 쌓아 보입니다. 같은 모양 셋을 이어 두고 든 만큼만 그립니다.
    const stack = new Kit()
    for (const [y, turn, size] of [[0, 0.04, 1], [0.72, -0.2, 0.86], [1.34, 0.24, 0.74]]) {
      const c = Math.cos(turn), s = Math.sin(turn), put = (w: number, h: number, d: number, color: string, top: string, x = 0, up = 0, z = 0) =>
        stack.add(new THREE.BoxGeometry(w, h, d), color, { at: [(x * c + z * s) * size, y + up * size, (z * c - x * s) * size], turn: [0, turn, 0], size, top })
      put(1.15, 0.74, 0.95, '#B9783F', '#E2A765'); put(0.2, 0.78, 0.99, '#EE5B3B', '#FF8262'); put(1.19, 0.78, 0.18, '#EE5B3B', '#FF8262')
      // 매듭과 주소 쪽지
      put(0.34, 0.12, 0.16, '#EE5B3B', '#FF9A7E', 0, 0.43, 0); put(0.34, 0.26, 0.02, '#F3F6E9', '#FFFDF2', 0.33, 0.12, 0.49)
    }
    this.box = new THREE.Mesh(stack.done(), solid)
    this.box.castShadow = true
    this.box.visible = false
    body.add(this.box)
    this.mark = new THREE.Mesh(markShape(), glow)
    this.snore = new THREE.Mesh(snoreShape(), glow)
    for (const m of [this.mark, this.snore]) { m.visible = false; m.scale.setScalar(1.65) }
    this.own.push(this.paper.geometry, this.box.geometry, this.mark.geometry, this.snore.geometry, this.ring.geometry, this.ring.material as THREE.Material)
    this.ring.scale.setScalar(1.65)
    this.lean.add(body)
    this.root.add(this.lean, this.mark, this.snore, this.ring)
  }

  place(x: number, y: number, dir: Direction, instant: boolean) {
    this.aim = TURN[dir]
    if (instant) { this.from.set(x, y); this.to.set(x, y); this.yaw = this.aim }
    else if (this.act !== 'move' && Math.hypot(this.to.x - x, this.to.y - y) > 0.01) this.do('move', performance.now(), 160, x, y)
  }

  do(act: Act | 'cheer' | 'read', now: number, ms: number, x?: number, y?: number) {
    // 기뻐하는 동안에도 일은 계속합니다. 몸짓만 위에 얹습니다.
    if (act === 'cheer') { this.rest = now; this.joy = { from: now, until: now + ms }; return }
    // 쪽지는 쉬고 있을 때만 읽습니다.
    if (act === 'read' && this.act !== 'idle') return
    if (act === 'move' && x !== undefined && y !== undefined) {
      const far = Math.hypot(x - this.root.position.x, y - this.root.position.z) > 2.5
      this.from.set(this.root.position.x, this.root.position.z)
      if (far) this.from.set(x, y)
      this.to.set(x, y)
      const dx = this.to.x - this.from.x, dy = this.to.y - this.from.y
      if (Math.abs(dx) + Math.abs(dy) > 0.05) this.aim = Math.atan2(dx, dy)
      this.swing++
    }
    this.act = act
    this.rest = now
    this.start = now
    this.length = Math.max(60, ms)
  }

  get where() { return this.to }

  /** 뼈를 기본 모습에서 돌리고 옮깁니다. 축은 모델 기준(x 옆, y 위, z 앞)입니다. */
  private bend(name: string, x: number, y = 0, z = 0, move?: [number, number, number]) {
    const j = this.joints[name]
    j.bone.quaternion.setFromEuler(E.set(x, y, z, 'YXZ')).multiply(j.turn).premultiply(j.up)
    j.bone.position.copy(j.local)
    if (move) j.bone.position.add(V.set(...move).applyQuaternion(j.up))
  }
  /** 가슴에 붙은 뼈를 a에서 b 쪽으로 놓습니다. */
  private point(name: string, a: THREE.Vector3, b: THREE.Vector3, long = 0) {
    const j = this.joints[name], chest = this.joints.chest
    V.copy(Y).applyQuaternion(j.turn)
    W.copy(b).sub(a)
    const span = W.length()
    j.bone.quaternion.setFromUnitVectors(V, W.normalize()).multiply(j.turn).premultiply(Q.copy(chest.turn).invert())
    j.bone.position.copy(a).sub(chest.at).applyQuaternion(Q)
    j.bone.scale.set(1, long ? span / long : 1, 1)
  }
  private arm(side: number, p: Arm) {
    const k = side > 0 ? 'L' : 'R', s = A.set(side * 0.55, 1.42, 0.07)
    const [e, w, t] = [0, 3, 6].map((i) => P[i / 3].set(side * p[i], p[i + 1], p[i + 2]))
    this.point(`arm${k}`, s, e, 0.49); this.point(`fore${k}`, e, w, 0.3); this.point(`hand${k}`, w, t)
  }

  update(now: number, dt: number, calm: boolean, small = false) {
    const t = clamp((now - this.start) / this.length), s = now / 1000
    const k = this.act === 'move' ? t : 1, e = k * k * (3 - 2 * k)
    const x = mix(this.from.x, this.to.x, mix(k, e, 0.45)), z = mix(this.from.y, this.to.y, mix(k, e, 0.45))
    const ease = (speed: number) => (calm ? 1 : 1 - Math.exp(-dt * speed))
    const quiet = (now - this.rest) / 1000, joy = now < this.joy.until, idle = this.act === 'idle' && !joy
    const asleep = idle && !calm && quiet > 24
    this.lie += ((asleep ? 1 : 0) - this.lie) * ease(asleep ? 3 : 12)
    if (this.lie < 0.002) this.lie = 0
    const busy = this.act === 'plant' || this.act === 'harvest' || this.act === 'fail' || joy || (this.act === 'move' && quiet < 1) || this.load > 0
    // 일할 때는 병을 등에 메고, 한숨 돌리면 다시 품에 안습니다.
    if (busy || quiet > 1.4 || this.act === 'read') this.carry += ((busy ? 1 : 0) - this.carry) * ease(busy ? 22 : 7)
    // 얼굴이 보이도록 몸을 화면 쪽으로 조금 틉니다. 잘 때는 발이 화면 쪽으로 옵니다.
    const toCamera = Math.atan2(Math.sin(0.61 - this.aim), Math.cos(0.61 - this.aim))
    let turn = this.aim + this.gaze * 0.12 + (asleep || this.act === 'read' ? toCamera : Math.abs(toCamera) < 2.4 ? toCamera * (idle && quiet > 0.8 ? 0.78 : 0.5) : 0) - this.yaw
    turn = Math.atan2(Math.sin(turn), Math.cos(turn))
    this.yaw += turn * ease(16)

    let y = 0, tall = 1, tilt = 0, roll = 0, shake = 0, gaze = 0, face: Face = 'calm'
    let nod = -0.3, look = 0, tip = 0, chest = 0
    let left: Arm = blend(HUG, SIDE, this.carry), right = left
    const foot = [[0, 0], [0, 0]]
    let note = 0, cork = 0, tail = Math.sin(s * 1.7) * 0.12
    this.mark.visible = this.snore.visible = false
    if (calm) {
      face = this.act === 'fail' ? 'ouch' : joy ? 'happy' : this.act === 'read' ? 'focus' : 'calm'
      this.mark.visible = this.act === 'fail'
      this.mark.scale.setScalar(1.65)
      if (this.act === 'plant') left = right = DOWN
      if (this.act === 'harvest') left = right = UP
      if (joy) left = right = CHEEK
      if (this.act === 'read') { note = 1; cork = 1; nod = 0 }
      tail = 0
    } else if (this.act === 'move') {
      // 뒤뚱뒤뚱: 한 칸에 한 발씩, 몸이 디딘 발 쪽으로 기웁니다.
      const h = Math.sin(Math.PI * k), side = this.swing % 2 ? 1 : -1
      y = h * 0.09
      tall = 1 + h * 0.05 - smooth(0.8, 1, k) * 0.07 - (1 - smooth(0, 0.2, k)) * 0.07
      roll = h * 0.17 * side; tilt = h * 0.08
      tip = -h * 0.08 * side; look = h * 0.12 * side
      foot[side > 0 ? 1 : 0] = [h * 0.26, h * 0.34]
      foot[side > 0 ? 0 : 1] = [0, -h * 0.18]
      const reach = h * 0.4 * side * this.carry
      left = left.map((v, i) => (i % 3 === 2 ? v + reach * ((i + 1) / 9) : v))
      right = right.map((v, i) => (i % 3 === 2 ? v - reach * ((i + 1) / 9) : v))
      tail = -0.45 * h * side
    } else if (this.act === 'plant') {
      const d = Math.sin(Math.PI * t), pat = Math.sin(t * Math.PI * 6) * d
      tall = 1 - d * 0.13; tilt = d * 0.16; chest = d * 0.3; nod = -0.3 - d * 0.12
      left = blend(left, DOWN, smooth(0, 0.8, d)).map((v, i) => (i === 7 ? v + pat * 0.16 : v))
      right = blend(right, DOWN, smooth(0, 0.8, d)).map((v, i) => (i === 7 ? v - pat * 0.16 : v))
      face = t < 0.7 ? 'focus' : 'happy'
      tail = pat * 0.3
    } else if (this.act === 'harvest') {
      const dig = Math.sin(Math.PI * clamp(t / 0.4)), up = Math.sin(Math.PI * clamp((t - 0.32) / 0.68))
      tall = 1 - dig * 0.13 + up * 0.09; chest = dig * 0.3 - up * 0.08; tilt = dig * 0.14
      y = up * 0.34; nod = -0.3 - up * 0.1
      left = right = blend(blend(left, DOWN, smooth(0, 0.7, dig)), UP, smooth(0, 0.6, up))
      foot[0] = foot[1] = [0, -up * 0.16]
      face = t > 0.35 ? 'happy' : 'focus'
      tail = Math.sin(t * 20) * 0.3 * up
    } else if (this.act === 'fail') {
      const w = 1 - t
      shake = Math.sin(t * 34) * 0.05 * w
      look = Math.sin(t * 26) * 0.3 * w
      tilt = -0.14 * Math.sin(Math.PI * clamp(t * 1.6)); tall = 1 - 0.08 * w
      left = right = blend(left, CHEEK, smooth(0, 0.12, t) * smooth(0, 0.25, w))
      face = 'ouch'
      this.mark.visible = true
      this.mark.scale.setScalar(1.65 * pop(t * 4) * (1 - smooth(0.88, 1, t)))
    } else if (this.act === 'read') {
      // 마개를 열고, 쪽지를 펴서 읽고, 고개를 끄덕입니다.
      const open = smooth(0, 0.14, t) * (1 - smooth(0.88, 1, t))
      cork = open; note = pop(clamp((t - 0.12) / 0.14)) * (1 - smooth(0.82, 0.92, t))
      left = right = blend(left, RAISE, open)
      const eyes = Math.sin(clamp((t - 0.28) / 0.44) * Math.PI * 4) * smooth(0.26, 0.32, t) * (1 - smooth(0.66, 0.72, t))
      look = eyes * 0.16
      nod = mix(-0.3, -0.06, open) + (t > 0.72 ? Math.sin(((t - 0.72) / 0.28) * Math.PI * 4) * 0.09 : 0)
      face = t < 0.12 ? 'wow' : t < 0.72 ? 'focus' : 'happy'
      tail = t > 0.72 ? Math.sin(s * 16) * 0.35 : 0
    } else {
      tall = 1 + Math.sin(s * 2.6) * 0.014
      if (this.lie > 0) {
        face = 'sleep'
        nod = mix(-0.3, 0.12, this.lie)
        left = right = blend(left, BELLY, this.lie)
      } else if (quiet > 1.2) {
        // 2.6초마다 볼 곳을 바꿉니다. 고개가 먼저 가고 몸이 조금 따라갑니다.
        const n = Math.floor(s / 2.6), pick = hash(n, Math.floor(this.to.x * 7 + this.to.y * 13))
        gaze = pick < 0.3 ? -1 : pick > 0.7 ? 1 : 0
        if (pick > 0.44 && pick < 0.56) tip = Math.sin(Math.PI * clamp((s % 2.6) / 1.6)) * 0.16
      }
    }
    this.held += ((this.load ? 1 : 0) - this.held) * ease(this.load ? 11 : 16)
    if (this.held < 0.02) this.held = 0
    if (this.act !== 'plant' && this.act !== 'fail') { left = blend(left, UP, this.held); right = blend(right, UP, this.held) }
    if (joy && !calm) {
      // 두 손을 들고 뛰다가 볼을 비빕니다.
      const j = (now - this.joy.from) / 1000, turnTo = (j + 0.05) % 2.1, jump = turnTo < 1.05, b = jump ? Math.abs(Math.sin((turnTo / 1.05) * Math.PI * 2)) : 0
      const rub = jump ? 0 : Math.sin(j * 22)
      y += b * 0.5; tall = 1 + b * 0.09 - (jump ? (1 - b) * 0.07 : 0.03); tilt = chest = 0
      left = jump ? UP.map((v, i) => (i > 5 ? v + Math.sin(j * 24) * 0.07 : v)) : CHEEK.map((v, i) => (i === 7 || i === 4 ? v + rub * 0.09 : v))
      right = jump ? left : CHEEK.map((v, i) => (i === 7 || i === 4 ? v - rub * 0.09 : v))
      if (!jump) { roll = Math.sin(j * 7) * 0.07; tip = Math.sin(j * 7) * 0.1 }
      face = 'happy'; nod = -0.34
      tail = Math.sin(j * 15) * 0.4
      this.mark.visible = false
    }
    if (face === 'calm' && !calm && (s + this.nth * 1.3) % 3.7 < 0.13) face = 'sleep'
    this.gaze += (gaze - this.gaze) * ease(6)
    this.wag += (tail - this.wag) * ease(9)
    const L = this.lie, lieBack = smooth(0, 1, L)

    const [u, v] = FACES[face]
    this.face.offset.set(u * 0.5, v * (341 / 1024))
    this.bend('root', 0)
    this.bend('hips', 0, 0, 0)
    this.bend('chest', chest, 0, roll * 0.25)
    this.bend('head', nod - chest * 0.8 + (L ? Math.sin(s * 1.5) * 0.02 * L : 0), look + this.gaze * 0.34, tip - roll * 0.5)
    this.bend('tail1', mix(0, 0.75, L), this.wag, 0)
    this.bend('tail2', mix(0, 0.3, L), this.wag * 0.9, 0)
    this.bend('footL', -foot[0][0] * 1.2 - L * 0.5, 0, 0, [0, foot[0][0], foot[0][1]])
    this.bend('footR', -foot[1][0] * 1.2 - L * 0.5, 0, 0, [0, foot[1][0], foot[1][1]])
    this.arm(1, left); this.arm(-1, right)
    // 병: 품(0) → 옆구리를 돌아 → 등(1). 누우면 배 위에 세웁니다.
    const c = clamp(this.carry), round = c * Math.PI, raise = cork * (this.act === 'read' ? 0.2 : 0)
    A.set(-Math.sin(round) * 1.25 + c * 0.1, mix(mix(0.3, 0.55, c) + raise, 0.62, L), mix(Math.cos(round) * 0.98 + raise, 0.74, L))
    B.set(mix(0, 0.42, c), mix(1, 0.08, L), mix(0, 1, L)).normalize().add(A)
    this.point('bottle', A, B)
    this.bend('cork', 0, 0, -cork * 0.5, [cork * 0.34, cork * 0.16, 0])
    this.box.visible = this.held > 0
    if (this.box.visible) {
      if (this.load) this.box.geometry.setDrawRange(0, (this.box.geometry.getAttribute('position').count / 3) * Math.min(3, this.load))
      this.box.position.set(0, BOX + (this.act === 'move' && !calm ? Math.sin(Math.PI * k) * 0.12 : 0), 0.05)
      this.box.scale.setScalar(this.held)
    }
    this.paper.visible = note > 0.02
    if (this.paper.visible) {
      this.paper.position.set(0, mix(1.05, 1.32, clamp(note)), 1.86)
      this.paper.rotation.set(-0.5, 0, Math.sin(s * 3) * 0.04)
      this.paper.scale.set(note, note, note)
    }

    // 누우면 한가운데가 칸에 오도록 발 쪽으로 옮깁니다.
    this.root.position.set(x + Math.cos(this.yaw) * shake, 0.1 + y, z - Math.sin(this.yaw) * shake)
    this.root.rotation.y = this.yaw
    this.ring.position.y = 0.09 - y
    this.ring.scale.setScalar(1.65 * (calm ? 1 : 1 + Math.sin(s * 4) * 0.05))
    this.lean.rotation.set(tilt - lieBack * 1.42, 0, roll)
    this.lean.position.set(0, lieBack * 0.56 + Math.sin(Math.PI * lieBack) * 0.12, lieBack * 0.95)
    this.lean.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall))
    if (asleep && L > 0.9) {
      const rise = (s * 0.22) % 0.5
      this.snore.visible = true
      this.snore.position.set(0.55 + Math.sin(s * 1.4) * 0.08, 1.5 + rise * 1.5, -0.6)
      this.snore.rotation.y = 0.61 - this.yaw
      this.snore.scale.setScalar(1 + rise * 1.8)
    }
    if (this.mark.visible) { this.mark.position.set(0, 2.2 + this.held * 0.75, 0); this.mark.rotation.y = 0.6 - this.yaw }
    for (const m of this.near) m.visible = !small
    for (const m of this.far) m.visible = small
    if (t >= 1 && this.act !== 'idle' && (this.act !== 'move' || now - this.start > this.length + 90)) this.act = 'idle'
  }

  dispose() { this.own.forEach((g) => g.dispose()); this.root.removeFromParent() }
}
const V = new THREE.Vector3(), W = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler()
const P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
