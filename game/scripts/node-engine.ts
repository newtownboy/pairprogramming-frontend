// 브라우저와 같은 파일로 Node에서 섬을 띄운다. 시계는 부르는 쪽이 돌린다.
import { readFileSync } from 'node:fs'
import { loadPyodide } from 'pyodide'
import type { Island } from '../engine/island.ts'
import { pythonPlayer } from '../engine/python-player.ts'
import { Session } from '../engine/session.ts'
import { World } from '../engine/world.ts'

const read = (name: string) => readFileSync(new URL(`../engine/python/${name}`, import.meta.url), 'utf8')
const python = await loadPyodide({ jsglobals: Object.create(null) as object, env: { PYTHONHASHSEED: '0', HOME: '/home/pyodide' } })
const player = pythonPlayer(python, { 'player.py': read('player.py'), 'explain.py': read('../../src/content/explain.py') })

export function open(): Session<World>
export function open<I extends Island>(island: I): Session<I>
export function open(island: Island = new World()) { return new Session(island, player) }
