// 앱 아이콘과 나눔 그림을 public/에 만듭니다. 개발 서버를 켜 두고: CHROME=<크롬 실행 파일> node art/app/build.mjs http://127.0.0.1:5288 [icon|share]
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bare, tile } from './face.mjs'

const [site, only] = process.argv.slice(2), out = new URL('../../public/', import.meta.url), sleep = (ms) => new Promise((done) => setTimeout(done, ms))
const profile = mkdtempSync(join(tmpdir(), 'app-art-')), port = 9401
const chrome = spawn(process.env.CHROME ?? 'chrome', ['--headless=new', `--remote-debugging-port=${port}`, '--enable-gpu', '--ignore-gpu-blocklist', '--no-first-run', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' })
try {
  let page
  for (let i = 0; i < 60 && !page; i++) { await sleep(250); try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((each) => each.type === 'page') } catch {} }
  const socket = new WebSocket(page.webSocketDebuggerUrl), waiting = new Map()
  await new Promise((done) => (socket.onopen = done))
  let id = 0
  socket.onmessage = (message) => { const { id, result, error } = JSON.parse(message.data); waiting.get(id)?.(result ?? { error }) }
  const send = (method, params = {}) => new Promise((done) => { waiting.set(++id, done); socket.send(JSON.stringify({ id, method, params })) })
  const shot = async (name, width, height, options) => {
    const { data, error } = await send('Page.captureScreenshot', options)
    if (!data) throw new Error(`${name}: ${JSON.stringify(error)}`)
    writeFileSync(new URL(name, out), Buffer.from(data, 'base64'))
    console.log(name, `${width}×${height}`, Buffer.from(data, 'base64').length)
  }
  const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  await send('Page.enable')
  if (only !== 'share') {
    writeFileSync(new URL('icon.svg', out), bare)
    await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })
    // 가장자리가 잘려도 되는 것은 가운데 80% 원 안에 얼굴이 다 들어갑니다.
    for (const [name, px, svg] of [['icon-192.png', 192, tile(0.86, 14)], ['icon-512.png', 512, tile(0.86, 14)], ['icon-maskable.png', 512, tile(0.68, 0)], ['apple-touch-icon.png', 180, tile(0.8, 0)]]) {
      await size(px, px)
      await send('Page.navigate', { url: 'data:text/html;base64,' + Buffer.from(`<body style="margin:0"><img style="display:block" width=${px} src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">`).toString('base64') })
      await sleep(500)
      await shot(name, px, px, { format: 'png' })
    }
    await send('Emulation.setDefaultBackgroundColorOverride')
  }
  if (only !== 'icon') {
    await size(1200, 630)
    await send('Page.navigate', { url: `${site}/art/app/share.html` })
    for (let i = 0; i < 80; i++) { await sleep(500); if ((await send('Runtime.evaluate', { expression: 'document.title' })).result?.value === 'ready') break }
    await shot('share.jpg', 1200, 630, { format: 'jpeg', quality: 86 })
  }
  void send('Browser.close')
} finally {
  chrome.kill()
  for (let i = 0; i < 12; i++) { await sleep(300); try { rmSync(profile, { recursive: true, force: true }); break } catch {} }
}
process.exit(0)
