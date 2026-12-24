// 시트와 모델 비교. TORI_SHOTS=<찍은 폴더> node art/sheets/png.mjs compare 1960 1120 <나올 파일>
import { readFileSync } from 'node:fs'
import { DEFS } from './draw.mjs'
import { figure, top, under } from './otter.mjs'
const pic = (n) => `data:image/png;base64,${readFileSync(`${process.env.TORI_SHOTS}/r-${n}.png`, 'base64')}`
const two = (f, x, w, type = 'png') => `<image x="${x}" y="800" width="${w}" height="300" preserveAspectRatio="xMidYMin slice" href="data:image/${type};base64,${readFileSync(`${process.env.TORI_SHOTS}/${f}`, 'base64')}"/>`
const V = [['front', '앞', figure(0)], ['side', '옆', figure(Math.PI / 2)], ['back', '뒤', figure(Math.PI)], ['q', '비스듬히', figure(0.62)], ['top', '위', top], ['under', '아래', under], ['open', '기본 자세', figure(0, '보통', '벌림')]], W = 272, k = W / 440
const cell = ([n, t, g], i) => { const x = 28 + i * W, m = x + W / 2, flat = n === 'top' || n === 'under'
  return `<text x="${m}" y="92" text-anchor="middle" font-size="22" font-weight="700">${t}</text><g transform="translate(${m} ${flat ? 330 : 420}) scale(${k})">${g}</g><image x="${x}" y="446" width="${W}" height="${W * 1.12}" href="${pic(n)}"/>` }
console.log(`<!doctype html><meta charset="utf-8"><body style="margin:0"><svg width="1960" height="1120" viewBox="0 0 1960 1120" font-family="IBM Plex Sans KR,Malgun Gothic,sans-serif" fill="#173E48">${DEFS}<rect width="1960" height="1120" fill="#F3EBD6"/><rect x="14" y="14" width="1932" height="1092" rx="26" fill="#FFFBF0"/><text x="38" y="54" font-size="24" font-weight="700">위는 시트, 아래는 모델</text>${V.map(cell).join('')}
<image x="40" y="766" width="330" height="330" href="${pic('game')}"/><text x="380" y="800" font-size="20" font-weight="700">게임 자세</text>${[110, 70].map((v, i) => `<image x="${380 + i * 110}" y="${1000 - v}" width="${v}" height="${v}" href="${pic('game')}"/>`).join('')}
${two('game.jpg', 590, 480, 'jpeg')}<text x="590" y="790" font-size="20" font-weight="700">실제 게임 화면</text>${two('tori.png', 1120, 300)}<text x="1120" y="790" font-size="20" font-weight="700">텍스처 한 장(1024)</text>${two('wire.png', 1480, 300)}<text x="1480" y="790" font-size="20" font-weight="700">면</text></svg>`)
