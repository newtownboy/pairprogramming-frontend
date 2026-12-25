// 갈림길 섬의 움직이는 것: 튀어나오는 조개, 해류를 타는 뗏목, 꾸미기, 종탑이 울리는 장면.
import * as THREE from 'three'
import { clamp, hash, mix, smooth } from './geo.ts'
import { SEA, bounds, heightAt, inland, type Span } from './land.ts'
import { model } from './models.ts'
import { LANE } from './town-land.ts'

/** 해류의 칸 수. 뗏목이 섬을 도는 빠르기를 정합니다. */
const STEPS = 23
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3()
type Ride = { step: number; from: number; t: number; ms: number; lane: number; side: number; raft: THREE.Mesh }
type Friend = { root: THREE.Object3D }

export class TownShow {
  readonly group = new THREE.Group()
  /** 종탑의 자리. 없으면 null */
  tower: { x: number; y: number; z: number } | null = null
  private readonly solid: THREE.Material
  private readonly glow: THREE.Material
  private s: Span = { w: 9, h: 7 }
  private decor: THREE.Object3D[] = []
  private moored: THREE.Mesh | null = null
  private spin: THREE.Object3D | null = null
  private bell: THREE.Object3D | null = null
  private readonly rides = new Map<number, Ride>()
  private shells: { mesh: THREE.InstancedMesh; list: { x: number; y: number; z: number; vx: number; vz: number; up: number; t: number }[] } | null = null
  private lamps: { mesh: THREE.InstancedMesh; from: [number, number, number][] } | null = null
  private readonly lampMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  private readonly waveMaterial = new THREE.MeshBasicMaterial({ color: '#FFE2A0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  private waves: THREE.Mesh[] = []
  /** 종이 울리기 시작한 때 */
  private rung = -1e9

  constructor(solid: THREE.Material, glow: THREE.Material) { this.solid = solid; this.glow = glow }

  clear() {
    const drop = (o: THREE.Object3D) => { o.removeFromParent(); o.traverse((each) => { if (each instanceof THREE.Mesh) each.geometry.dispose() }) }
    for (const o of this.decor.splice(0)) drop(o)
    for (const r of this.rides.values()) drop(r.raft)
    this.rides.clear()
    if (this.shells) drop(this.shells.mesh)
    if (this.lamps) drop(this.lamps.mesh)
    this.shells = this.lamps = this.moored = this.spin = this.bell = this.tower = null
    this.waves = []
    this.rung = -1e9
  }

  private add(name: string, x: number, y: number, z: number, turn = 0, size = 1, material = this.solid) {
    const mesh = new THREE.Mesh(model(name), material)
    mesh.castShadow = material === this.solid
    mesh.receiveShadow = true
    mesh.position.set(x, y, z); mesh.rotation.y = turn; mesh.scale.setScalar(size)
    this.group.add(mesh)
    this.decor.push(mesh)
    return mesh
  }

  /** 산 꾸미기를 놓습니다. 나무와 꽃이 비켜설 자리를 돌려줍니다. */
  place(s: Span, has: (id: string) => boolean): { x: number; z: number; r: number }[] {
    this.s = s
    for (const o of this.decor.splice(0)) { o.removeFromParent(); o.traverse((each) => { if (each instanceof THREE.Mesh) each.geometry.dispose() }) }
    this.moored = this.spin = this.bell = this.tower = null
    const taken: { x: number; z: number; r: number }[] = [], ground = (x: number, z: number) => heightAt(x, z, s)
    const stand = (x: number, z: number, r: number) => { taken.push({ x, z, r }); return ground(x, z) }
    if (has('postbox')) this.add('postbox', 1.35, stand(1.35, -1.15, 0.6), -1.15, 0.25, 0.95)
    if (has('vane')) { const x = -1.5, z = 1.75, y = stand(x, z, 0.7); this.add('vane', x, y, z, 0.3, 0.9); this.spin = this.add('vane_spin', x, y + 1.98, z, 0, 1.05) }
    if (has('flowerbridge')) {
      // 동쪽 절벽 끝에서 작은 돌섬으로
      const z = s.h * 0.3
      let x = s.w - 0.4
      while (x < s.w + 9 && inland(x, z, s) > 0.75) x += 0.1
      taken.push({ x: x - 0.2, z, r: 1 })
      this.add('bridge', x - 0.15, ground(x - 0.3, z) - 0.02, z, Math.PI / 2)
    }
    if (has('raft')) this.moored = this.add('raft', -3.9, SEA + 0.08, 1.25, Math.PI / 2 + 0.1, 0.95)
    if (has('belltower')) {
      const x = Math.round(s.w * 0.55) - 0.5, z = -1.75, y = stand(x, z, 1.25)
      this.tower = { x, y, z }
      this.add('belltower', x, y, z, 0.35, 0.95)
      this.add('belltower_glow', x, y, z, 0.35, 0.95, this.glow)
      this.bell = this.add('bell', x, y + 3.02, z, 0.35, 0.95)
    }
    return taken
  }

  /** 집에 소포를 건네면 조개가 튀어나옵니다. */
  pay(x: number, y: number, z: number, amount: number) {
    if (!this.shells) {
      const mesh = new THREE.InstancedMesh(model('shell'), this.solid, 24)
      mesh.frustumCulled = false
      mesh.castShadow = true
      for (let i = 0; i < 24; i++) mesh.setMatrixAt(i, M.makeScale(0, 0, 0))
      this.group.add(mesh)
      this.shells = { mesh, list: [] }
    }
    const { list } = this.shells, n = Math.min(24 - list.length, clamp(Math.round(amount / 22), 2, 6))
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.3; list.push({ x, y, z, vx: Math.sin(a) * 0.8, vz: Math.cos(a) * 0.8, up: 2.6 + Math.random() * 0.8, t: -i * 0.06 }) }
  }

  /** 뗏목이 한 칸 떠내려갑니다. */
  drift(id: number, lane: number, amount: number, ms: number, now: number, calm: boolean) {
    let r = this.rides.get(id)
    if (!r || r.step >= STEPS) {
      if (r) { r.raft.removeFromParent(); r.raft.geometry.dispose() }
      const raft = new THREE.Mesh(model('raft'), this.solid)
      raft.castShadow = raft.receiveShadow = true
      this.group.add(raft)
      this.rides.set(id, (r = { step: 0, from: lane, t: now, ms, lane, side: lane, raft }))
    }
    r.from = r.side; r.lane = lane; r.step++; r.t = now; r.ms = ms
    if (amount && !calm) this.pay(r.raft.position.x, SEA + 0.9, r.raft.position.z, amount)
  }

  /** 섬 둘레 바다의 물길. t는 0(부두)에서 1까지, side는 물길 번호 */
  private course(t: number, side: number, out: THREE.Vector3) {
    // 부두가 있는 서쪽에서, 화면에 늘 보이는 북쪽 바다를 지나 동쪽으로. 0번 물길이 가장 바깥(화면 위)입니다.
    const b = bounds(this.s), a = mix(-1.75, -4.2, t), c = Math.sin(a), k = Math.cos(a), far = 1.1 + clamp((b.hx - 6) * 0.3, 0, 1.7) + (6 - side) * 0.3, p = 0.62
    return out.set(b.x + Math.sign(c) * Math.abs(c) ** p * (b.hx + far), SEA + 0.1, b.z + Math.sign(k) * Math.abs(k) ** p * (b.hz + far))
  }

  /** 종을 울립니다. */
  ring(now: number, homes: [number, number, number][]) {
    this.rung = now
    if (this.lamps) { this.lamps.mesh.removeFromParent(); this.lamps.mesh.geometry.dispose() }
    const from = [...homes, ...homes, ...homes].map(([x, y, z], i): [number, number, number] => [x + (hash(i, 1, 140) - 0.5) * 0.8, y, z + (hash(i, 2, 140) - 0.5) * 0.8])
    // 속불은 밝고 위로 갈수록 붉은 종이 등
    const shape = model('lantern').clone(), p = shape.getAttribute('position'), low = new THREE.Color('#FFF0AE'), high = new THREE.Color('#E8703A'), c = new THREE.Color()
    shape.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => c.lerpColors(low, high, smooth(0.08, 0.36, p.getY(i))).toArray()).flat(), 3))
    const mesh = new THREE.InstancedMesh(shape, this.lampMaterial, Math.max(1, from.length))
    mesh.frustumCulled = false
    for (let i = 0; i < from.length; i++) mesh.setMatrixAt(i, M.makeScale(0, 0, 0))
    this.group.add(mesh)
    this.lamps = { mesh, from }
    if (!this.waves.length && this.tower) for (let i = 0; i < 4; i++) {
      const wave = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 72).rotateX(-Math.PI / 2), this.waveMaterial.clone())
      this.group.add(wave)
      this.waves.push(wave)
    }
  }

  /** 해류를 타는 친구는 뗏목 위로 옮깁니다. gone은 부두를 떠난 친구 */
  update(now: number, dt: number, calm: boolean, gone: Set<number>, friends: Map<number, Friend>) {
    const sec = calm ? 0 : now / 1000
    if (this.moored) { this.moored.visible = !this.rides.size; this.moored.position.y = SEA + 0.08 + Math.sin(sec * 1.4) * 0.03; this.moored.rotation.z = Math.sin(sec * 1.1) * 0.03 }
    if (this.spin) this.spin.rotation.y = 0.7 + Math.sin(sec * 0.35) * 0.7 + Math.sin(sec * 1.7) * 0.12
    for (const [id, r] of this.rides) {
      if (!gone.has(id) && now - r.t > 1500 || r.step >= STEPS && !gone.has(id)) { r.raft.removeFromParent(); r.raft.geometry.dispose(); this.rides.delete(id); continue }
      const k = clamp((now - r.t) / r.ms), t = (r.step - 1 + k) / STEPS
      r.side = mix(r.from, r.lane, smooth(0, 1, k))
      this.course(t, r.side, V); const { x, z } = V, y = V.y + Math.sin(sec * 2.3 + id) * 0.05
      this.course(t + 0.02, r.side, V)
      const turn = Math.atan2(V.x - x, V.z - z), lean = (r.lane - r.from) * (1 - Math.abs(k * 2 - 1)) * 0.14
      r.raft.position.set(x, y, z)
      r.raft.rotation.set(Math.sin(sec * 1.9 + id) * 0.04, turn + Math.PI, lean)
      const f = friends.get(id)
      if (f) { f.root.visible = true; f.root.position.set(x, y + 0.06, z); f.root.rotation.y = turn - 0.5 }
    }
    if (this.shells?.list.length || this.shells?.mesh.count) {
      const { mesh, list } = this.shells
      for (let i = list.length - 1; i >= 0; i--) if ((list[i].t += dt) > 0.95) list.splice(i, 1)
      list.forEach((c, i) => {
        const t = Math.max(c.t, 0), size = c.t < 0 ? 0 : 1.9 * smooth(0, 0.12, t) * (1 - smooth(0.7, 0.95, t))
        mesh.setMatrixAt(i, M.compose(V.set(c.x + c.vx * t, c.y + c.up * t - 3.4 * t * t, c.z + c.vz * t), Q.setFromEuler(E.set(0.3, 0.6 + t * 7, 0)), S.setScalar(size)))
      })
      mesh.count = list.length
      mesh.instanceMatrix.needsUpdate = true
    }
    const age = (now - this.rung) / 1000
    if (this.bell) {
      // 울릴 때는 크게, 그 뒤로는 바람에 조금
      const swing = calm ? 0 : age < 9 ? Math.sin(age * 4.2) * 0.62 * (1 - smooth(5, 9, age)) * smooth(0, 0.8, age) : Math.sin(sec * 0.9) * 0.03
      this.bell.rotation.set(0, 0.35, swing, 'YXZ')
    }
    this.waves.forEach((w, i) => {
      const t = (age - 1.4 - i * 1.5) / 2.6
      w.visible = !calm && t > 0 && t < 1 && !!this.tower
      if (!w.visible) return
      w.position.set(this.tower!.x, this.tower!.y + 2.7, this.tower!.z)
      w.scale.setScalar(1 + (1 - (1 - t) ** 2) * bounds(this.s).r * 1.25)
      ;(w.material as THREE.MeshBasicMaterial).opacity = 0.4 * (1 - t) ** 1.5
    })
    if (this.lamps) {
      const { mesh, from } = this.lamps
      if (age > 15 || calm) { mesh.removeFromParent(); mesh.geometry.dispose(); this.lamps = null; return }
      from.forEach(([x, y, z], i) => {
        // 가까운 집부터 등불이 떠올라 북동쪽 바다로 흘러갑니다.
        const t = age - 2 - Math.hypot(x - (this.tower?.x ?? 0), z - (this.tower?.z ?? 0)) * 0.13 - hash(i, 3, 140) * 3.2, up = Math.max(t, 0)
        const size = t <= 0 ? 0 : (0.75 + hash(i, 4, 140) * 0.35) * smooth(0, 0.6, t) * (1 - smooth(8.5, 12, t))
        M.compose(V.set(x + up * 0.22 + Math.sin(up * 0.9 + i) * 0.25, y + LANE + up * 0.55, z - up * 0.3), Q.setFromEuler(E.set(0, i, Math.sin(up * 1.3 + i) * 0.1)), S.setScalar(size))
        mesh.setMatrixAt(i, M)
      })
      mesh.instanceMatrix.needsUpdate = true
    }
  }
}
