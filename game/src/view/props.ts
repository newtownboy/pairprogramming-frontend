// 작물, 나무, 건물의 모양. 모양은 art/world의 스크립트로 만들고, 여기서는 이름과 쓰임만 정합니다.
import * as THREE from 'three'
import { Kit, type Vec } from './geo.ts'
import { model } from './models.ts'

export const STAGES = 4

export const CROP_COLOR: Record<string, string> = { wheat: '#FFD05A', carrot: '#FF8330', pumpkin: '#F47C2A', sunflower: '#FFC93C', berry: '#E8425E', grape: '#9A58AE', corn: '#FFDB5C' }
export const cropKinds = Object.keys(CROP_COLOR)
/** 모르는 작물 이름도 빈칸으로 두지 않고 가진 모양 가운데 하나로 보여 줍니다. */
export const cropShape = (kind: string) => (cropKinds.includes(kind) ? kind : cropKinds[[...kind].reduce((a, c) => a + c.charCodeAt(0), 0) % cropKinds.length])
export const cropGeometry = (kind: string, stage: number) => model(stage === 0 ? 'sprout' : `${kind}${stage}`)

type Make = () => THREE.BufferGeometry
const make = (...names: string[]): Record<string, Make> => Object.fromEntries(names.map((n) => [n, () => model(n)]))

export const TILE: Record<string, Make> = { ...make('soil', 'grass', 'water'), rock: () => model('boulder'),
  // 밝은 모랫길. 칸을 셀 수 있게 가장자리에 틈을 조금 둡니다.
  path: () => new Kit().add(new THREE.BoxGeometry(0.95, 0.1, 0.95), '#D9B87C', { at: [0, 0.05, 0], top: '#F0D9A0' }).done()
}
export const NATURE: Record<string, Make> = make('round', 'pine', 'blossom', 'bush', 'tuft', 'flower', 'stone', 'crag')

/** 건물. body는 햇빛을 받고 glow는 밤에 켜지고 spin은 돕니다. */
export type House = { body: THREE.BufferGeometry; glow?: THREE.BufferGeometry; spin?: { g: THREE.BufferGeometry; at: Vec; axis: 'x' | 'y' | 'z'; speed: number } }

const HOUSES: Record<string, (level: number) => House> = {
  house: (level) => ({ body: model(level > 1 ? 'house2' : 'house1'), glow: model('house_glow') }),
  // 창고는 단계마다 조금씩 높아집니다.
  barn: (level) => { const h = (1 + level * 0.12) / 1.12; return { body: model('barn').scale(1, h, 1), glow: model('barn_glow').scale(1, h, 1) } },
  windmill: () => ({ body: model('windmill'), glow: model('windmill_glow'), spin: { g: model('windmill_spin'), at: [0, 1.88, 0.8], axis: 'z', speed: 0.9 } }),
  lighthouse: (level) => (level < 1 ? { body: model('lighthouse0') } : { body: model('lighthouse1'), glow: model('lighthouse_glow') }),
  lookout: () => ({ body: model('lookout'), glow: model('lookout_glow') }),
  market: () => ({ body: model('market'), glow: model('market_glow') }),
  post: () => ({ body: model('post'), glow: model('post_glow') })
}
const ALIAS: Record<string, string> = { storage: 'barn', warehouse: 'barn', silo: 'barn', mill: 'windmill', workshop: 'house', home: 'house', shop: 'market', postoffice: 'post', mail: 'post' }
export const buildingKinds = Object.keys(HOUSES)
export const buildingShape = (kind: string) => (kind in HOUSES ? kind : ALIAS[kind] ?? 'house')
export const buildHouse = (kind: string, level: number) => HOUSES[kind](level)

/** 급한 주문 배. guest에 돛 색 두 가지를 주면 손님 배가 됩니다. */
export const boat = (guest?: string[]) => {
  const [low, high] = guest ?? ['#F1E4C3', '#FFFDF2']
  return new Kit().raw(model(guest ? 'ship' : 'boat').toNonIndexed()).add(model('sail'), low, { top: high, soft: true }).done()
}

export const { dock, fence, lamp, flag, bench, gull, sheep, arch, islet, rowboat } = make('dock', 'fence', 'lamp', 'flag', 'bench', 'gull', 'sheep', 'arch', 'islet', 'rowboat')
export const lampGlow = () => model('lamp_glow')
