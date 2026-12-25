import type { PyodideInterface } from 'pyodide'
import { Mailbox } from './mailbox.ts'
import { SEED } from './numbers.ts'
import { openPlayer } from './python-player.ts'

/** 섬에서 파이썬 Worker로 */
export type ToPython =
  | { type: 'check'; id: number; code: string }
  | { type: 'play'; id: number; robot: number; code: string; commands: string[]; values: Record<string, unknown>; lineLimit: number }
  | { type: 'answer'; text: string }
  | { type: 'update'; robot: number; values: Record<string, unknown> }
/** 파이썬 Worker에서 섬으로 */
export type FromPython =
  | { type: 'ready' }
  | { type: 'broken'; message: string }
  | { type: 'checked' | 'done'; id: number; result: string | null }
  | { type: 'command'; id: number; name: string; args: string; line: number | null; lines: number }
  | { type: 'say'; id: number; text: string }

/**
 * 친구 하나의 파이썬을 돌린다. 명령을 부르면 답이 올 때까지 이 Worker를 통째로 멈춘다.
 * 끝나지 않는 함수라서, 부른 뒤로 이 Worker는 우편함으로만 말을 듣는다.
 */
export function serve(python: PyodideInterface, files: Record<string, string>, memory: SharedArrayBuffer, send: (message: FromPython) => void): never {
  const mail = new Mailbox<ToPython>(memory)
  const player = openPlayer(python, files)
  const waiting: ToPython[] = []

  /** 코드가 멈춰 있는 동안에도 할 수 있는 일. 답과 새 코드는 돌려준다. */
  function next(): ToPython & { type: 'play' | 'answer' } {
    for (;;) {
      if (!waiting.length) waiting.push(...mail.take())
      const message = waiting.shift()!
      if (message.type === 'check') send({ type: 'checked', id: message.id, result: player.check(message.code) ?? null })
      else if (message.type === 'update') player.update(message.robot, JSON.stringify(message.values))
      else return message
    }
  }

  send({ type: 'ready' })
  for (;;) {
    const message = next()
    if (message.type !== 'play') continue
    const { id, robot, code, commands, values, lineLimit } = message
    const host = {
      say: (_: number, text: string) => send({ type: 'say', id, text }),
      command(_: number, name: string, args: string, line: number | null | undefined, lines: number) {
        send({ type: 'command', id, name, args, line: line ?? null, lines })
        for (;;) {
          const answer = next()
          if (answer.type === 'answer') return answer.text
        }
      }
    }
    send({ type: 'done', id, result: player.play(robot, code, JSON.stringify(commands), JSON.stringify(values), SEED, lineLimit, host) ?? null })
  }
}
