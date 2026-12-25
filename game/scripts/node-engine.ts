// 브라우저와 같은 파일로 Node에서 섬을 띄운다. 시계는 부르는 쪽이 돌린다.
import { readFileSync } from 'node:fs'
import { Worker } from 'node:worker_threads'
import { loadPyodide } from 'pyodide'
import { blockingPlayer, type PythonWorker } from '../engine/blocking-player.ts'
import type { Island } from '../engine/island.ts'
import { canPause, pythonPlayer } from '../engine/python-player.ts'
import { Session, type Player } from '../engine/session.ts'
import { World } from '../engine/world.ts'

const read = (name: string) => readFileSync(new URL(`../engine/python/${name}`, import.meta.url), 'utf8')

export async function pausing() {
  const python = await loadPyodide({ jsglobals: Object.create(null) as object, env: { PYTHONHASHSEED: '0', HOME: '/home/pyodide' } })
  return pythonPlayer(python, { 'player.py': read('player.py'), 'explain.py': read('../../src/content/explain.py') })
}

export const blocking = () => blockingPlayer(nodeWorker)

function nodeWorker(): PythonWorker {
  const inner = new Worker(new URL('./node-python.worker.ts', import.meta.url))
  const worker: PythonWorker = { onmessage: null, onerror: null, postMessage: (memory) => inner.postMessage(memory) }
  inner.on('message', (data) => worker.onmessage?.({ data }))
  inner.on('error', (error) => worker.onerror?.(error))
  return worker
}

/** NO_JSPI=1이면 JSPI가 없는 브라우저의 길로 돈다. */
export const player: Player = canPause() && !process.env.NO_JSPI ? await pausing() : blocking()

export function open(): Session<World>
export function open<I extends Island>(island: I): Session<I>
export function open(island: Island = new World()) { return new Session(island, player) }
