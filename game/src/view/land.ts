// 섬의 땅 모양과 바다. 밭의 크기만 알면 해안선, 언덕, 모래밭이 정해집니다.
import * as THREE from 'three'
import { clamp, mix, noise, smooth } from './geo.ts'
import { townColor, townFrame, townHeight, townInland, underFloor, type Layout } from './town-land.ts'

export const SEA = -1.15
const REAR = [-0.57, -0.82]

/** 밭의 크기. 넓어지는 동안에는 소수가 됩니다. */
export type Span = { w: number; h: number; /** 갈림길 섬이면 그 길 */ town?: Layout }

function frame(s: Span) {
  if (s.town) return townFrame(s)
  const { w, h } = s
  const size = Math.min(w, h)
  const margin = 2.5 + size * 0.12
  const back = 1.7 + size * 0.1
  const x0 = -margin - back, x1 = w + margin, z0 = -margin - back, z1 = h + margin
  return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2 }
}

export function bounds(s: Span) {
  const f = frame(s)
  return { x: f.cx, z: f.cz, r: Math.hypot(f.hx, f.hz), hx: f.hx, hz: f.hz }
}

/** 해안선까지 거리. 섬 안쪽이 양수입니다. */
export function inland(x: number, z: number, s: Span): number {
  if (s.town) return townInland(x, z, s)
  const f = frame(s)
  const r = Math.min(f.hx, f.hz) * 0.62
  const qx = Math.abs(x - f.cx) - f.hx + r, qz = Math.abs(z - f.cz) - f.hz + r
  const d = r - Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - Math.min(Math.max(qx, qz), 0)
  return d + (noise(x * 0.33, z * 0.33, 3) - 0.5) * 2.4 + (noise(x * 0.8, z * 0.8, 4) - 0.5) * 0.3
}

const outside = (x: number, z: number, s: Span) => Math.hypot(Math.max(-x, x - s.w, 0), Math.max(-z, z - s.h, 0))

function sandy(x: number, z: number, s: Span) {
  if (s.town) return 0
  const f = frame(s)
  const dx = x - f.cx, dz = z - f.cz, l = Math.hypot(dx, dz) || 1
  return smooth(0.58, 0.96, (dx * -0.16 + dz * 0.987) / l)
}

export function heightAt(x: number, z: number, s: Span): number {
  if (s.town) return townHeight(x, z, s)
  const f = frame(s)
  const d = inland(x, z, s), o = outside(x, z, s)
  // 베개처럼 둥글게 말려 내려가는 가장자리
  const t = clamp((1.1 - d) / 1.35)
  const cliff = -3 * (1 - (1 - t ** 2.2) ** (1 / 2.2)) - Math.max(0, -0.25 - d) * 0.8
  const beach = mix(-2.6, 0, smooth(-2.4, 2.7, d))
  const rear = smooth(0.15, 0.85, ((x - f.cx) * REAR[0] + (z - f.cz) * REAR[1]) / Math.min(f.hx, f.hz))
  const tall = 1.1 + Math.min(s.w, s.h) * 0.1
  const hill = rear * smooth(0.9, 3.4, o) * smooth(0.2, 1.7, d) * tall * (0.55 + noise(x * 0.5, z * 0.5, 8))
  return mix(cliff, beach, sandy(x, z, s)) + hill + (noise(x * 0.9, z * 0.9, 5) - 0.4) * 0.12 * smooth(0.4, 1.4, o)
}

const col = (v: string) => new THREE.Color(v)
const GRASS = [col('#5E9A3C'), col('#86B943'), col('#B4CB4F')]
const ROCK = [col('#86706A'), col('#C09F80'), col('#E3C9A2')]
const SAND = [col('#CDB083'), col('#E9D8B4')]

/** 해안선을 따라 도는 고리 그물. 가장자리에 고리를 모아 둬서 절벽이 톱니 없이 말립니다. */
const RIM = [1.8, 1.4, 1.1, 0.9, 0.74, 0.62, 0.52, 0.43, 0.35, 0.27, 0.18, 0.08, -0.04, -0.2, -0.45, -0.9, -2]

export function buildLand(s: Span, area: Span, into?: THREE.BufferGeometry): THREE.BufferGeometry {
  // 섬이 자라는 동안 점의 수가 바뀌지 않게 다 자란 크기로 정합니다.
  const big = bounds(area), { cx, cz } = frame(s)
  const around = Math.round(clamp(big.r * 18, 150, 240)), inner = Math.max(8, Math.round((Math.max(big.hx, big.hz) - 1.7) / 0.62)), rings = inner + RIM.length
  const g = into ?? new THREE.BufferGeometry()
  const count = rings * around + 1
  if (g.getAttribute('position')?.count !== count) {
    for (const n of ['position', 'normal', 'color']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    const index: number[] = []
    for (let j = 0; j < rings; j++) for (let i = 0; i < around; i++) {
      const a = 1 + j * around + i, b = 1 + j * around + ((i + 1) % around)
      if (j) index.push(a - around, a, b - around, b - around, a, b)
      else index.push(0, a, b)
    }
    g.setIndex(index)
  }
  const P = g.getAttribute('position').array as Float32Array
  const N = g.getAttribute('normal').array as Float32Array
  const C = g.getAttribute('color').array as Float32Array
  const c = new THREE.Color(), other = new THREE.Color()
  const put = (k: number, x: number, z: number) => {
    const y = heightAt(x, z, s), e = 0.16
    let nx = heightAt(x - e, z, s) - heightAt(x + e, z, s), ny = e * 2, nz = heightAt(x, z - e, s) - heightAt(x, z + e, s)
    const l = Math.hypot(nx, ny, nz)
    nx /= l; ny /= l; nz /= l
    P[k] = x; P[k + 1] = y; P[k + 2] = z
    N[k] = nx; N[k + 1] = ny; N[k + 2] = nz
    if (s.town) {
      if (underFloor(x, z, s)) P[k + 1] = y - 0.7
      townColor(c, x, y, z, ny).toArray(C, k)
      return
    }
    // 풀은 가장자리를 넘어 조금 늘어지고, 그 아래로 바위 층이 부드럽게 이어집니다.
    const t = noise(x * 0.28, z * 0.28, 9) * 1.35 - 0.1 + noise(x * 1.1, z * 1.1, 6) * 0.14
    c.copy(GRASS[0]).lerp(GRASS[1], clamp(t * 1.5)).lerp(GRASS[2], clamp(t * 1.8 - 1.1) * 0.75)
    const layer = clamp((y - SEA) / 1.1) + Math.sin(y * 9 + noise(x * 0.7, z * 0.7, 7) * 5) * 0.12
    other.copy(ROCK[0]).lerp(ROCK[1], clamp(layer * 1.6)).lerp(ROCK[2], clamp(layer * 1.6 - 0.9) * 0.9)
    const lip = -0.4 - noise(x * 0.8, z * 0.8, 13) * 0.3
    c.lerp(other, 1 - smooth(lip - 0.09, lip + 0.09, y))
    const sand = smooth(0.1, 0.75, sandy(x, z, s)) * (1 - smooth(-0.36, -0.1, y + (noise(x * 0.9, z * 0.9, 12) - 0.5) * 0.24))
    const dry = smooth(0, 0.6, sandy(x, z, s))
    other.copy(SAND[0]).lerp(SAND[1], smooth(SEA - 0.05, SEA + 0.4, y))
    c.lerp(other, sand * dry)
    C[k] = c.r; C[k + 1] = c.g; C[k + 2] = c.b
  }
  put(0, cx, cz)
  const reach = big.r + 4
  for (let i = 0; i < around; i++) {
    const a = (i / around) * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a)
    // 바깥에서 안으로 걸어와 처음 만나는 해안을 찾습니다.
    let out = reach, back = reach
    while (back > 1 && inland(cx + dx * back, cz + dz * back, s) < 0) { out = back; back -= 0.6 }
    for (let n = 0; n < 9; n++) { const m = (out + back) / 2; if (inland(cx + dx * m, cz + dz * m, s) < 0) out = m; else back = m }
    const edge = back - RIM[0]
    for (let j = 0; j < rings; j++) {
      const r = j < inner ? (edge * (j + 1)) / (inner + 1) : back - RIM[j - inner]
      put((1 + j * around + i) * 3, cx + dx * r, cz + dz * r)
    }
  }
  for (const n of ['position', 'normal', 'color']) g.getAttribute(n).needsUpdate = true
  g.computeBoundingSphere()
  return g
}

/** 나무와 집 밑, 숲 안쪽을 어둡게 합니다. 땅을 새로 만든 뒤에 한 번만 부릅니다. */
export function shadeLand(g: THREE.BufferGeometry, blobs: { x: number; z: number; r: number; dark: number }[]) {
  const p = g.getAttribute('position').array, c = g.getAttribute('color').array
  for (let i = 0; i < p.length; i += 3) {
    let light = 1
    for (const b of blobs) {
      const dx = p[i] - b.x, dz = p[i + 2] - b.z, d = (dx * dx + dz * dz) / (b.r * b.r)
      if (d < 1) light *= 1 - b.dark * (1 - d) * (1 - d)
    }
    light = Math.max(0.5, light)
    c[i] *= light * (0.94 + light * 0.06); c[i + 1] *= light; c[i + 2] *= mix(1, light, 0.8)
  }
  g.getAttribute('color').needsUpdate = true
}

/** 바다와 땅 위를 함께 지나가는 옅은 구름 그늘 */
export const CLOUD = `
  float cloudShade(vec2 p, float t){ vec2 q = p*.3 + vec2(t*.07, t*.04); return smoothstep(.2,.75, sin(q.x + sin(q.y*.83)*1.3) * sin(q.y*1.17 - sin(q.x*.61+2.)*1.1) + .18*sin(q.x*2.9+q.y*2.3)); }
`

const N = 112
export class Sea {
  readonly mesh: THREE.Mesh
  readonly map = new THREE.DataTexture(new Uint8Array(N * N), N, N, THREE.RedFormat)
  readonly u = {
    uMap: { value: this.map }, uBox: { value: new THREE.Vector4() }, uTime: { value: 0 },
    uSun: { value: new THREE.Vector2() }, uTint: { value: new THREE.Color(1, 1, 1) }, uNight: { value: 0 }, uCenter: { value: new THREE.Vector2() }, uReach: { value: 14 }
  }

  constructor() {
    this.map.magFilter = this.map.minFilter = THREE.LinearFilter
    const material = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: `varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
        uniform sampler2D uMap; uniform vec4 uBox; uniform float uTime, uNight; uniform vec2 uSun, uCenter; uniform vec3 uTint; uniform float uReach;
        varying vec2 vP;
        float h(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.y); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        ${CLOUD}
        float shore(vec2 p){ vec2 q=(p-uBox.xy)/uBox.zw; vec2 c=clamp(q,0.,1.); return texture2D(uMap,c).r*12.-4. + length((q-c)*uBox.zw); }
        void main(){
          float d = shore(vP);
          float a = n(vP*.55 + vec2(uTime*.12, uTime*.07));
          float b = n(vP*1.7 - vec2(uTime*.16, -uTime*.1));
          float e = d + (a-.5)*1.1 + (b-.5)*.45;
          vec3 col = vec3(.271,.784,.604);                       // 얕은 물
          col = mix(col, vec3(.075,.560,.500), smoothstep(1.35,1.6,e));
          col = mix(col, vec3(.016,.420,.405), smoothstep(2.9,3.3,e));
          col = mix(col, vec3(.006,.215,.262), smoothstep(4.2,9.5,e));
          float far = length(vP-uCenter);
          col = mix(col, vec3(.004,.105,.160), smoothstep(uReach*1.05, uReach*3.2, far));
          // 굵은 물결 얼룩
          float w = n(vec2(vP.x*.22+vP.y*.1, vP.y*.42) + uTime*.05);
          col *= .93 + .16*smoothstep(.46,.54,w);
          // 섬 그림자
          float sh = shore(vP+uSun*.62);
          col *= mix(1., .74, (1.-smoothstep(-.35,.1,sh)) * (1.-uNight*.6));
          // 밀려오는 거품 선
          float ring = fract(e*.62 - uTime*.17);
          float line = smoothstep(.0,.05,ring)*(1.-smoothstep(.10,.17,ring)) * (1.-smoothstep(.6,2.3,d)) * step(.36,b);
          float edge = 1.-smoothstep(.10,.24,d+(b-.5)*.34);
          col = mix(col, vec3(.88,.97,.90), max(line*.75, edge*.95));
          // 짧은 빛 조각
          vec2 g = vec2(vP.x*.82-vP.y*.57, vP.x*.57+vP.y*.82);
          vec2 cell = floor(g*vec2(.8,1.6));
          float k = h(cell); vec2 f = fract(g*vec2(.8,1.6));
          float tw = smoothstep(.55,1.,sin(uTime*(.5+k)+k*40.));
          float len = .45+k*.4, along = clamp(f.x/len,0.,1.);
          float dash = step(.968,k) * smoothstep(0.,.02, .055*sin(3.1416*along)-abs(f.y-.5));
          col += dash*tw*vec3(.42,.46,.38)*smoothstep(1.2,2.5,d);
          col *= 1. - .2*cloudShade(vP, uTime)*(1.-uNight);
          col *= uTint;
          gl_FragColor = vec4(col,1.);
          #include <colorspace_fragment>
        }`
    })
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), material)
    this.mesh.position.y = SEA
    this.mesh.renderOrder = -1
  }

  shape(s: Span) {
    const b = bounds(s), r = Math.max(b.hx, b.hz) + 6
    this.u.uBox.value.set(b.x - r, b.z - r, r * 2, r * 2)
    const data = this.map.image.data as Uint8Array
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = b.x - r + ((i + 0.5) / N) * r * 2, z = b.z - r + ((j + 0.5) / N) * r * 2
      // 모래밭은 물가가 안쪽에 있어서 높이로 물가를 다시 잡습니다.
      const d = -inland(x, z, s) + sandy(x, z, s) * 0.12
      data[j * N + i] = clamp((d + 4) / 12) * 255
    }
    this.map.needsUpdate = true
  }
}
