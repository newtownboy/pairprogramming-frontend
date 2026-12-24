// 캐릭터 시트를 그리는 작은 도구. 발바닥이 y=0이고 위로 갈수록 y가 작아집니다.
export const C = {
  껍질: ['#F7BE45', '#FFE08C', '#C97F1E'], 얼굴: ['#FFF0CF', '#FFFBEC', '#E7BE86'], 모자: ['#9A5B34', '#C98B57', '#5C301B'], 테두리: ['#B87544', '#E3AC74', '#74411F'],
  멜빵: ['#2F8F88', '#6CC9B8', '#175A5C'], 장갑: ['#1F6470', '#4C9AA1', '#103C49'], 새싹: ['#86C440', '#CBEA79', '#4B8A2E'], 바구니: ['#D2A063', '#F0CD92', '#8E5D33'], 잉크: ['#23343C', '#4A6570', '#10191E'], 볼: ['#F79A78', '#FFC3A6', '#E0714F'],
}
let n = 0
const f = (v) => Math.round(v * 10) / 10
export const oval = (x, y, a, b = a) => `M${f(x - a)} ${f(y)}a${f(a)} ${f(b)} 0 1 0 ${f(2 * a)} 0a${f(a)} ${f(b)} 0 1 0 ${f(-2 * a)} 0z`
/** 점을 부드럽게 잇는 닫힌 곡선 */
export function curve(p, k = 6) {
  const m = p.length, g = (i) => p[(i + m) % m]
  return `M${f(p[0][0])} ${f(p[0][1])}` + p.map((_, i) => { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return `C${f(b[0] + (c[0] - a[0]) / k)} ${f(b[1] + (c[1] - a[1]) / k)} ${f(c[0] - (d[0] - b[0]) / k)} ${f(c[1] - (d[1] - b[1]) / k)} ${f(c[0])} ${f(c[1])}` }).join('') + 'z'
}
/** 오른쪽 점만 적으면 왼쪽을 거울처럼 만듭니다. 첫 점과 끝 점은 x=0 */
export const twin = (p) => curve([...p, ...p.slice(1, -1).reverse().map(([x, y]) => [-x, y])])
/** 부드러운 덩어리: 왼쪽 위 빛, 오른쪽 아래 그늘 */
export function blob(d, [base, light, dark], { deep = 1, inside = '', edge = 0.5 } = {}) {
  const id = `c${++n}`
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${base}"/><g clip-path="url(#${id})">${inside}<g filter="url(#soft)"><path d="${d}" fill="none" stroke="${dark}" stroke-width="${30 * deep}" opacity=".5" transform="translate(${-7 * deep} ${-9 * deep})"/><path d="${d}" fill="none" stroke="${light}" stroke-width="${26 * deep}" opacity=".85" transform="translate(${9 * deep} ${11 * deep})"/></g></g><path d="${d}" fill="none" stroke="${dark}" stroke-width="2.4" opacity="${edge}"/>`
}
export const shade = (x, y, a, b, o = 0.35, c = '#5C301B') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}" opacity="${o}" filter="url(#soft)"/>`
export const line = (d, c, w = 4, o = 1, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}" ${more}/>`
export const DEFS = '<defs><filter id="soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter><filter id="glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="6"/></filter></defs>'
export function leaf(x, y, long, wide, turn, col = C.새싹) {
  const d = `M0 0C${wide} ${-long * 0.15} ${wide * 1.1} ${-long * 0.75} 0 ${-long}C${-wide * 1.1} ${-long * 0.75} ${-wide} ${-long * 0.15} 0 0z`
  return `<g transform="translate(${x} ${y}) rotate(${turn})">${blob(d, col, { deep: 0.45 })}${line(`M0 -4C${wide * 0.12} ${-long * 0.3} 0 ${-long * 0.6} 0 ${-long * 0.8}`, col[2], 2.2, 0.5)}</g>`
}
