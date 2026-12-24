// 토리: 코드 쪽지를 나르는 레서판다. 발바닥 0, 턱 147, 머리 끝 338, 귀 끝 372
import { blob, curve, line, oval, shade } from './draw.mjs'
import { both, make, pts, radio } from './animals.mjs'
export const C = {
  털: ['#D2683A', '#F5A06B', '#8E3B1E'], 짙은털: ['#5A3529', '#86574A', '#33190F'], 흰털: ['#FFF3DC', '#FFFDF4', '#E3C49A'], 귀털: ['#FBE6C6', '#FFF8E8', '#C99A63'], 꼬리띠: ['#F6C79A', '#FFE0BF', '#D9965F'],
  망토: ['#2F8F88', '#6CC9B8', '#175A5C'], 노랑: ['#F7BE45', '#FFE08C', '#C97F1E'], 가방: ['#B87544', '#E3AC74', '#74411F'], 새싹: ['#86C440', '#CBEA79', '#4B8A2E'], 잉크: ['#2B2A33', '#55535F', '#14131A'], 볼: ['#F58F74', '#FFC0AA', '#D96A50'],
}
const HEAD = { cy: -240, rx: 128, ry: 100, rz: 110 }, BODY = { cy: -98, rx: 76, ry: 82, rz: 66 }, I = C.잉크[0]
const twin = (p, k = 1) => curve([...p, ...p.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * k, y]))
export const FACES = ['보통', '기쁨', '집중', '놀람', '막힘', '졸림']

export function kit(yaw) {
  const m = make(yaw), { c, s } = m, wide = (E) => Math.hypot(E.rx * c, E.rz * s) / E.rx
  /** 표면 위의 점. 절반 넘게 뒤쪽이면 그리지 않습니다. */
  const on = (E, p) => {
    let back = 0
    const q = p.map(([x, y]) => { const z = E.rz * Math.sqrt(Math.max(0.01, 1 - (x / E.rx) ** 2 - ((y - E.cy) / E.ry) ** 2)), X = x * c + z * s, d = z * c - x * s; if (d < 0) { back++; return [Math.sign(X || 1) * Math.hypot(x * c, E.rz * s) * 1.02, y] } return [X, y] })
    return back > p.length * 0.5 ? null : q
  }
  const area = (E, p, fill, o = 1) => { const q = on(E, p); return q ? `<path d="${curve(q)}" fill="${fill}" opacity="${o}"/>` : '' }
  const stroke = (E, p, col, w, o = 1, more = '') => {
    const runs = [[]]
    for (const [x, y] of p) { const z = E.rz * Math.sqrt(Math.max(0.01, 1 - (x / E.rx) ** 2 - ((y - E.cy) / E.ry) ** 2)); if (z * c - x * s < -5) runs.push([]); else runs.at(-1).push([x * c + z * s, y]) }
    return runs.filter((r) => r.length > 1).map((r) => line('M' + r.map((v) => v.map((n) => n.toFixed(1)).join(' ')).join('L'), col, w, o, more)).join('')
  }
  return { ...m, wide, on, area, stroke }
}

function features(m, face) {
  const x0 = 47, y0 = -232, A = (p, f, o) => m.area(HEAD, p, f, o), S = (p, w = 7.5, o = 1) => m.stroke(HEAD, p, I, w, o)
  const eye = (x, y, a, b) => A(pts(x, y, a, b), I) + A(pts(x, y + b * 0.45, a * 0.68, b * 0.36), '#A8683E', 0.9) + A(pts(x - a * 0.28, y - b * 0.4, a * 0.34, b * 0.3), '#fff') + A(pts(x + a * 0.38, y + b * 0.22, a * 0.15, b * 0.13), '#fff', 0.9)
  const eyes = both((s) => ({
    보통: () => eye(s * x0, y0, 17, 21),
    기쁨: () => S(m.arc(s * x0, y0 + 11, 18, -18), 8),
    집중: () => eye(s * x0, y0 + 1, 17, 19) + S(m.arc(s * x0, y0 - 15, 18, -7), 6.5),
    놀람: () => eye(s * x0, y0 - 2, 20, 24),
    막힘: () => S([[s * (x0 + 15), y0 - 13], [s * (x0 - 11), y0 + 1], [s * (x0 + 15), y0 + 14]], 8),
    졸림: () => S(m.arc(s * x0, y0 + 2, 17, 12), 7),
  })[face]())
  if (Math.cos(m.yaw) < -0.2) return ''
  const flank = m.s > 0.9, E = (x, y, a, b, f, o = 1) => `<path d="${oval(x, y, a, b)}" fill="${f}" opacity="${o}"/>`
  // 옆모습의 눈은 머리 곡면보다 조금 넓게 그려 표정이 읽히게 합니다.
  const sideEye = E(84, y0, 11, 21, I) + E(85, y0 + 9, 7.5, 7.5, '#A8683E', 0.9) + E(83, y0 - 8, 4, 6.3, '#fff') + E(89, y0 + 5, 1.8, 2.7, '#fff', 0.9)
  // 주둥이는 앞으로 볼록 나온 덩어리
  const front = 98, [cx] = m.P(0, 0, front), a = Math.hypot(36 * m.c, 30 * m.s), y = -192, [nx] = m.P(0, 0, front + 27), f = Math.max(0.42, m.c)
  const X = (v) => (nx - (m.s > 0.9 ? 6 : 0) + v * f).toFixed(1)
  const lip = { 보통: flank ? line(`M${cx + 28} ${y + 4}Q${cx + 20} ${y + 13} ${cx + 8} ${y + 8}`, I, 4) : line(`M${X(-10)} ${y + 5}Q${X(-5)} ${y + 12} ${X(0)} ${y + 5}Q${X(5)} ${y + 12} ${X(10)} ${y + 5}`, I, 4),
    기쁨: `<path d="M${X(-18)} ${y + 3}Q${X(0)} ${y + 8} ${X(18)} ${y + 3}Q${X(14)} ${y + 30} ${X(0)} ${y + 30}Q${X(-14)} ${y + 30} ${X(-18)} ${y + 3}z" fill="#8C3B3A"/><path d="M${X(-10)} ${y + 23}Q${X(0)} ${y + 12} ${X(10)} ${y + 23}Q${X(6)} ${y + 30} ${X(0)} ${y + 30}Q${X(-6)} ${y + 30} ${X(-10)} ${y + 23}z" fill="#F58E77"/>`,
    집중: line(`M${X(-10)} ${y + 6}Q${X(0)} ${y + 13} ${X(10)} ${y + 6}`, I, 4) + `<path d="M${X(1)} ${y + 9}Q${X(9)} ${y + 7} ${X(9)} ${y + 13}Q${X(6)} ${y + 19} ${X(1)} ${y + 16}z" fill="#F58E77"/>`, 놀람: `<path d="${oval(+X(0), y + 12, 7 * f, 8)}" fill="#8C3B3A"/>`,
    막힘: line(`M${X(-13)} ${y + 11}Q${X(-7)} ${y + 3} ${X(0)} ${y + 9}T${X(13)} ${y + 9}`, I, 4), 졸림: `<path d="${oval(+X(2), y + 10, 5 * f, 4)}" fill="#8C3B3A"/>` }[face]
  const hollow = m.s > 0.9 ? 5 : 0
  return (flank ? sideEye : eyes) + both((s) => m.area(HEAD, pts(s * 92, -194, 16, 10), C.볼[0], 0.6)) + blob(oval(cx, y, a, 25), C.흰털, { deep: 0.42, edge: 0.22 }) + lip +
    `<path d="M${X(-12)} ${y - 17}Q${X(0)} ${y - 23} ${X(12)} ${y - 17}Q${X(8)} ${y - 5} ${X(0)} ${y - 4}Q${X(-8)} ${y - 5} ${X(-12)} ${y - 17}z" fill="${I}" transform="translate(${hollow} 0)"/><path d="${oval(+X(-4) + hollow, y - 16, 3.5 * f, 1.8)}" fill="#fff" opacity=".6"/>` +
    (face === '막힘' && m.c > 0.5 ? '<path d="M100 -290Q114 -271 100 -264Q86 -271 100 -290z" fill="#8FD6E4" stroke="#4E9EB0" stroke-width="2"/>' : '')
}
export function head(yaw = 0, face = '보통') {
  const m = kit(yaw), w = m.wide(HEAD), behind = m.c < -0.2
  const ear = (s) => {
    const [x] = m.P(s * 92, 0, -4), y = -314, w = 0.76 + 0.24 * Math.abs(m.c), l = s * (Math.abs(m.c) > 0.2 ? Math.sign(m.c) : -0.35)
    const g = (k, col, dy, o) => blob(curve([[x - 38 * k * w, y + 26 * k + dy], [x + l * 6 - 25 * k * w, y - 24 * k + dy], [x + l * 22 * k, y - 52 * k + dy], [x + l * 10 + 27 * k * w, y - 18 * k + dy], [x + 34 * k * w, y + 28 * k + dy]]), col, o)
    const tuft = [[21, -44, 8, -16], [15, -40, -3, -12], [26, -36, 14, -6]].map(([a, b, u, v]) => blob(curve([[x + l * (a - 7), y + b + 5], [x + l * (a + u), y + b + v], [x + l * (a + 7), y + b + 7]], 7), C.귀털, { deep: 0.2, edge: 0.45 })).join('')
    return g(1, C.귀털, 0, { deep: 0.45, edge: 0.7 }) + (behind ? g(0.7, C.털, 10, { deep: 0.4, edge: 0.2 }) : g(0.62, C.짙은털, 4, { deep: 0.4, edge: 0 })) + tuft
  }
  const shape = m.s > 0.9 ? curve([[0, -338], [52, -330], [92, -298], [112, -244], [108, -196], [72, -158], [0, -147], [-66, -157], [-106, -196], [-116, -246], [-96, -302], [-52, -331]]) : twin([[0, -338], [60, -330], [108, -294], [132, -232], [114, -181], [60, -153], [0, -147]], w)
  const mark = both((s) => m.area(HEAD, [[74, -218], [106, -240], [126, -214], [104, -178], [64, -164], [58, -186]].map(([x, y]) => [s * x, y]), C.흰털[0]) + m.area(HEAD, [[36, -210], [62, -214], [69, -184], [56, -161], [38, -168], [45, -188]].map(([x, y]) => [s * x, y]), C.털[2], 0.75) + m.area(HEAD, [[24, -268], [44, -290], [70, -284], [66, -266], [42, -258]].map(([x, y]) => [s * x, y]), C.흰털[0]))
  const backMark = both((s) => `<path d="${curve([[s * 100, -232], [s * 140, -250], [s * 140, -180], [s * 92, -166], [s * 84, -190]])}" fill="${C.흰털[0]}"/>`) + `<path d="${twin([[0, -345], [34, -330], [26, -268], [0, -226]])}" fill="${C.털[2]}" opacity=".22"/>` + line('M-30 -170l8 12 9 -11 13 12 13 -12 9 11 8 -12', C.털[1], 5, 0.6)
  return (m.s > 0.9 ? '' : ear(1)) + (m.s > 0.9 ? '' : ear(-1)) + blob(shape, C.털, { inside: behind ? backMark + shade(0, -150, 100, 14, 0.3) : m.s > 0.9 ? mark + `<path d="${curve([[70, -268], [82, -290], [104, -282], [106, -264], [88, -257]])}" fill="${C.흰털[0]}"/>` : mark }) + (m.s > 0.9 ? ear(-1) : '') + features(m, face)
}
/** 짙은 끝과 고리 다섯. q는 뿌리, k는 휘는 쪽 */
function tail(q, k) {
  const spine = (t) => { const a = [[0, -50], [72, -30], [112, -84], [92, -158]], u = 1 - t, b = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3]; return [0, 1].map((j) => a.reduce((n, p, i) => n + p[j] * b[i], 0)) }
  const N = 14, L = [], R = [], at = (t) => { const p = spine(t), n = spine(Math.min(1, t + 0.02)), o = spine(Math.max(0, t - 0.02)), l = Math.hypot(n[0] - o[0], n[1] - o[1]); return { p, n: [-(n[1] - o[1]) / l, (n[0] - o[0]) / l], w: 11 + 24 * Math.sin(Math.PI * Math.min(1, t * 0.72 + 0.08)) } }
  for (let i = 0; i <= N; i++) { const { p, n, w } = at(i / N); L.push([q + k * (p[0] + n[0] * w), p[1] + n[1] * w]); R.unshift([q + k * (p[0] - n[0] * w), p[1] - n[1] * w]) }
  const end = at(1), ring = (t, wd, col) => { const { p, n, w } = at(t), b = 0.05 * k; return line(`M${q + k * (p[0] + n[0] * w * 1.2)} ${p[1] + n[1] * w * 1.2}Q${q + k * (p[0] + n[1] * -9)} ${p[1] + n[0] * 9} ${q + k * (p[0] - n[0] * w * 1.2)} ${p[1] - n[1] * w * 1.2}`, col, wd, 0.95, 'style="stroke-linecap:butt"') }
  const tip = [q + k * (end.p[0] - 8), end.p[1] - 24]
  return blob(curve([...L, tip, ...R]), C.털, { deep: 0.55, inside: [0.16, 0.34, 0.51, 0.67, 0.82].map((t) => ring(t, 13, C.꼬리띠[0])).join('') + `<circle cx="${tip[0]}" cy="${tip[1] + 2}" r="30" fill="${C.짙은털[0]}"/>` })
}
export function figure(yaw = 0, face = '보통') {
  const m = kit(yaw), behind = m.c < -0.2, side = m.s > 0.9, w = m.wide(BODY), B = (p, c, sw, o, more) => m.stroke(BODY, p, c, sw, o, more), D = C.짙은털
  const torso = twin([[0, -176], [46, -168], [68, -124], [77, -80], [60, -38], [0, -24]], w), cape = twin([[0, -172], [50, -165], [72, -120], [80, -74], [46, -62], [0, -58]], w)
  const zig = Array.from({ length: 25 }, (_, i) => [75.5 * Math.sin((i / 24 - 0.5) * 3.1), -80 + (i % 2) * 9]), flat = Array.from({ length: 25 }, (_, i) => [75.5 * Math.sin((i / 24 - 0.5) * 3.1), -99])
  // 등 쪽 무늬는 같은 점을 반대편 표면에 놓습니다.
  const rear = (p, c, sw, o) => { const r = kit(yaw + Math.PI); return r.stroke(BODY, p, c, sw, o) }
  const band = B(zig, C.노랑[1], 4.5) + B(flat, C.망토[1], 3.5) + rear(zig, C.노랑[1], 4.5) + rear(flat, C.망토[1], 3.5)
  const strap = B([[-46, -160], [-34, -147], [-20, -134], [-5, -120], [10, -106], [26, -94], [42, -82], [56, -74]], C.가방[2], 9) + rear([[46, -160], [34, -147], [20, -134], [5, -120], [-10, -106], [-26, -94], [-42, -82], [-56, -74]], C.가방[2], 9)
  const arm = (s) => { const h = m.P(s * 88, -92, 26); return m.limb(m.P(s * 54, -152, 0), h, 20, 16, D) + blob(oval(h[0], h[1] + 4, 18, 17), D, { deep: 0.45 }) }
  const foot = (s) => { const [x] = m.P(s * 37, 0, 14), t = m.s * 12; return blob(curve([[x - 33 + m.s * 4, -8], [x - 29, -30], [x, -40], [x + 29 + t, -30], [x + 35 + t, -8], [x, -1]]), D, { deep: 0.55 }) + (behind ? '' : [-9, 5].map((d) => line(`M${x + d + 3 + m.s * 24} -4v-9`, D[2], 3, 0.7)).join('')) }
  const bx = m.P(62, 0, 34)[0], bag = `<g transform="translate(${bx} 0) scale(${side ? 0.7 : 1} 1)">` + blob('M-27 -86h50q6 0 6 7l-4 38q-1 7 -8 7h-42q-7 0 -8 -7l-2 -38q0 -7 8 -7z', C.가방, { deep: 0.5 }) + `<g transform="translate(-4 -84) rotate(9)"><rect x="-13" y="-18" width="25" height="24" rx="3" fill="#FFFBEE" stroke="#D8C08F" stroke-width="2"/><path d="M-8 -11h9M-4 -5h10" stroke="#2F8F88" stroke-width="3" stroke-linecap="round"/></g>` + (behind ? '' : blob('M-29 -86h56l-5 20q-23 13 -46 0z', C.노랑, { deep: 0.35 }) + `<circle cx="-1" cy="-68" r="4.500" fill="${C.가방[2]}"/>`) + '</g>'
  const rp = m.on(BODY, [[-24, -126]]), rx = rp ? rp[0][0] : 0, set = side ? `<g transform="translate(${m.P(-24, 0, 62)[0]} 0) scale(.55 1)">${radio(0, -120, 0.78)}</g>` : behind ? '' : radio(rx, -120, 0.78)
  const t = m.P(0, 0, -62)[0], tl = side ? tail(t + 4, -1) : behind ? tail(-2, -1) : m.s > 0.1 ? tail(t + 12, -1) : tail(18, 1)
  const collar = blob(twin([[0, -172], [44, -168], [56, -157], [42, -146], [0, -141]], w), C.노랑, { deep: 0.4 })
  const far = m.s > 0.1 && !behind ? arm(1) : '', near = m.s > 0.1 && !behind ? arm(-1) : behind ? '' : arm(1) + arm(-1)
  const ground = '<ellipse cx="0" cy="0" rx="112" ry="13" fill="#1C4B4E" opacity=".18"/>'
  const core = foot(1) + foot(-1) + blob(torso, D, { inside: shade(m.s * 30, -160, 66, 14, 0.4) }) + (behind ? arm(1) + arm(-1) : '') + blob(cape, C.망토, { deep: 0.65, inside: band + strap }) + collar
  return ground + (behind ? bag + core + tl : side ? tl + far + bag + core + set + near : tl + far + core + bag + near + set) + head(yaw, face)
}

// ── 위(앞이 아래)와 아래(앞이 위)
const D = C.짙은털
const flatEar = (s, y, rear) => blob(curve([[s * 62, y - 10], [s * 92, y - 21], [s * 136, y - 10], [s * 126, y + 9], [s * 84, y + 15]]), C.귀털, { deep: 0.35, edge: 0.7 }) + (rear ? '' : blob(curve([[s * 76, y - 2], [s * 98, y - 9], [s * 118, y - 3], [s * 106, y + 6], [s * 84, y + 7]]), D, { deep: 0.25, edge: 0 }))
const flatTail = (y, k) => `<g transform="translate(0 ${y}) scale(1 ${k})">${blob(curve([[-16, 10], [-28, -28], [-30, -68], [-14, -104], [10, -112], [32, -92], [36, -50], [28, -10], [16, 12]]), C.털, { deep: 0.55, inside: [-4, -28, -51, -73].map((v) => line(`M-44 ${v}Q0 ${v + 9} 48 ${v - 4}`, C.꼬리띠[0], 12)).join('') + `<ellipse cx="8" cy="-106" rx="34" ry="19" fill="${D[0]}"/>` })}</g>`
const hidden = (d) => line(d, '#173E48', 2, 0.45, 'stroke-dasharray="7 7"')
export const top = '<ellipse cx="4" cy="8" rx="132" ry="114" fill="#1C4B4E" opacity=".14"/>' + flatTail(-74, 1) + blob(oval(0, 104, 36, 28), C.흰털, { deep: 0.4, edge: 0.4 }) + `<path d="M-12 118Q0 108 12 118Q9 131 0 132Q-9 131 -12 118z" fill="${I}"/>` +
  blob(oval(0, 0, 130, 111), C.털, { inside: both((s) => `<path d="${curve([[s * 24, 90], [s * 44, 78], [s * 70, 74], [s * 64, 90], [s * 40, 101]])}" fill="${C.흰털[0]}"/>`) + line('M-20 -14Q0 6 20 -14M-12 -28Q0 -14 12 -28', C.털[2], 4, 0.3) }) + flatEar(1, 2) + flatEar(-1, 2) + hidden(oval(0, 0, 80, 68)) + hidden(curve([[34, 20], [92, 20], [92, 58], [34, 58]], 12))
export const under = flatTail(74, -1) + flatEar(1, 0, true) + flatEar(-1, 0, true) + blob(oval(0, 0, 130, 111), C.털, { inside: both((s) => `<path d="${curve([[s * 70, -84], [s * 112, -58], [s * 122, -20], [s * 92, -30], [s * 60, -62]])}" fill="${C.흰털[0]}"/>`) + shade(0, 4, 96, 84, 0.45) }) + blob(oval(0, -102, 36, 28), C.흰털, { deep: 0.4, edge: 0.4 }) +
  blob(oval(0, 0, 82, 70), C.망토, { deep: 0.5 }) + blob(oval(0, 0, 72, 60), D, { deep: 0.6 }) + both((s) => blob(oval(s * 90, -27, 19, 19), D, { deep: 0.45 }) + `<path d="${oval(s * 90, -28, 9, 8)}" fill="#C98873"/>`) +
  blob('M36 -58h50q6 0 6 6v24q0 6 -6 6h-50q-6 0 -6 -6v-24q0 -6 6 -6z', C.가방, { deep: 0.4 }) + both((s) => blob(curve([[s * 36 - 28, 26], [s * 36 - 32, -22], [s * 36, -52], [s * 36 + 32, -22], [s * 36 + 28, 26], [s * 36, 34]]), D, { deep: 0.55 }) + `<path d="${oval(s * 36, 8, 15, 13)}" fill="#C98873"/>` + [-15, 0, 15].map((d) => `<path d="${oval(s * 36 + d, -20 - (d ? 0 : 7), 6, 7)}" fill="#C98873"/>`).join(''))
