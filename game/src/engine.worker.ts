import { passGoals, type Island } from '../engine/island.ts'
import { kindOf, openIsland } from '../engine/islands.ts'
import { AWAY, COMPARE } from '../engine/numbers.ts'
import { blockingPlayer } from '../engine/blocking-player.ts'
import { canBlock, canPause, pythonPlayer } from '../engine/python-player.ts'
import { riverOf, riverTrial, smallRiverOf, shipOrder, shipTrial } from '../engine/daily.ts'
import { Session, type Player } from '../engine/session.ts'
import { Town } from '../engine/town.ts'
import { runTrial } from '../engine/trial.ts'
import { World } from '../engine/world.ts'
import explain from './content/explain.py?raw'
import player from '../engine/python/player.py?raw'
import type { FromWorker, Status, ToWorker } from './messages.ts'
import { startPython } from './python.ts'

const TICK = 100
/** 이보다 오래 멈춰 있었으면 따라잡지 않는다. */
const MOST_BEHIND = 3000

const post = self.postMessage.bind(self)
const send = (message: FromWorker) => post(message)

/** 친구의 파이썬이 켜질 때까지 기다리는 ready는 파이썬을 친구마다 따로 켤 때만 있다. */
async function openRunner(): Promise<Player & { ready?(robot: number): Promise<void> }> {
  if (canPause()) return pythonPlayer(await startPython(), { 'player.py': player, 'explain.py': explain })
  if (!canBlock()) throw new Error('no-jspi')
  const runner = blockingPlayer(() => new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' }))
  await runner.ready(0)
  return runner
}

async function start() {
  const runner = await openRunner()
  let game: Session<Island>
  let kind = kindOf(null)
  let comparing: { robot: number; at: number; before: number; goal: number; again?: boolean } | null = null
  let last = performance.now()
  let nextState = 0
  let nextSave = 0
  /** 떠나거나 새로 열 때마다 는다. 앞 섬의 시계가 남아 돌지 않게 한다. */
  let visit = 0

  const codeRate = (since?: number) => game.world instanceof World ? game.world.ownRate(since) : game.world.rate(since)

  async function apply(robot: number, code: string) {
    // 켜지는 동안에도 섬의 시계는 돌게, 다른 일을 막기 전에 기다린다.
    const mine = visit
    await runner.ready?.(robot)
    if (mine !== visit) return
    // 멈춰 있다가 다시 시작한 것은 코드가 나아진 것이 아니라서 견주지 않는다.
    const before = game.runners[robot].working === 'running' ? codeRate(comparing?.at) : 0
    const ok = await game.apply(robot, code)
    send({ type: 'applied', robot, ok })
    if (!ok) return
    comparing = { robot, at: game.world.time, before, goal: game.world.goal }
  }

  async function receive(message: ToWorker) {
    if (message.type === 'open') {
      visit++
      comparing = null
      nextState = nextSave = 0
      kind = kindOf(message.saved)
      const world = openIsland(message.saved)
      const awayCoins = world.away(message.awayMs, message.codes.some(Boolean))
      game = new Session(world, runner)
      await Promise.all(message.codes.map((code, robot) => code && game.runners[robot] && runner.ready?.(robot)))
      for (const [robot, code] of message.codes.entries()) if (code && game.runners[robot]) await game.apply(robot, code)
      last = performance.now()
      send({ type: 'ready', awayCoins })
      void tick(visit).catch(broke)
    } else if (message.type === 'leave') {
      visit++
      for (const robot of game.runners.keys()) await game.stop(robot)
      send({ type: 'left', saved: game.world.save() })
    } else if (message.type === 'apply') await apply(message.robot, message.code)
    else if (message.type === 'stop') { await runner.ready?.(message.robot); await game.stop(message.robot); comparing = null }
    else if (message.type === 'buy') {
      if (await game.buy(message.id)) {
        // 새 로봇이나 빠른 손 덕분에 는 것을 새 코드 덕분이라고 말하지 않는다.
        if (['robot', 'field', 'crop'].includes(kind.upgrades.find((each) => each.id === message.id)!.group)) comparing = null
        nextState = 0
        send({ type: 'bought', id: message.id })
      }
    } else if (message.type === 'order-done') {
      const amount = game.world instanceof World ? game.world.finishOrder() : 0
      nextState = 0
      if (amount) send({ type: 'rewarded', amount })
    } else if (message.type === 'mail-done') {
      const amount = game.world instanceof Town ? game.world.thank(message.id, message.amount) : 0
      nextState = nextSave = 0
      if (amount) send({ type: 'rewarded', amount, id: message.id })
    } else if (message.type === 'try') {
      const { of, day, number, code } = message
      const result = of !== 'ship' ? await runTrial(runner, riverTrial(of === 'small' ? smallRiverOf(day) : riverOf(day)), code) : await runTrial(runner, shipTrial(shipOrder(number)), code)
      send({ type: 'tried', of, day, number, result })
    }
  }

  async function tick(mine: number) {
    if (mine !== visit) return
    const now = performance.now()
    const gap = now - last
    last = now
    const { world } = game
    if (gap > AWAY.least) {
      const coins = world.away(gap, game.runners.some((each) => each.working === 'running'))
      if (coins) send({ type: 'woke', coins, ms: gap })
    }
    await game.advance(Math.min(gap, MOST_BEHIND))
    if (mine !== visit) return
    const ids = passGoals(world, kind.goals)
    if (ids.length) send({ type: 'passed', ids })
    if (comparing) compare(world, comparing)
    const events = world.takeEvents()
    const whole = now >= nextState
    if (whole) nextState = now + 1000
    const save = now >= nextSave
    if (save) nextSave = now + 2000
    send({ type: 'beat', events, status: status(), state: whole ? world.state() : undefined, saved: save ? world.save() : undefined })
    setTimeout(() => void tick(mine).catch(broke), TICK)
  }

  function compare(world: Island, now: NonNullable<typeof comparing>) {
    const { robot, at, before, goal, again } = now
    const wait = world.owned.has('wheat') || kind.id !== 'farm' ? COMPARE.slowCrops : COMPARE.berries
    if (world.time - at < wait * (again ? 2 : 1)) return
    const after = codeRate(Math.max(at, world.time - COMPARE.last)), slower = after < before
    // 바꿔 심는 동안에는 나은 코드도 잠시 덜 번다. 느려 보이면 그만큼 더 기다렸다가 다시 잰다.
    if (slower && !again) { now.again = true; return }
    comparing = null
    // 목표가 시킨 대로 고친 코드는 덜 벌어도 느려졌다고 말하지 않는다.
    const asked = slower && world.goal > goal
    if (before && !asked && game.runners[robot].working === 'running') send({ type: 'compared', robot, before, after })
  }

  function status(): Status {
    const { world } = game
    return {
      ...world.details(),
      time: world.time, coins: world.coins, rate: world.rate(comparing && world.time - comparing.at > 20000 ? comparing.at : 0),
      shop: world.shop(), owned: [...world.owned],
      goal: world.goal, progress: kind.goals[world.goal]?.count?.(world) ?? null,
      robots: game.runners.map(({ working, problem, line, output }, i) => ({ name: kind.friends[i], working, problem, line, output }))
    }
  }

  const broke = (error: unknown) => send({ type: 'broken', message: String(error) })
  onmessage = ({ data }: MessageEvent<ToWorker>) => void receive(data).catch(broke)
  send({ type: 'ready', awayCoins: -1 })
}

start().catch((error) => send({ type: 'broken', message: String(error) }))
