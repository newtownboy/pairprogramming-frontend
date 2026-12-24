// 토리: 바다로 온 코드 쪽지를 건지는 해달. 발바닥 0, 턱 143, 머리 끝 338, 삐친 털 366
import { blob, curve, line, oval, shade } from './draw.mjs'
import { both, pts, radio } from './animals.mjs'
import { kit } from './panda.mjs'
export const C = {
  털: ['#7A4E39', '#A97A5F', '#472A1D'], 얼굴: ['#FBE9CB', '#FFFAEC', '#DDB98C'], 주둥이: ['#FFFAF0', '#FFFFFF', '#E6CBA5'], 바지: ['#FFC63F', '#FFE694', '#CF8519'], 목수건: ['#E4573B', '#FF9170', '#9C2F20'],
  유리: ['#8FDCDD', '#D5F7F4', '#256F78'], 마개: ['#B87544', '#E3AC74', '#74411F'], 새싹: ['#86C440', '#CBEA79', '#4B8A2E'], 발바닥: ['#D98F7C', '#F2B5A5', '#A9604F'], 잉크: ['#2B2A33', '#55535F', '#14131A'], 볼: ['#F7937B', '#FFC0AA', '#D96A50'],
}
export const FACES = ['보통', '기쁨', '집중', '놀람', '막힘', '졸림']
const HEAD = { cy: -236, rx: 138, ry: 102, rz: 116 }, BODY = { cy: -86, rx: 82, ry: 82, rz: 72 }, I = C.잉크[0]
const twin = (p, k = 1) => curve([...p, ...p.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * k, y]))
const P0 = [[0, -338], [64, -331], [116, -292], [138, -238], [139, -190], [100, -153], [0, -143]]

export function bottle(k = 1) {
  return `<g transform="scale(${k})"><path d="M-12 -45h24v12c0 7 19 11 19 30v28q0 16 -16 16h-30q-16 0 -16 -16v-28c0 -19 19 -23 19 -30z" fill="${C.유리[0]}" opacity=".93" stroke="${C.유리[2]}" stroke-width="3"/><rect x="-13" y="-58" width="26" height="16" rx="5" fill="${C.마개[0]}" stroke="${C.마개[2]}" stroke-width="2.4"/><g transform="rotate(8)"><rect x="-15" y="-13" width="31" height="41" rx="4" fill="#FFFBEE" stroke="#D8C08F" stroke-width="2"/><path d="M-9 -3h11M-4 6h12M-4 15h7" stroke="#2F8F88" stroke-width="3.6" stroke-linecap="round"/></g><path d="M-23 -4v24" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/></g>`
}
function features(m, face, decal = false) {
  if (m.c < -0.2) return ''
  const x0 = 55, y0 = -216, A = (p, f, o) => m.area(HEAD, p, f, o), S = (p, w = 7.5, o = 1) => m.stroke(HEAD, p, I, w, o), flank = m.s > 0.9
  const E = (x, y, a, b, f, o = 1) => `<path d="${oval(x, y, a, b)}" fill="${f}" opacity="${o}"/>`
  const eye = (x, y, a, b) => A(pts(x, y, a, b), I) + A(pts(x, y + b * 0.46, a * 0.68, b * 0.36), '#5C93A8', 0.95) + A(pts(x - a * 0.28, y - b * 0.38, a * 0.37, b * 0.32), '#fff') + A(pts(x + a * 0.36, y + b * 0.24, a * 0.16, b * 0.14), '#fff', 0.95)
  const eyes = flank ? E(86, y0, 14, 25, I) + E(87, y0 + 10, 9, 8, '#5C93A8', 0.95) + E(84, y0 - 9, 4.8, 7.4, '#fff') + E(92, y0 + 5, 2, 3, '#fff') : both((s) => ({
    보통: () => eye(s * x0, y0, 22, 25.5),
    기쁨: () => S(m.arc(s * x0, y0 + 9, 20, -19), 8.5),
    집중: () => eye(s * x0, y0 + 1, 21, 22) + S(m.arc(s * x0, y0 - 21, 18, -6), 5.5),
    놀람: () => eye(s * x0, y0 - 2, 25, 29),
    막힘: () => S([[s * (x0 + 16), y0 - 13], [s * (x0 - 11), y0 + 1], [s * (x0 + 16), y0 + 14]], 8),
    졸림: () => S(m.arc(s * x0, y0 + 1, 18, 12), 7.5),
  })[face]())
  const y = -184, [cx] = m.P(0, 0, 104), a = Math.hypot(42 * m.c, 30 * m.s), [nx] = m.P(0, 0, 128), f = Math.max(0.45, m.c), X = (v) => (nx + v * f - (flank ? 2 : 0)).toFixed(1)
  const lip = flank ? line(`M${cx + 27} ${y + 5}Q${cx + 19} ${y + 14} ${cx + 7} ${y + 8}`, I, 4) : {
    보통: line(`M${X(-13)} ${y + 5}Q${X(-6)} ${y + 13} ${X(0)} ${y + 5}Q${X(6)} ${y + 13} ${X(13)} ${y + 5}`, I, 4.4),
    기쁨: `<path d="M${X(-19)} ${y + 3}Q${X(0)} ${y + 8} ${X(19)} ${y + 3}Q${X(15)} ${y + 32} ${X(0)} ${y + 32}Q${X(-15)} ${y + 32} ${X(-19)} ${y + 3}z" fill="#8C3B3A"/><path d="M${X(-11)} ${y + 24}Q${X(0)} ${y + 13} ${X(11)} ${y + 24}Q${X(6)} ${y + 32} ${X(0)} ${y + 32}Q${X(-6)} ${y + 32} ${X(-11)} ${y + 24}z" fill="#F58E77"/>`,
    집중: line(`M${X(-11)} ${y + 6}Q${X(0)} ${y + 13} ${X(11)} ${y + 6}`, I, 4.4) + `<path d="M${X(1)} ${y + 9}Q${X(10)} ${y + 7} ${X(10)} ${y + 13}Q${X(6)} ${y + 20} ${X(1)} ${y + 16}z" fill="#F58E77"/>`,
    놀람: E(+X(0), y + 13, 8 * f, 9, '#8C3B3A'), 막힘: line(`M${X(-15)} ${y + 12}Q${X(-8)} ${y + 3} ${X(0)} ${y + 9}T${X(15)} ${y + 9}`, I, 4.4), 졸림: E(+X(2), y + 11, 6 * f, 4.5, '#8C3B3A') }[face]
  const whisk = both((s) => (flank && s > 0 ? '' : [[-2, -6], [6, 1], [14, 8]].map(([b, e]) => { const w = flank ? -1 : s, x = cx + w * a * 0.82; return line(`M${x} ${y + b}q${w * 15} ${e - 5} ${w * 33} ${e}`, C.털[1], 2.8, 0.7) }).join('')))
  if (decal) return eyes + whisk + lip // 모델 얼굴에 입힐 그림: 볼과 주둥이, 코는 모델이 가집니다
  return both((s) => m.area(HEAD, pts(s * 98, -180, 22, 14), C.볼[0], 0.62)) + eyes + blob(oval(cx, y, a, 28), C.주둥이, { deep: 0.4, edge: 0.18 }) + whisk + lip +
    `<path d="M${X(-15)} ${y - 18}Q${X(0)} ${y - 26} ${X(15)} ${y - 18}Q${X(12)} ${y - 4} ${X(0)} ${y - 2}Q${X(-12)} ${y - 4} ${X(-15)} ${y - 18}z" fill="${I}"/>` + E(+X(-5), y - 17, 4.5 * f, 2.2, '#fff', 0.65) + (face === '막힘' && !flank ? '<path d="M106 -292Q120 -273 106 -266Q92 -273 106 -292z" fill="#8FD6E4" stroke="#4E9EB0" stroke-width="2"/>' : '')
}
export const decal = (face) => features(kit(0), face, true)
export function head(yaw = 0, face = '보통') {
  const m = kit(yaw), w = m.wide(HEAD), back = m.c < -0.2, side = m.s > 0.9
  const ear = (s) => { const [x] = m.P(s * 118, 0, -12), y = -284; return blob(oval(x, y, 21, 20), C.털, { deep: 0.45 }) + (back ? '' : `<path d="${oval(x - s * 3 * m.c + (side ? 3 : 0), y + 2, 10, 10)}" fill="${C.얼굴[2]}" opacity=".9"/>`) }
  const crest = blob(curve([[-27, -326], [-37, -343], [-30, -351], [-17, -346], [-9, -363], [2, -368], [11, -358], [14, -346], [28, -352], [37, -345], [27, -326]], 5.5), C.털, { deep: 0.4 })
  const shape = side ? curve([[0, -338], [58, -330], [102, -291], [119, -238], [114, -190], [78, -155], [0, -143], [-70, -154], [-112, -192], [-122, -244], [-102, -300], [-56, -331]]) : twin(P0, w)
  const mask = [[0, -312], [58, -308], [100, -280], [122, -234], [124, -188], [92, -160], [0, -148]], light = back ? '' : side ? `<path d="${curve([[34, -300], [80, -312], [140, -260], [140, -150], [40, -140], [10, -176], [14, -240]])}" fill="${C.얼굴[0]}" filter="url(#glow)"/>` : `<g filter="url(#glow)">${m.area(HEAD, [...mask, ...mask.slice(1, -1).reverse().map(([x, y]) => [-x, y])], C.얼굴[0])}</g>`
  const nape = back ? `<path d="${twin([[0, -330], [60, -312], [70, -250], [0, -214]])}" fill="${C.털[1]}" opacity=".35" filter="url(#glow)"/>` + line('M-32 -168l9 12 10 -11 13 12 13 -12 10 11 9 -12', C.털[1], 5, 0.7) : ''
  return crest + (side ? '' : ear(1) + ear(-1)) + blob(shape, C.털, { inside: light + nape }) + (side ? ear(-1) : '') + features(m, face)
}
/** pose: 안기(병을 안음), 벌림(모델 기본 자세), 일(병을 등에 멤) */
export function figure(yaw = 0, face = '보통', pose = '안기') {
  const m = kit(yaw), back = m.c < -0.2, side = m.s > 0.9, w = m.wide(BODY), hug = pose === '안기'
  const torso = twin([[0, -172], [50, -164], [74, -122], [84, -76], [66, -34], [0, -22]], w), pants = twin([[0, -112], [44, -113], [78, -120], [86, -74], [68, -33], [0, -20]], w)
  const flip = kit(yaw + Math.PI), wrap = (p, c, sw, o, more) => m.stroke(BODY, p, c, sw, o, more) + flip.stroke(BODY, p, c, sw, o, more)
  const hem = Array.from({ length: 21 }, (_, i) => [81 * Math.sin((i / 20 - 0.5) * 3.1), -106])
  const strap = both((s) => m.stroke(BODY, [[s * 44, -112], [s * 50, -132], [s * 46, -160]], C.바지[2], 13) + flip.stroke(BODY, [[s * 44, -112], [s * 50, -132], [s * 46, -160]], C.바지[2], 13) + m.stroke(BODY, [[s * 44, -112], [s * 50, -132], [s * 46, -160]], C.바지[0], 8) + flip.stroke(BODY, [[s * 44, -112], [s * 50, -132], [s * 46, -160]], C.바지[0], 8) + m.area(BODY, pts(s * 44, -108, 6), C.목수건[0]))
  const pocket = m.stroke(BODY, [[-22, -84], [22, -84], [21, -58], [0, -50], [-21, -58], [-22, -84]], C.바지[2], 2.8, 0.75, 'stroke-dasharray="6 5"')
  const arm = (s) => { const h = hug ? m.P(s * 38, 0, 86) : m.P(s * 112, 0, 8), y = hug ? -80 : -98; return m.limb(m.P(s * 60, -146, 2), [h[0], y], 23, 17, C.털) + blob(oval(h[0], y + 2, 18, 17), C.털, { deep: 0.45 }) }
  const foot = (s) => { const [x] = m.P(s * 40, 0, 16), t = m.s * 14; return blob(curve([[x - 35 + m.s * 4, -8], [x - 31, -30], [x, -39], [x + 31 + t, -30], [x + 37 + t, -8], [x, -1]]), C.털, { deep: 0.55 }) + (back ? '' : [-9, 5].map((d) => line(`M${x + d + 3 + m.s * 28} -4v-9`, C.털[2], 3, 0.7)).join('')) }
  const t = m.P(0, 0, -58)[0]
  const tail = side || m.s > 0.1 ? blob(curve([[t + 26, -62], [t - 26, -58], [t - 70, -36], [t - 98, -16], [t - 88, -4], [t - 30, -5], [t + 26, -18]]), C.털) : back ? blob(twin([[0, -74], [25, -66], [34, -34], [26, -7], [0, -2]]), C.털) : blob(curve([[40, -44], [86, -38], [116, -20], [112, -5], [76, -4], [36, -12]]), C.털)
  const scarf = blob(twin([[0, -166], [50, -165], [64, -152], [48, -136], [0, -128]], w), C.목수건, { deep: 0.45 }), knot = back ? blob(curve([[-6, -146], [-26, -136], [-30, -112], [-12, -118], [0, -134], [12, -118], [30, -112], [26, -136], [6, -146]]), C.목수건, { deep: 0.35 }) : ''
  const [bx] = m.P(0, 0, 84), B = `<g transform="translate(${bx} -88) rotate(${side ? 0 : -7}) scale(${side ? 0.82 : 1} 1)">${bottle(1.12)}</g>`
  const rp = m.on(BODY, [[-66, -62]]), set = back ? '' : side ? `<g transform="translate(20 0) scale(.9 1)">${radio(0, -58, 0.8)}</g>` : radio(rp ? rp[0][0] : 0, -58, 0.8)
  const onBack = pose === '일' ? (back ? `<g transform="translate(2 -98) rotate(24)">${bottle(1.05)}</g>` : `<g transform="translate(${m.P(0, 0, -86)[0] + (side ? 0 : 58)} -112) rotate(${side ? -8 : 26})">${bottle(0.95)}</g>`) : ''
  const core = foot(1) + foot(-1) + blob(torso, C.털, { inside: shade(m.s * 30, -152, 70, 14, 0.4) + (back ? '' : m.area(BODY, pts(0, -128, 38, 30), C.얼굴[0], 0.9)) }) + blob(pants, C.바지, { deep: 0.7, inside: wrap(hem, C.바지[1], 3.4, 0.95, 'stroke-dasharray="7 6"') + pocket }) + strap
  const ground = '<ellipse cx="0" cy="0" rx="116" ry="13" fill="#1C4B4E" opacity=".18"/>', far = m.s > 0.1 && !back
  return ground + (back ? arm(1) + arm(-1) + core + scarf + knot + tail + onBack : tail + onBack + (far ? arm(1) : '') + core + scarf + set + (hug ? B : '') + (far ? arm(-1) : arm(1) + arm(-1))) + head(yaw, face)
}
const hidden = (d) => line(d, '#fff', 2.4, 0.6, 'stroke-dasharray="7 7"')
const flatTail = (y, k) => `<g transform="translate(0 ${y}) scale(1 ${k})">${blob(twin([[0, 14], [26, 6], [36, -34], [28, -66], [0, -76]]), C.털, { deep: 0.6 })}</g>`
const paws = both((s) => blob(curve([[s * 60, -8], [s * 100, -16], [s * 128, -10], [s * 130, 12], [s * 104, 20], [s * 60, 18]]), C.털, { deep: 0.5 }))
const lite = (y) => `<g filter="url(#glow)"><ellipse cx="0" cy="${y}" rx="112" ry="62" fill="${C.얼굴[0]}"/></g>`
export const top = '<ellipse cx="4" cy="8" rx="138" ry="118" fill="#1C4B4E" opacity=".14"/>' + flatTail(-96, 1) + blob(oval(0, 112, 42, 26), C.주둥이, { deep: 0.4, edge: 0.4 }) + `<path d="M-15 124Q0 112 15 124Q12 138 0 139Q-12 138 -15 124z" fill="${I}"/>` + both((s) => blob(oval(s * 124, -10, 19, 13), C.털, { deep: 0.4 })) + blob(oval(0, 0, 138, 117), C.털, { inside: lite(104) }) + blob(curve([[-28, 8], [-34, -8], [-26, -16], [-14, -10], [-7, -26], [3, -29], [11, -19], [14, -10], [27, -16], [34, -8], [28, 8], [0, 18]], 5.5), C.털, { deep: 0.35 }) + hidden(oval(0, 0, 86, 74))
export const under = flatTail(96, -1) + both((s) => blob(oval(s * 124, 10, 19, 13), C.털, { deep: 0.4 })) + blob(oval(0, 0, 138, 117), C.털, { inside: lite(-92) + shade(0, 4, 100, 88, 0.4) }) + blob(oval(0, -108, 42, 26), C.주둥이, { deep: 0.4, edge: 0.4 }) + paws + blob(oval(0, 0, 86, 74), C.바지, { deep: 0.6 }) + both((s) => blob(curve([[s * 40 - 30, 28], [s * 40 - 34, -22], [s * 40, -54], [s * 40 + 34, -22], [s * 40 + 30, 28], [s * 40, 36]]), C.털, { deep: 0.5 }) + `<path d="${oval(s * 40, 9, 17, 14)}" fill="${C.발바닥[0]}"/>` + [-16, 0, 16].map((d) => `<path d="${oval(s * 40 + d, -20 - (d ? 0 : 8), 6.5, 7.5)}" fill="${C.발바닥[0]}"/>`).join(''))
