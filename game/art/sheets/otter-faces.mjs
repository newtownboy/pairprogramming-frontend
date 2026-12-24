// 모델에 입힐 표정 여섯 칸(2×3). 한 칸은 x -102~102, 높이 150~286
import { DEFS } from './draw.mjs'
import { FACES, decal } from './otter.mjs'
console.log(`<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent}</style><svg width="1024" height="1024" viewBox="0 0 1024 1024" style="display:block">${DEFS}${FACES.map((f, i) => `<svg x="${(i % 2) * 512}" y="${Math.floor(i / 2) * 341}" width="512" height="341" viewBox="-102 -286 204 136" preserveAspectRatio="none">${decal(f)}</svg>`).join('')}</svg>`)
