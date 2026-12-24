// 동물 후보 셋. 얼굴과 옷을 둥근 표면 위의 점으로 적어 두고 돌려서, 앞과 비스듬한 모습이 같은 모양에서 나오게 합니다.
import { blob, curve, line, oval, shade, twin } from './draw.mjs'
const INK = '#2B2A33', TEAL = ['#2F8F88', '#6CC9B8', '#175A5C'], SUN = ['#F7BE45', '#FFE08C', '#C97F1E'], CREAM = ['#FFF3DC', '#FFFDF4', '#E3C49A'], LEAF = ['#86C440', '#CBEA79', '#4B8A2E'], WOOD = ['#B87544', '#E3AC74', '#74411F']
export const HEAD = { cy: -242, rx: 128, ry: 102, rz: 108 }, BODY = { cy: -98, rx: 76, ry: 82, rz: 64 }
export const pts = (x, y, a, b = a, turn = 0, n = 14) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, u = Math.cos(t) * a, v = Math.sin(t) * b; return [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)] })
const mirror = (p) => p.map(([x, y]) => [-x, y])
export const both = (g) => g(1) + g(-1)

export function make(yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const P = (x, y, z = 0) => [x * c + z * s, y], deep = (x, z) => -x * s + z * c
  const on = (E, p, lift = 1) => p.map(([x, y]) => { const z = E.rz * Math.sqrt(Math.max(0.03, 1 - (x / E.rx) ** 2 - ((y - E.cy) / E.ry) ** 2)); const X = x * c + z * s; return [z * c - x * s < 0 ? Math.sign(X) * Math.hypot(x, z) * 1.04 : X * lift, y] })
  const H = (p) => curve(on(HEAD, p)), B = (p) => curve(on(BODY, p))
  const open = (E, p) => { const q = on(E, p); return `M${q.map((v) => v.map((n) => n.toFixed(1)).join(' ')).join('L')}` }
  const arc = (x, y, w, h, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x - w + 2 * w * t, y + h * 4 * t * (1 - t)] })
  /** 두 점 사이의 통통한 팔다리 */
  const limb = (a, b, w0, w1, col, more) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, ux = dx / l, uy = dy / l; return blob(curve([[a[0] + nx * w0, a[1] + ny * w0], [(a[0] + b[0]) / 2 + nx * (w0 + w1) * 0.52, (a[1] + b[1]) / 2 + ny * (w0 + w1) * 0.52], [b[0] + nx * w1, b[1] + ny * w1], [b[0] + ux * w1, b[1] + uy * w1], [b[0] - nx * w1, b[1] - ny * w1], [(a[0] + b[0]) / 2 - nx * (w0 + w1) * 0.52, (a[1] + b[1]) / 2 - ny * (w0 + w1) * 0.52], [a[0] - nx * w0, a[1] - ny * w0], [a[0] - ux * w0, a[1] - uy * w0]]), col, { deep: 0.55, ...more }) }
  const eye = (x, y, a, b, glow) => `<path d="${H(pts(x, y, a, b))}" fill="${INK}"/><path d="${H(pts(x, y + b * 0.45, a * 0.68, b * 0.36))}" fill="${glow}" opacity=".85"/><path d="${H(pts(x - a * 0.28, y - b * 0.4, a * 0.34, b * 0.3))}" fill="#fff"/><path d="${H(pts(x + a * 0.38, y + b * 0.22, a * 0.14, b * 0.13))}" fill="#fff" opacity=".9"/>`
  const wink = (x, y, a, h) => line(open(HEAD, arc(x, y + h * 0.4, a, -h)), INK, 8)
  /** 튀어나온 주둥이. 코와 입은 이 위에 놓입니다. */
  const snout = (y, a, b, z, col, nose, big, w = 10) => { const o = P(0, y, z), n = P(0, y, z + 15), k = big ? 1 : 0; return blob(oval(o[0], y, a, b), col, { deep: 0.42, edge: 0.16 }) + (big ? `<path d="M${n[0] - 19} ${y + 4}Q${n[0]} ${y + 9} ${n[0] + 19} ${y + 4}Q${n[0] + 15} ${y + 32} ${n[0]} ${y + 32}Q${n[0] - 15} ${y + 32} ${n[0] - 19} ${y + 4}z" fill="#8C3B3A"/><path d="M${n[0] - 11} ${y + 24}Q${n[0]} ${y + 13} ${n[0] + 11} ${y + 24}Q${n[0] + 6} ${y + 32} ${n[0]} ${y + 32}Q${n[0] - 6} ${y + 32} ${n[0] - 11} ${y + 24}z" fill="#F58E77"/>` : line(`M${n[0] - w} ${y + 5}Q${n[0] - w / 2} ${y + 12} ${n[0]} ${y + 5}Q${n[0] + w / 2} ${y + 12} ${n[0] + w} ${y + 5}`, INK, 4)) + nose(n[0], y) }
  return { yaw, c, s, P, deep, on, H, B, open, arc, limb, eye, wink, snout }
}
const cheeks = (m, x, y, a = 19, b = 12) => both((s) => `<path d="${m.H(pts(s * x, y, a, b))}" fill="#F58F74" opacity=".55"/>`)
/** 코드를 전해 받는 수신기: 새싹 안테나와 불빛 */
export const radio = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${line('M6 -13V-27', TEAL[2], 4)}${blob('M6 -26C18 -28 22 -38 18 -46C8 -44 2 -36 6 -26z', LEAF, { deep: 0.3 })}${blob('M6 -26C-4 -27 -9 -34 -7 -41C2 -40 8 -34 6 -26z', LEAF, { deep: 0.3 })}<rect x="-17" y="-14" width="34" height="29" rx="9" fill="${SUN[0]}" stroke="${SUN[2]}" stroke-width="2.4"/><rect x="-11" y="-8" width="22" height="11" rx="4" fill="#173E48"/><path d="M-6 -5l4 3-4 3M1 1h5" stroke="#9FF0C8" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="-6" cy="9" r="2.6" fill="#EE5B3B"/><path d="M1 9h8" stroke="${SUN[2]}" stroke-width="2.4" stroke-linecap="round"/></g>`
const ground = '<ellipse cx="0" cy="0" rx="118" ry="13" fill="#1C4B4E" opacity=".18"/>'
const torso = twin([[0, -176], [46, -168], [68, -124], [77, -80], [60, -38], [0, -24]])
const foot = (m, s, col, pad) => { const [x] = m.P(s * 37, 0, 16); return blob(curve([[x - 33 + m.s * 6, -8], [x - 29, -30], [x, -40], [x + 29 + m.s * 10, -30], [x + 35 + m.s * 12, -8], [x, -1]]), col, { deep: 0.55 }) + [-9, 5].map((d) => line(`M${x + d + 3 + m.s * 16} -4v-9`, pad, 3, 0.55)).join('') }
/** 가까운 쪽 팔은 몸 앞, 먼 쪽은 몸 뒤 */
const layer = (m, draw) => { const far = m.yaw > 0.1 ? 1 : 0; return far ? [draw(1), draw(-1)] : ['', draw(1) + draw(-1)] }

// ① 하늘다람쥐
function glider(m, face) {
  const F = ['#CFA98A', '#F2D8BC', '#92684C'], D = ['#8B6A58', '#B4917A', '#5B4136']
  const big = face === '웃음'
  const hand = (s) => m.P(s * 122, -132, 10), sh = (s) => m.P(s * 50, -156, 0), ft = (s) => m.P(s * 50, -30, 0)
  const web = (s) => { const a = sh(s), h = hand(s), f = m.P(s * 58, -34, 0), o = (h[0] - a[0]) * 0.1; const d = `M${a[0]} ${a[1]}L${h[0]} ${h[1]}C${h[0] - o * 2} -92 ${f[0] + (h[0] - f[0]) * 0.72} -58 ${f[0] + o} ${f[1] + 6}L${m.P(s * 30, 0)[0]} -60z`; return blob(d, ['#F6D3AE', '#FFE9CF', '#C08A5E'], { deep: 0.5, inside: line(`M${h[0]} ${h[1]}C${h[0] - o * 2} -92 ${f[0] + (h[0] - f[0]) * 0.72} -58 ${f[0] + o} ${f[1] + 6}`, D[1], 13) }) }
  const webs = web(1) + web(-1)
  const [farA, nearA] = layer(m, (s) => m.limb(sh(s), hand(s), 17, 13, F) + blob(oval(...hand(s), 17, 15), CREAM, { deep: 0.4 }))
  const t = m.P(58, 0, -80)[0] - (m.yaw ? 88 : 0), k = m.yaw ? -1 : 1
  const tail = blob(curve([[t - 30 * k, -40], [t + 16 * k, -46], [t + 62 * k, -96], [t + 76 * k, -160], [t + 52 * k, -206], [t + 20 * k, -190], [t + 8 * k, -130], [t - 22 * k, -84]]), F, { inside: Array.from({ length: 7 }, (_, i) => line(`M${t + (22 + i * 4) * k} ${-70 - i * 19}l${26 * k} -14M${t + (22 + i * 4) * k} ${-70 - i * 19}l${-22 * k} -12`, D[0], 4, 0.4)).join('') + line(`M${t - 10 * k} -56Q${t + 38 * k} -90 ${t + 46 * k} -190`, D[0], 5, 0.4) + `<ellipse cx="${t + 54 * k}" cy="-206" rx="44" ry="24" fill="${D[0]}" opacity=".8"/>` })
  const ear = (s) => { const [x] = m.P(s * 88, 0, -8), y = -318; return blob(curve([[x - 25, y + 20], [x - 22 + s * 4, y - 14], [x + s * 8, y - 28], [x + 24 + s * 4, y - 10], [x + 25, y + 20]]), F, { deep: 0.5 }) + `<path d="${oval(x + s * 4 + m.s * 5, y - 2, 12 * (m.s && s > 0 ? 0.75 : 1), 15)}" fill="#EBA58F" opacity=".75"/>` }
  const head = twin([[0, -342], [58, -333], [106, -298], [130, -240], [114, -184], [60, -153], [0, -147]])
  const mask = [[0, -286], [16, -270], [46, -282], [88, -272], [112, -236], [104, -196], [64, -166], [0, -158]]
  const strap = 'M-140 -318Q0 -276 140 -318'
  const goggles = line(m.open(HEAD, Array.from({ length: 19 }, (_, i) => { const x = -124 + i * 13.8; return [x, -296 + (x / 112) ** 2 * 14] })), WOOD[2], 12) + both((s) => blob(m.H(pts(s * 29, -303, 27, 20)), SUN, { deep: 0.35 }) + `<path d="${m.H(pts(s * 29, -303, 18, 12))}" fill="#2A7F8C"/><path d="${m.H(pts(s * 29 - 6, -307, 7, 4))}" fill="#C9F4F0"/>`)
  return ground + tail + webs + farA + foot(m, 1, F, D[0]) + foot(m, -1, F, D[0]) + blob(torso, F, { inside: `<path d="${m.B(pts(0, -96, 56, 70))}" fill="${CREAM[0]}"/>` + shade(m.s * 40, -160, 66, 14, 0.4) }) +
    blob(m.B([[-40, -132], [40, -132], [62, -92], [60, -52], [0, -42], [-60, -52], [-62, -92]]), TEAL, { deep: 0.6, inside: `<path d="${m.B([[-26, -90], [26, -90], [24, -60], [0, -55], [-24, -60]])}" fill="none" stroke="${TEAL[1]}" stroke-width="3" stroke-dasharray="6 5"/>` }) +
    both((s) => line(m.open(BODY, [[s * 36, -130], [s * 44, -150], [s * 46, -166]]), TEAL[2], 9)) + nearA + radio(m.on(BODY, [[-34, -126]])[0][0], -122, 0.82) +
    ear(1) + ear(-1) + blob(head, F, { inside: `<path d="${m.H([...mask, ...mirror(mask.slice(1, -1)).reverse()])}" fill="${CREAM[0]}"/>` + both((s) => `<path d="${m.H(pts(s * 56, -229, 33, 35))}" fill="${F[2]}" opacity="${big ? 0.12 : 0.42}"/>`) }) + cheeks(m, 88, -186, 18, 11) +
    both((s) => (big ? m.wink(s * 56, -224, 24, 22) : m.eye(s * 56, -230, 27, 30, '#4FA7A6'))) + m.snout(-192, 21, 15, 100, CREAM, (x, y) => `<path d="${oval(x, y - 8, 7, 5)}" fill="#D9776A"/>`, big, 7) + goggles
}

// ② 해달
function otter(m, face) {
  const F = ['#8C6149', '#B98A6C', '#573727'], L = ['#EBD5B6', '#FFF4DF', '#BF9A72']
  const big = face === '웃음', hx = m.P(0, 0, 74)[0]
  const t = m.P(0, 0, -60)[0]
  const tail = m.yaw ? blob(curve([[t + 20, -60], [t - 30, -58], [t - 74, -34], [t - 98, -12], [t - 70, -3], [t - 20, -8], [t + 30, -20]]), F) : blob(curve([[44, -52], [86, -44], [122, -22], [126, -7], [84, -3], [40, -12]]), F)
  const arm = (s) => m.limb(m.P(s * 58, -146, 0), m.P(s * 46, -80, 62), 21, 16, F) + blob(oval(m.P(s * 41, 0, 78)[0], -74, 18, 16), F, { deep: 0.45 })
  const bottle = `<g transform="translate(${hx} -92) rotate(-9) scale(1.22)"><path d="M-13 -46h26v14c0 7 17 10 17 28v30q0 14 -14 14h-32q-14 0 -14 -14v-30c0 -18 17 -21 17 -28z" fill="#8FD9DA" opacity=".94" stroke="#256F78" stroke-width="3"/><rect x="-13" y="-58" width="26" height="15" rx="4" fill="${WOOD[1]}" stroke="${WOOD[2]}" stroke-width="2.4"/><g transform="rotate(12)"><rect x="-13" y="-10" width="27" height="38" rx="4" fill="#FFFBEE" stroke="#D8C08F" stroke-width="2"/><path d="M-7 0h9M-3 8h11M-3 16h7" stroke="#2F8F88" stroke-width="3.2" stroke-linecap="round"/></g><path d="M-20 -4v26" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/></g>`
  const ear = (s) => { const [x] = m.P(s * 122, 0, -10); return blob(oval(x, -272, 20, 19), F, { deep: 0.45 }) + `<path d="${oval(x - s * 2 + m.s * 4, -270, 9, 9)}" fill="${L[2]}" opacity=".8"/>` }
  const head = twin([[0, -342], [60, -333], [108, -298], [133, -240], [130, -188], [84, -153], [0, -145]])
  const lite = [[0, -326], [64, -318], [108, -284], [125, -232], [119, -188], [74, -158], [0, -151]]
  const fluff = blob(curve([[-24, -330], [-26, -350], [-10, -350], [2, -368], [12, -352], [28, -352], [24, -330]], 5), L, { deep: 0.35 })
  return ground + tail + foot(m, 1, F, '#3E261B') + foot(m, -1, F, '#3E261B') + blob(torso, F, { inside: `<path d="${m.B(pts(0, -110, 50, 64))}" fill="${L[0]}"/>` + shade(m.s * 40, -160, 66, 14, 0.4) }) +
    blob(m.B([[-52, -112], [0, -106], [52, -112], [70, -92], [66, -50], [0, -36], [-66, -50], [-70, -92]]), SUN, { deep: 0.6, inside: `<path d="${m.open(BODY, [[-66, -94], [-30, -90], [0, -89], [30, -90], [66, -94]])}" fill="none" stroke="#FFF3C4" stroke-width="3" stroke-dasharray="6 5"/>` }) +
    both((s) => line(m.open(BODY, [[s * 48, -110], [s * 50, -136], [s * 46, -164]]), SUN[2], 11)) + bottle + (m.yaw ? arm(1) + arm(-1) : arm(1) + arm(-1)) +
    blob(m.B([[-52, -166], [0, -154], [52, -166], [54, -150], [0, -134], [-54, -150]]), ['#E4573B', '#FF9170', '#9C2F20'], { deep: 0.4 }) + radio(m.on(BODY, [[-52, -122]])[0][0] - (m.yaw ? 0 : 2), -122, 0.72) +
    fluff + ear(1) + ear(-1) + blob(head, F, { inside: `<path d="${m.H([...lite, ...mirror(lite.slice(1, -1)).reverse()])}" fill="${L[0]}"/>` + shade(m.s * 70, -156, 90, 12, 0.3) }) + cheeks(m, 90, -196, 20, 13) +
    both((s) => (big ? m.wink(s * 58, -240, 17, 17) : m.eye(s * 58, -242, 15, 17, '#5C8EA8'))) + both((s) => `<path d="${m.H(pts(s * 58, -274, 12, 6))}" fill="${L[2]}" opacity=".55"/>`) +
    m.snout(-204, 43, 29, 92, CREAM, (x, y) => `<path d="M${x - 17} ${y - 21}Q${x} ${y - 29} ${x + 17} ${y - 21}Q${x + 14} ${y - 6} ${x} ${y - 3}Q${x - 14} ${y - 6} ${x - 17} ${y - 21}z" fill="${INK}"/><path d="${oval(x - 5, y - 20, 5, 2.4)}" fill="#fff" opacity=".6"/>` + [-1, 1].map((s) => [[24, 0], [31, 8], [21, 11]].map(([a, b]) => `<circle cx="${x + s * a - m.s * 8}" cy="${y + b - 3}" r="2.2" fill="${F[1]}"/>`).join('') + [[-3, -7], [5, 0], [13, 7]].map(([b, e]) => line(`M${x + s * 40 - m.s * 8} ${y + b}q${s * 14} ${e - 4} ${s * 30} ${e}`, F[1], 2.6, 0.8)).join('')).join(''), big, 13)
}

// ③ 레서판다
function redPanda(m, face) {
  const F = ['#D2683A', '#F5A06B', '#8E3B1E'], D = ['#5A3529', '#86574A', '#33190F']
  const big = face === '웃음', t = m.P(0, 0, -80)[0], k = m.yaw ? -1 : 1, q = t + (m.yaw ? 14 : 54)
  const shape = curve([[q - 20 * k, -34], [q + 34 * k, -32], [q + 78 * k, -62], [q + 92 * k, -112], [q + 78 * k, -166], [q + 48 * k, -184], [q + 26 * k, -158], [q + 28 * k, -112], [q + 8 * k, -84], [q - 24 * k, -76]])
  const tail = blob(shape, F, { inside: [[14, -56, 62], [58, -78, 28], [62, -116, 0], [54, -152, -16]].map(([x, y, r], i) => `<g transform="translate(${q + x * k} ${y}) rotate(${r * k})"><rect x="-50" y="-8.500" width="100" height="17" rx="8" fill="${i % 2 ? '#F6C79A' : '#F6C79A'}" opacity=".95"/></g>`).join('') + `<ellipse cx="${q + 52 * k}" cy="-184" rx="34" ry="16" fill="${D[0]}"/>` })
  const arm = (s) => { const h = m.P(s * 88, -92, 26); return m.limb(m.P(s * 52, -154, 0), h, 20, 16, D) + blob(oval(h[0], h[1] + 4, 18, 17), D, { deep: 0.45 }) }
  const [farA, nearA] = layer(m, arm)
  const ear = (s) => { const [x] = m.P(s * 92, 0, -6), y = -316, w = m.s && s > 0 ? 0.82 : 1; const g = (kk, col, dy = 0, o) => blob(curve([[x - 38 * kk * w, y + 26 * kk + dy], [x + s * 6 - 25 * kk * w, y - 24 * kk + dy], [x + s * 22 * kk, y - 52 * kk + dy], [x + s * 10 + 27 * kk * w, y - 18 * kk + dy], [x + 34 * kk * w, y + 28 * kk + dy]]), col, o); return g(1, ['#FBE6C6', '#FFF8E8', '#C99A63'], 0, { deep: 0.45, edge: 0.7 }) + g(0.62, D, 4, { deep: 0.4, edge: 0 }) + [[21, -44, 8, -17], [15, -40, -3, -13], [26, -36, 15, -7]].map(([a, b, u, v]) => blob(curve([[x + s * (a - 7), y + b + 5], [x + s * (a + u), y + b + v], [x + s * (a + 7), y + b + 7]], 7), ['#FBE6C6', '#FFF8E8', '#C99A63'], { deep: 0.2, edge: 0.45 })).join('') }
  const head = twin([[0, -338], [60, -330], [108, -294], [132, -232], [114, -181], [60, -153], [0, -147]])
  const brow = (s) => m.H([[s * 24, -268], [s * 44, -290], [s * 70, -284], [s * 66, -266], [s * 42, -258]]), cheek = (s) => m.H([[s * 74, -218], [s * 106, -240], [s * 126, -214], [s * 104, -178], [s * 64, -164], [s * 58, -186]])
  const tear = (s) => m.H([[s * 38, -208], [s * 62, -212], [s * 68, -184], [s * 58, -160], [s * 40, -166], [s * 46, -188]])
  const bagX = m.on(BODY, [[52, -66]])[0][0]
  const bag = blob(`M${bagX - 27} -86h50q6 0 6 7l-4 38q-1 7 -8 7h-42q-7 0 -8 -7l-2 -38q0 -7 8 -7z`, WOOD, { deep: 0.5 }) + `<g transform="translate(${bagX - 4} -84) rotate(9)"><rect x="-13" y="-18" width="25" height="24" rx="3" fill="#FFFBEE" stroke="#D8C08F" stroke-width="2"/><path d="M-8 -11h9M-4 -5h10" stroke="#2F8F88" stroke-width="3" stroke-linecap="round"/></g>` + blob(`M${bagX - 29} -86h56l-5 20q-23 13 -46 0z`, SUN, { deep: 0.35 }) + `<circle cx="${bagX - 1}" cy="-68" r="4.500" fill="${WOOD[2]}"/>`
  return ground + tail + farA + foot(m, 1, D, D[2]) + foot(m, -1, D, D[2]) + blob(torso, D, { inside: shade(m.s * 40, -160, 66, 14, 0.4) }) +
    blob(m.B([[-50, -160], [0, -152], [50, -160], [70, -116], [73, -72], [0, -58], [-73, -72], [-70, -116]]), TEAL, { deep: 0.65, inside: line(m.open(BODY, Array.from({ length: 13 }, (_, i) => [-72 + i * 12, -78 + (i % 2) * 9])), SUN[1], 4.5) + line(m.open(BODY, Array.from({ length: 13 }, (_, i) => [-72 + i * 12, -98])), TEAL[1], 3.5) }) +
    line(m.open(BODY, [[-44, -160], [-20, -134], [10, -106], [40, -84]]), WOOD[2], 9) + bag + nearA + radio(m.on(BODY, [[-22, -128]])[0][0], -120, 0.78) +
    ear(1) + ear(-1) + blob(head, F, { inside: both((s) => `<path d="${cheek(s)}" fill="${CREAM[0]}"/><path d="${tear(s)}" fill="${F[2]}" opacity=".75"/><path d="${brow(s)}" fill="${CREAM[0]}"/>`) }) + cheeks(m, 92, -194, 16, 10) +
    both((s) => (big ? m.wink(s * 47, -228, 18, 18) : m.eye(s * 47, -232, 17, 21, '#A8683E'))) + m.snout(-192, 35, 24, 98, CREAM, (x, y) => `<path d="M${x - 11} ${y - 17}Q${x} ${y - 22} ${x + 11} ${y - 17}Q${x + 7} ${y - 6} ${x} ${y - 5}Q${x - 7} ${y - 6} ${x - 11} ${y - 17}z" fill="${INK}"/>`, big, 10)
}
export const ANIMALS = { glider, otter, redPanda }
export const draw = (kind, yaw = 0, face = '보통') => ANIMALS[kind](make(yaw), face)
