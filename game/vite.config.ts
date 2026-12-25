import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

const address = { host: '127.0.0.1', port: 5288, strictPort: true }

/** 서버와 연결이 끊겨도 다시 켜지도록, 만들어진 파일을 모두 담아 두는 서비스 워커를 만든다. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    closeBundle() {
      const files = readdirSync('dist', { recursive: true }).map((each) => String(each).replaceAll('\\', '/'))
        .filter((each) => !['sw.js', 'share.jpg'].includes(each) && statSync(join('dist', each)).isFile()).sort()
      const hash = createHash('sha256')
      for (const file of files) hash.update(file).update(readFileSync(join('dist', file)))
      const text = readFileSync('src/sw.js', 'utf8')
        .replace('__NAME__', `island-${hash.digest('hex').slice(0, 12)}`)
        .replace('__FILES__', JSON.stringify(['./', ...files]))
      writeFileSync('dist/sw.js', text)
    }
  }
}

export default defineConfig({
  base: './',
  server: address,
  preview: address,
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['pyodide'] },
  plugins: [offline()]
})
