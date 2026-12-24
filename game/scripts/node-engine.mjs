// Pyodide를 Node에서 띄워 엔진을 올린다. 브라우저와 같은 파일을 쓴다.
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadPyodide } from 'pyodide'

export const root = join(dirname(fileURLToPath(import.meta.url)), '..')

export async function startEngine() {
  const python = await loadPyodide({ env: { PYTHONHASHSEED: '0', HOME: '/home/pyodide' } })
  const engine = join(root, 'engine')
  for (const file of readdirSync(engine, { recursive: true }).map(String)) {
    if (!file.endsWith('.py')) continue
    const target = '/engine/' + file.replaceAll('\\', '/')
    python.FS.mkdirTree(dirname(target))
    python.FS.writeFile(target, readFileSync(join(engine, file)))
  }
  python.runPython('import sys; sys.path.insert(0, "/engine")')
  const runJson = python.runPython('from island.runner import run_json; run_json')
  return { python, run: (request) => JSON.parse(runJson(JSON.stringify(request))) }
}
