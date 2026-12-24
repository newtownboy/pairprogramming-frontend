// 갈림길 섬의 숫자. 바꾼 뒤에는 `node scripts/play-town.ts`로 수입을 다시 잰다.
import type { Upgrade } from './island.ts'

/** 행동에 걸리는 시간(ms). 첫 섬과 빠르기를 맞췄다. */
export const MS = { step: 450, bump: 500, hand: 500, look: 100 }

/** 파이썬 1,000줄을 도는 데 드는 섬 시간(ms) */
export const THINK = 200

/** 튼튼한 신발을 신으면 걷는 시간에 곱한다. */
export const SHOES = 0.72

/** 물에 잠긴 길은 헤엄쳐서 이만큼 느리다. 막지 않는 까닭: 막으면 외운 길로 다니던 코드가 길 한가운데 서서 다시는 못 움직인다. */
export const SWIM = 4

/** 물때: 마을을 넓힌 뒤 every마다 바뀐다. 처음 every 동안은 물이 차지 않는다. share: 새 땅의 길 가운데 잠기는 몫 */
export const TIDE = { every: 240000, share: 0.16 }

/** 배가 오는 사이(ms). 가져간 자리만 새 소포로 채우고, 남은 소포는 그대로 기다린다. */
export const SHIP = 60000

/** 배달 가방에 담을 수 있는 무게. 가방이 없으면 무게와 상관없이 하나만 든다. */
export const BAG = 10

/**
 * 마을의 크기. 넓혀도 앞의 땅과 집은 그대로라서 전에 짠 코드가 계속 돈다.
 * parcels: 집마다 부두에서 기다리는 소포의 수. price: 새로 생긴 집의 소포 값. 먼 집일수록 비싸야 넓힌 보람이 있다.
 */
export const RINGS = [
  { id: 'town1', width: 9, height: 7, homes: 4, parcels: 3, price: [5, 15] },
  { id: 'town2', width: 15, height: 11, homes: 4, parcels: 3, price: [25, 75] },
  { id: 'town3', width: 21, height: 15, homes: 6, parcels: 3, price: [60, 180] }
]
export const WEIGHT = [1, 5]

/**
 * 첫 마을은 손으로 그렸다. 난이도가 집마다 하나씩 오른다.
 * A는 옆으로 곧장, B는 아래로 곧장, C는 한 번 꺾고, D는 갈림길과 막다른 길을 지난다. for 하나로 A와 B를, 둘로 C를 다녀올 수 있다.
 */
export const FIRST = [
  '....A....',
  '.###.###.',
  '.#.....#.',
  '.#.###.##',
  'B...C#D..',
  '##.###.##',
  '.....#...'
]

export const FRIENDS = ['토리', '보리', '나리']

export const UPGRADES: Upgrade[] = [
  { id: 'town2', name: '마을 넓히기', text: '새 집 넷이 생겨요. 멀지만 소포 값이 비싸요.', cost: 200, group: 'field' },
  { id: 'map', name: '지도', text: '`town()`으로 마을의 길을 한꺼번에 볼 수 있어요.', cost: 350, group: 'command', needs: ['town2'], commands: ['town'] },
  { id: 'shoes', name: '튼튼한 신발', text: '걷는 시간이 28% 줄어요.', cost: 500, group: 'robot' },
  { id: 'bag', name: '배달 가방', text: `소포를 무게 ${BAG}까지 여러 개 담을 수 있어요.`, cost: 1200, group: 'robot', needs: ['map'] },
  { id: 'bori', name: '친구 보리', text: '함께 배달할 친구가 와요. 코드도 따로 짤 수 있어요.', cost: 1800, group: 'robot', needs: ['map'], friend: 1 },
  { id: 'town3', name: '큰 마을', text: '새 집 여섯이 생겨요. 더 멀고 소포 값도 더 비싸요.', cost: 2500, group: 'field', needs: ['bag'] },
  { id: 'nari', name: '친구 나리', text: '셋이 함께 배달해요. 맡을 집을 나누면 더 좋아요.', cost: 4500, group: 'robot', needs: ['bori'], friend: 2 }
]
