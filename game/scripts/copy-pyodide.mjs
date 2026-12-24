// 파이썬 실행 파일을 CDN 대신 우리 주소에서 내려받게 public으로 복사한다.
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const from = dirname(fileURLToPath(import.meta.resolve('pyodide')))
const to = join(dirname(fileURLToPath(import.meta.url)), '../public/pyodide')
mkdirSync(to, { recursive: true })
for (const name of ['pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
  copyFileSync(join(from, name), join(to, name))
}
