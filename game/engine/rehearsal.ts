// 섬을 복사해 그 위에서만 코드를 돌려 본다. 명령은 기다리지 않고 바로 끝나고, 진짜 섬의 시계와 저장은 그대로다.
import { Refused, type Island, type Saved } from './island.ts'
import { openIsland } from './islands.ts'
import { LINES_WITHOUT_COMMAND, SEED } from './numbers.ts'
import { answerText } from './session.ts'
import { Town } from './town.ts'

/** 코드가 부른 명령 하나와 그 결과 */
export type Did = { name: string; args: string; gives?: string; earned: number; ms: number; /** 안 된 까닭의 이름 */ fail?: string }
/** 첫 섬은 밭의 칸마다 [작물, 다 자랐는지], 갈림길 섬은 들고 있는 소포 */
export type Scene = { x: number; y: number } & ({ width: number; crops: [string, boolean][] } | { held: string[] })

const PYTHON: Record<string, string> = { true: 'True', false: 'False', null: 'None' }

export class Rehearsal {
  readonly seed = SEED
  readonly lineLimit = LINES_WITHOUT_COMMAND
  private world: Island
  private robot: number
  private did: Did[] = []

  constructor(saved: Saved | null, robot: number) {
    this.world = openIsland(saved)
    // 방금 온 친구는 마지막 저장에 아직 없을 수 있다.
    this.robot = this.world.robots[robot] ? robot : 0
    this.world.begin(this.robot)
  }

  commands() { return JSON.stringify(this.world.commands) }
  values() { return JSON.stringify(this.world.values()) }

  /** 답은 섬에서와 같은 글자로 준다. */
  command(_: number, name: string, args: string, _line?: number | null, lines = 0) {
    const { world } = this, from = world.time, coins = world.coins
    world.time += Math.round((lines * world.thinkMs) / 1000)
    let value: unknown
    try {
      const doing = world.command(this.robot, name, JSON.parse(args))
      let step = doing.next()
      for (; !step.done; step = doing.next()) world.time += step.value
      value = step.value
    } catch (error) {
      if (!(error instanceof Refused)) throw error
      value = error
    }
    const fail = world.takeEvents().find((each) => each.type === 'fail')?.kind
    this.did.push({
      name, args: args.slice(1, -1).replaceAll(',', ', '), earned: world.coins - coins, ms: world.time - from, ...(fail && { fail }),
      ...(String(value) in PYTHON && value !== null && value !== undefined ? { gives: PYTHON[String(value)] } : typeof value === 'number' || typeof value === 'string' ? { gives: JSON.stringify(value) } : {})
    })
    return answerText(value)
  }

  /** 앞서 물어본 뒤로 한 일. 없으면 null */
  news() {
    if (!this.did.length) return null
    const news = JSON.stringify({ did: this.did, scene: this.scene() })
    this.did = []
    return news
  }

  first() { return JSON.stringify(this.scene()) }

  private scene(): Scene {
    const { world } = this, { x, y } = world.robots[this.robot]
    if (world instanceof Town) return { x, y, held: world.held[this.robot].map(({ home }) => home) }
    const { width, tiles } = world.state()
    return { x, y, width, crops: tiles.map(({ crop }) => [crop!.kind, crop!.growth >= 1]) }
  }
}
