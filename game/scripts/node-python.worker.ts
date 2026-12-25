// JSPI 없이 도는 길을 Node에서 시험할 때 쓰는 파이썬 Worker
import { readFileSync } from 'node:fs'
import { parentPort } from 'node:worker_threads'
import { loadPyodide } from 'pyodide'
import { serve } from '../engine/python-block.ts'

const read = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8')
parentPort!.once('message', async (memory: SharedArrayBuffer) => {
  const python = await loadPyodide({ jsglobals: Object.create(null) as object, env: { PYTHONHASHSEED: '0', HOME: '/home/pyodide' } })
  serve(python, { 'player.py': read('../engine/python/player.py'), 'explain.py': read('../src/content/explain.py') }, memory, (message) => parentPort!.postMessage(message))
})
