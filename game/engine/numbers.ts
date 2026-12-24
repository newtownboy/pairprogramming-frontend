// 놀이의 숫자는 모두 여기에 있다. 바꾼 뒤에는 `npm run play`로 시간표를 다시 잰다.

export type Kind = 'berry' | 'wheat' | 'carrot' | 'pumpkin' | 'grape' | 'sunflower'

export const SEED = 20

/** 행동에 걸리는 시간(ms) */
export const MS = {
  harvest: 900,
  plant: 500,
  step: 450,
  miss: 600, // 덜 익은 것을 거두려 할 때
  bump: 500, // 갈 수 없는 칸, 심을 수 없는 칸
  ripe: 100,
  ripeList: 300,
  refused: 100, // 받아 주지 않는 명령
  prices: 50
}

/** 빠른 손·빠른 발을 한 번 살 때마다 시간에 곱한다. */
export const FASTER = 0.72

/**
 * value: 하나에 받는 코인. grow: 자라는 시간(ms). 칸마다 GROW_SPREAD만큼 들쭉날쭉하다.
 * glut: 하나 팔 때마다 시세가 떨어지는 비율. 이것 때문에 한 가지만 파는 코드는 점점 느려진다.
 */
export const CROPS: Record<Kind, { name: string; value: number; grow: number; glut: number }> = {
  berry: { name: '산딸기', value: 10, grow: 4000, glut: 0.004 },
  wheat: { name: '밀', value: 30, grow: 14000, glut: 0.035 },
  carrot: { name: '당근', value: 50, grow: 19000, glut: 0.022 },
  pumpkin: { name: '호박', value: 70, grow: 26000, glut: 0.028 },
  grape: { name: '포도', value: 140, grow: 40000, glut: 0.03 },
  sunflower: { name: '해바라기', value: 240, grow: 55000, glut: 0.03 }
}
export const GROW_SPREAD = [0.7, 1.4]

/** 시세가 제값으로 돌아오는 빠르기(1초마다) */
export const RECOVER = 0.012
export const LOWEST_PRICE = 0.15

/**
 * 손님 배: 밀을 배운 뒤 first부터 every마다(jitter만큼 들쭉날쭉) 와서 lasts 동안 한 작물을 times배로 산다.
 * prices()를 보고 심는 코드는 저절로 따라가고, 아니어도 손해는 없다.
 */
export const FEAST = { first: 100000, every: 210000, jitter: 50000, lasts: 90000, times: 2 }

/** 황금 작물: 거둘 때 이 확률로 times배를 받는다. sure번째 수확에는 꼭 나온다. */
export const LUCKY = { chance: 1 / 45, times: 6, sure: 9 }

/** 꾸미기 하나마다 손님이 늘어 시세가 이만큼 더 빨리 돌아온다. */
export const DECOR_BONUS = 0.35

/**
 * 두 번째 빠른 손과 발은 시세도 돕는다. 이때쯤에는 빨리 거둘수록 값이 더 떨어져서, 시간만 줄이면 수입이 그대로다.
 * fresh: 하나 팔 때 떨어지는 비율에 곱한다. courier: 시세가 돌아오는 빠르기에 더한다.
 */
export const FRESH = 0.7
export const COURIER = 0.8

export type Upgrade = {
  id: string
  name: string
  /** 사면 무엇이 달라지는지 한 문장 */
  text: string
  cost: number
  group: 'command' | 'field' | 'robot' | 'crop' | 'decor' | 'dream'
  needs?: string[]
  /** 이 업그레이드로 쓸 수 있게 되는 명령 */
  commands?: string[]
}

export const FIELDS: Record<string, [number, number]> = { start: [3, 1], field2: [3, 3], field3: [5, 5], field4: [7, 7] }

export const UPGRADES: Upgrade[] = [
  { id: 'walk', name: '걷기', text: '`goto()`로 다른 칸에 걸어갈 수 있어요.', cost: 40, group: 'command', commands: ['goto'] },
  { id: 'flowers', name: '꽃밭', text: '꽃을 보러 손님이 와요. 떨어진 값이 더 빨리 돌아와요.', cost: 80, group: 'decor' },
  { id: 'hands1', name: '빠른 손', text: '거두고 심는 시간이 28% 줄어요.', cost: 120, group: 'robot' },
  { id: 'field2', name: '밭 3×3', text: '밭이 세 칸에서 아홉 칸이 돼요.', cost: 160, group: 'field', needs: ['walk'] },
  { id: 'legs1', name: '빠른 발', text: '걷는 시간이 28% 줄어요.', cost: 180, group: 'robot', needs: ['walk'] },
  { id: 'wheat', name: '밀 씨앗', text: '`plant()`로 산딸기보다 비싼 밀을 심을 수 있어요.', cost: 320, group: 'crop', needs: ['field2'], commands: ['plant'] },
  { id: 'magnifier', name: '돋보기', text: '`ripe()`로 익었는지 먼저 살펴볼 수 있어요.', cost: 260, group: 'command', needs: ['field2'], commands: ['ripe'] },
  { id: 'carrot', name: '당근 씨앗', text: '팔 것이 하나 늘어요. 번갈아 심으면 값이 덜 떨어져요.', cost: 480, group: 'crop', needs: ['wheat'] },
  { id: 'bench', name: '나무 벤치', text: '손님이 쉬어 가요. 떨어진 값이 더 빨리 돌아와요.', cost: 350, group: 'decor', needs: ['wheat'] },
  { id: 'field3', name: '밭 5×5', text: '밭이 스물다섯 칸이 돼요.', cost: 700, group: 'field', needs: ['field2'] },
  { id: 'pumpkin', name: '호박씨', text: '밀보다 비싸지만 오래 자라요.', cost: 650, group: 'crop', needs: ['wheat'] },
  { id: 'lookout', name: '전망대', text: '`ripe_list()`로 익은 칸을 한꺼번에 알 수 있어요.', cost: 1100, group: 'command', needs: ['magnifier'], commands: ['ripe_list'] },
  { id: 'hands2', name: '더 빠른 손', text: '거두고 심는 시간이 또 28% 줄고, 싱싱해서 값이 덜 떨어져요.', cost: 1600, group: 'robot', needs: ['hands1', 'wheat'] },
  { id: 'legs2', name: '더 빠른 발', text: '걷는 시간이 또 28% 줄고, 배달이 빨라 떨어진 값이 더 빨리 돌아와요.', cost: 1600, group: 'robot', needs: ['legs1', 'wheat'] },
  { id: 'market', name: '시세판', text: '`prices()`로 지금 무엇이 비싼지 알 수 있어요.', cost: 1500, group: 'command', needs: ['pumpkin'], commands: ['prices'] },
  { id: 'robot2', name: '친구 보리', text: '함께 일할 친구가 와요. 코드도 따로 짤 수 있어요.', cost: 1500, group: 'robot', needs: ['field3'] },
  { id: 'lamps', name: '밤 등불', text: '밤에도 손님이 와요. 떨어진 값이 더 빨리 돌아와요.', cost: 2200, group: 'decor', needs: ['field3'] },
  { id: 'grape', name: '포도 묘목', text: '가장 비싼 작물이에요. 가장 오래 자라요.', cost: 2200, group: 'crop', needs: ['pumpkin'] },
  { id: 'sheep', name: '양 두 마리', text: '양을 보러 손님이 와요. 떨어진 값이 더 빨리 돌아와요.', cost: 4000, group: 'decor', needs: ['lamps'] },
  { id: 'field4', name: '밭 7×7', text: '밭이 마흔아홉 칸이 돼요.', cost: 5000, group: 'field', needs: ['field3'] },
  { id: 'sunflower', name: '해바라기씨', text: '아주 비싸게 팔려요. 자라는 데 1분쯤 걸려요.', cost: 5500, group: 'crop', needs: ['grape'] },
  { id: 'robot3', name: '친구 나리', text: '셋이 함께 일해요. 맡을 줄을 나누면 더 좋아요.', cost: 7000, group: 'robot', needs: ['robot2', 'field4'] },
  { id: 'lighthouse', name: '등대 켜기', text: '꺼진 등대에 불을 밝혀 다음 섬을 찾아요.', cost: 20000, group: 'dream', needs: ['walk'] }
]

export const ROBOTS = ['토리', '보리', '나리']

/** 분당 수확량을 재는 구간(ms) */
export const RATE_WINDOW = 60000
/** 새 코드를 전과 견주기 전에 지켜보는 시간(ms). 오래 자라는 작물이 있으면 심은 것을 거둘 때까지 더 본다. last: 견줄 때 보는 마지막 구간 */
export const COMPARE = { berries: 30000, slowCrops: 80000, last: 45000 }

/** 자는 동안: 절반 속도로, 길어도 10분만큼만. 더 주면 앞의 목표가 시시해진다. */
export const AWAY = { pace: 0.5, limit: 10 * 60000, least: 60000 }

/** 급한 주문 배가 오는 때와 보상(지금 버는 것의 몇 분어치, 최소와 최대 코인). 늦게 풀어도 등대 값을 넘으면 안 된다. */
export const ORDER = { after: 'field3', minutes: 4, least: 1500, most: 6000 }

/** 명령 없이 지나갈 수 있는 줄 수. 넘으면 멈춘 반복으로 본다. */
export const LINES_WITHOUT_COMMAND = 1_000_000

/** 하루의 길이(ms) */
export const DAY = 240000
