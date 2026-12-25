// 섬 확인 화면. art.html?scene=first|big|night|record|order|max|town(&size=0|1|2 마을 크기, &tide=1 물때)  (&n=5 밭 크기, &p=0.7 시각, &pad=600 오른쪽이 가려진 만큼, &still=1 멈춤)
import { createIslandView } from './index.ts'
import type { Direction, IslandEvent, IslandState, Tile } from '../shared/island.ts'
import { makeMap, wetSpots } from '../../engine/town-map.ts'
import { SEED } from '../../engine/numbers.ts'

const q = new URLSearchParams(location.search), scene = q.get('scene') ?? 'big'
const N = { first: 3, max: 20 }[scene] ?? Number(q.get('n') ?? 8), H = scene === 'first' ? 1 : N
const kinds = scene === 'first' ? ['berry'] : ['wheat', 'wheat', 'carrot', 'pumpkin', 'berry', 'grape', 'sunflower', 'wheat']
if (q.get('six')) kinds.splice(0, 9, 'berry', 'wheat', 'carrot', 'pumpkin', 'grape', 'sunflower')
const rich = scene !== 'first'
const tiles: Tile[] = []
for (let y = 0; y < H; y++) for (let x = 0; x < N; x++) {
  const ground = rich && (x * 7 + y * 13) % 29 === 5 ? 'rock' : rich && x === N - 1 && y === 1 ? 'water' : 'soil'
  const g = ((x * 37 + y * 17) % 10) / 10
  tiles.push({ x, y, ground, crop: ground === 'soil' && (rich || x < 3) ? { kind: kinds[y % kinds.length], growth: g > 0.35 ? 1 : g * 2.4 } : null })
}
const spots: [number, number, Direction][] = scene === 'first' || N < 7 ? [[0, 0, 's']] : [[3, 3, 's'], [N - 2, 5, 'e'], [1, 6, 's']]
const state: IslandState = {
  time: 0, width: N, height: H, tiles,
  robots: spots.map(([x, y, dir], id) => ({ id, x, y, dir, doing: 'idle' })),
  buildings: rich ? [{ kind: 'house', x: -2.1, y: 1.4, level: 2 }, { kind: 'windmill', x: 1.8, y: -2.3, level: 1 }, { kind: 'barn', x: 5.2, y: -2.2, level: 2 }, ...(scene === 'max' ? [{ kind: 'lighthouse', x: 12, y: -3, level: 1 }, { kind: 'lookout', x: 17, y: -2.5, level: 1 }] : [{ kind: 'lighthouse', x: -2.3, y: N * 0.7, level: q.has('dark') ? 0 : 1 }])] : [{ kind: 'house', x: -2, y: 1, level: 1 }, { kind: 'lighthouse', x: -2, y: -2, level: 0 }],
  decor: rich ? ['fence', 'lamp', 'flag', 'bench', 'flowers', 'sheep'] : [],
  dayPart: Number(q.get('p') ?? (scene === 'night' ? 0.92 : scene === 'first' ? 0.36 : 0.67))
}

/** 진짜 규칙의 지도로 갈림길 섬을 채웁니다. */
function toTown(size: number) {
  const map = makeMap(size, SEED), wet = wetSpots(map, Number(q.get('tide') ?? 0), SEED), key = (x: number, y: number) => `${x},${y}`
  const spots = [...map.open].map((each) => each.split(',').map(Number)), near = q.has('close') ? 0 : 1
  state.width = map.width; state.height = map.height
  state.tiles = Array.from({ length: map.width * map.height }, (_, i) => { const x = i % map.width, y = Math.floor(i / map.width); return { x, y, ground: !map.open.has(key(x, y)) ? 'rock' : wet.has(key(x, y)) ? 'water' : 'path', crop: null } })
  state.buildings = [{ kind: 'dock', x: 0, y: 0, level: 1 }, ...map.homes.map(({ name, x, y }) => ({ kind: 'home', name, x, y, level: 1 }))]
  state.decor = (q.get('decor') ?? '').split(',').filter(Boolean)
  state.robots = [0, 1, 2].slice(0, size + 1).map((id) => { const [x, y] = spots[Math.floor(spots.length * (0.15 + id * 0.3 * near)) + id]; return { id, x, y, dir: 's', doing: 'idle' } })
}
if (scene === 'town') toTown(Number(q.get('size') ?? 0))

const host = document.createElement('div')
host.style.cssText = 'position:fixed;inset:0'
document.body.append(host)
const view = createIslandView(host)
view.setState(state)
// pad=600이면 오른쪽 코드 칸이 가린 것처럼 봅니다.
view.setInsets({ right: Number(q.get('pad') ?? 0) })
if (q.get('guest')) view.setGuest(q.get('guest'))
if (scene === 'order' || q.has('order')) view.play([{ at: 0, type: 'order' }])

// 거둔 합과 닿은 합이 같은지 셉니다. &purse=0이면 날아갈 자리가 없는 때입니다.
const money = { sent: 0, landed: 0, calls: 0 }
const PRICE: Record<string, number> = { berry: 10, wheat: 24, carrot: 60, pumpkin: 420, grape: 160, sunflower: 90 }
if (q.get('purse') !== '0') view.setPurse(() => ({ x: 90, y: 40 }))
view.onLand((n) => { money.landed += n; money.calls++ })

// 가짜 놀이: 옆 칸으로 가서 거두고 심기를 되풀이합니다.
const bots = state.robots.map((r, i) => ({ id: r.id, x: r.x, y: r.y, step: i, way: 1 }))
const cell = (x: number, y: number) => state.tiles.find((t) => t.x === x && t.y === y)
let still = q.has('still')
// 마을에서는 막히지 않은 옆 칸으로 쉬지 않고 걷습니다.
function stroll() {
  const walk = (x: number, y: number) => { const g = cell(x, y)?.ground; return g === 'path' || g === 'water' }
  view.play(state.robots.map((r) => {
    const ways = ([[1, 0, 'e'], [0, 1, 's'], [-1, 0, 'w'], [0, -1, 'n']] as const).filter(([dx, dy]) => walk(r.x + dx, r.y + dy))
    const [dx, dy, dir] = ways.find((w) => w[2] === r.dir && Math.random() < 0.8) ?? ways[Math.floor(Math.random() * ways.length)]
    r.x += dx; r.y += dy; r.dir = dir
    return { at: 0, type: 'move', robot: r.id, x: r.x, y: r.y, ms: 420 }
  }))
  view.setState(structuredClone(state))
}
setInterval(() => {
  if (document.hidden || still) return
  if (scene === 'town') return stroll()
  const events: IslandEvent[] = []
  for (const b of bots) {
    const t = cell(b.x, b.y)!, e = { at: 0, robot: b.id, x: b.x, y: b.y, ms: 420 }
    if (b.step % 3 === 0) {
      const nx = b.x + b.way, next = cell(nx, b.y)
      if (!next || next.ground === 'rock' || next.ground === 'water') { b.way *= -1; if (next?.ground === 'rock') { events.push({ ...e, type: 'fail' }) } }
      else { b.x = nx; events.push({ ...e, x: nx, type: 'move' }) }
    } else if (b.step % 3 === 1 && t.crop && t.crop.growth >= 1) { events.push({ ...e, type: 'harvest', kind: t.crop.kind, amount: PRICE[t.crop.kind] ?? 10 }); money.sent += PRICE[t.crop.kind] ?? 10; t.crop = null }
    else if (b.step % 3 === 2 && !t.crop && t.ground === 'soil') { const kind = kinds[b.y % kinds.length]; t.crop = { kind, growth: 0 }; events.push({ ...e, type: 'plant', kind }) }
    b.step++
    const r = state.robots.find((r) => r.id === b.id)!
    r.x = b.x; r.y = b.y; if (events.at(-1)?.type === 'move') r.dir = b.way > 0 ? 'e' : 'w'
  }
  for (const t of state.tiles) if (t.crop && t.crop.growth < 1) t.crop.growth = Math.min(1, t.crop.growth + 0.09)
  view.play(events)
  view.setState(structuredClone(state))
}, 560)

function expand() {
  const n = state.width
  state.width = state.height = n + 2
  for (let y = 0; y < n + 2; y++) for (let x = 0; x < n + 2; x++) if (x >= n || y >= n) state.tiles.push({ x, y, ground: 'soil', crop: null })
  view.setState(structuredClone(state))
}
function lightUp() {
  state.buildings = state.buildings.map((b) => (b.kind === 'lighthouse' ? { ...b, level: 1 } : b))
  view.setState(structuredClone(state))
}
const record = () => view.celebrate()
if (scene === 'record') { setTimeout(record, 900); setInterval(record, 5200) }
Object.assign(window, { art: { view, state, toTown, expand, record, lightUp, money, freeze: () => { still = true }, stats: () => view.stats() } })
