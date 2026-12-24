import type { PyodideInterface } from 'pyodide'
import { SEED } from './numbers.ts'
import type { Player } from './session.ts'

/** 파이썬으로 짠 코드를 돌린다. 명령에서 멈추는 데 JSPI(run_sync)를 쓴다. */
export function pythonPlayer(python: PyodideInterface, files: Record<string, string>): Player {
  python.FS.mkdirTree('/engine')
  for (const [name, text] of Object.entries(files)) python.FS.writeFile(`/engine/${name}`, text)
  python.runPython('import sys; sys.path.insert(0, "/engine")')
  const player = python.pyimport('player')
  return {
    check: (code) => player.check(code),
    play: (robot, code, host) =>
      player.play.callPromising(robot, code, JSON.stringify(host.commands), JSON.stringify(host.values()), SEED, host.lineLimit, host),
    update: (robot, values) => player.update(robot, JSON.stringify(values))
  }
}

export const canPause = () => 'Suspending' in WebAssembly
