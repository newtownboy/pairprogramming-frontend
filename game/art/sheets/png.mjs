// 시트를 PNG로 찍습니다. node art/sheets/png.mjs concepts 1280 800 나올파일.png [배율]
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const [name, w, h, out, k = '1'] = process.argv.slice(2), dir = mkdtempSync(join(tmpdir(), 'sheet-'))
const chrome = process.env.CHROME ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find(existsSync)
writeFileSync(join(dir, 'a.html'), execFileSync(process.execPath, [join(import.meta.dirname, `${name}.mjs`)], { maxBuffer: 1e8 }))
execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${join(dir, 'c')}`, `--window-size=${w},${h}`, `--force-device-scale-factor=${k}`, '--virtual-time-budget=1500', '--default-background-color=00000000', `--screenshot=${resolve(out)}`, pathToFileURL(join(dir, 'a.html')).href], { stdio: 'ignore', timeout: 40000 })
try { rmSync(dir, { recursive: true, force: true }) } catch {}
