// 규칙(engine)과 그림(view)이 함께 쓰는 약속입니다. 그림은 규칙을 모르고, 규칙은 그림을 모릅니다.

/** path는 걸어 다니는 길, rock은 지나갈 수 없는 바위, water는 물에 잠긴 길입니다. */
export type Ground = 'soil' | 'path' | 'rock' | 'water'
export type Direction = 'n' | 'e' | 's' | 'w'

export type Tile = {
  /** 왼쪽 위가 (0, 0). x는 동쪽(e)으로, y는 남쪽(s)으로 갈수록 커집니다. */
  x: number
  y: number
  ground: Ground
  /** growth는 0~1이고 1이면 다 자란 것입니다. */
  crop: null | { kind: string; growth: number }
}

export type Robot = {
  id: number
  x: number
  y: number
  dir: Direction
  doing: 'idle' | 'move' | 'plant' | 'harvest' | 'fail' | 'think' | 'pick' | 'give'
  /** 들고 있는 소포의 수 */
  load?: number
}

/** name은 문패에 적힌 이름입니다. */
export type Building = { kind: string; x: number; y: number; level: number; name?: string }

export type IslandState = {
  /** 섬이 시작된 뒤 흐른 시간(ms) */
  time: number
  width: number
  height: number
  tiles: Tile[]
  robots: Robot[]
  buildings: Building[]
  decor: string[]
  /** 하루 중 어디쯤인지. 0~1 */
  dayPart: number
}

export type IslandEvent = {
  /** 일어난 시각(ms). IslandState.time과 같은 시계입니다. */
  at: number
  type: 'move' | 'plant' | 'harvest' | 'fail' | 'grow' | 'build' | 'expand' | 'order' | 'think' | 'pick' | 'give' | 'tide'
  robot?: number
  x?: number
  y?: number
  kind?: string
  amount?: number
  /** 해류를 탈 때 떠내려간 물길 */
  lane?: number
  /** 황금 작물이라 값을 몇 배로 받았습니다. */
  lucky?: boolean
  /** 행동을 마쳤을 때 들고 있는 소포의 수 */
  load?: number
  /** 이 행동에 걸리는 시간(ms) */
  ms?: number
}

export interface IslandView {
  /** 전체 상태를 맞춥니다. 처음 한 번과 땅·건물이 바뀔 때, 그리고 가끔 어긋남을 고칠 때 부릅니다. */
  setState(state: IslandState): void
  /** 방금 시작한 행동을 움직임으로 보여 줍니다. move의 x, y는 도착할 칸입니다. */
  play(events: IslandEvent[]): void
  resize(): void
  focus(x: number, y: number): void
  setQuality(quality: 'low' | 'high'): void
  dispose(): void
  onPick(callback: (x: number, y: number) => void): void
}

export type CreateIslandView = (host: HTMLElement) => IslandView
