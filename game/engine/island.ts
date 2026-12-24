// 섬이 갖춰야 할 모양. 시계와 파이썬(session.ts), 화면은 이것만 알고, 규칙은 섬마다 제 파일에 있다.
// 첫 섬은 world.ts, 두 번째 섬은 town.ts. 섬의 목록은 islands.ts에 있다.
import type { IslandEvent, IslandState, Robot } from '../src/shared/island.ts'

/** 명령은 걸리는 시간(ms)을 yield 하고, 끝나면 값을 return 한다. 안 되는 일은 False를 돌려주고, 잘못 쓴 것만 Refused를 던진다. */
export type Command = Generator<number, unknown, void>

/** 플레이어에게 보여 줄 오류. 이 오류가 나면 코드가 멈춘다. */
export class Refused extends Error {}

/** 명령의 답을 파이썬의 튜플 목록으로 보낼 때 감싼다. 예: new Tuples([[1, 0], [2, 0]]) → [(1, 0), (2, 0)] */
export class Tuples {
  list: unknown[][]
  constructor(list: unknown[][]) { this.list = list }
}

/** 섬에서 일하는 친구. busyUntil은 하던 일이 끝나는 시각이고, 시계(session.ts)가 적는다. */
export type Bot = Robot & { busyUntil: number }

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
  /** 이 업그레이드로 오는 친구의 번호 */
  friend?: number
}
export type ShopItem = Upgrade & { affordable: boolean }

/** 다음에 해 볼 일. 하나씩 차례로 보여 준다. 글과 힌트는 src/content/에 있다. */
export type Goal<I = Island> = {
  id: string
  done(island: I): boolean
  /** 셀 수 있는 목표면 지금까지와 끝 */
  count?(island: I): [now: number, need: number]
  /** 이 목표가 나온 때부터 세야 하면 여기서 처음으로 돌린다. */
  begin?(island: I): void
}

/** 저장에서 화면이 바로 읽는 것. 나머지는 섬마다 다르다. island가 없으면 첫 섬이다. */
export type Saved = { version: number; island?: string; time: number; coins: number; owned: string[]; goal: number }

export interface Island {
  /** 섬이 시작된 뒤 흐른 시간(ms). 시계가 바꾼다. */
  time: number
  /** 이 섬의 돈. 섬마다 따로 모은다. */
  coins: number
  owned: Set<string>
  /** 지금 목표의 번호 */
  goal: number
  robots: Bot[]
  /** 아직 화면에 보내지 않은 사건. 시계도 'think'를 여기에 넣는다. */
  events: IslandEvent[]

  /** 이 섬의 모든 명령. 아직 배우지 않은 것도 넣고, 부르면 command가 거절한다. */
  readonly commands: string[]
  /** 파이썬 1,000줄을 도는 데 드는 섬 시간(ms). 0이면 생각은 공짜다. */
  readonly thinkMs: number
  /** 코드에 처음부터 들어 있는 값. 가게에서 산 뒤에 다시 읽어 도는 코드에도 넣는다. */
  values(): Record<string, unknown>
  /** 명령을 시작한다. 모르거나 아직 못 쓰는 명령이면 Refused를 던진다. */
  command(robot: number, name: string, args: unknown[]): Command
  /** 이 친구가 새 코드를 시작한다. 코드마다 세는 것을 처음으로 돌린다. */
  begin(robot: number): void

  shop(): ShopItem[]
  buy(id: string): Upgrade | null
  /** 분당 수입. since 뒤만 본다. */
  rate(since?: number): number
  /** 자리를 비운 동안 번 것을 더하고 그 양을 돌려준다. */
  away(ms: number, working: boolean): number

  takeEvents(): IslandEvent[]
  /** 그림에 보낼 모습 */
  state(): IslandState
  /** 이 섬에만 있는 것(시세, 소포 등). 섬의 이름 아래에 담는다. 예: { town: { orders, tide } } */
  details(): Record<string, unknown>
  save(): Saved
}

/** 섬 하나를 이루는 것. islands.ts의 목록에 넣는다. */
export type IslandKind<I extends Island = Island> = {
  id: string
  name: string
  /** 돈의 이름. 예: 코인, 조개 */
  money: string
  /** 친구의 이름. 번호 순서대로 */
  friends: string[]
  /** 처음 왔을 때 코드 칸에 적혀 있는 코드 */
  firstCode: string
  upgrades: Upgrade[]
  goals: Goal<I>[]
  create(): I
  /** 깨졌거나 다른 판의 저장이면 오류를 던진다. */
  load(saved: Saved): I
}

/** 끝낸 목표를 넘기고 방금 끝낸 것들의 id를 돌려준다. */
export function passGoals<I extends Island>(island: I, goals: Goal<I>[]) {
  const passed: string[] = []
  while (goals[island.goal]?.done(island)) {
    passed.push(goals[island.goal++].id)
    goals[island.goal]?.begin?.(island)
  }
  return passed
}
