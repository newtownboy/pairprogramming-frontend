import player from '../engine/python/player.py?raw'
import { serve, type FromPython } from '../engine/python-block.ts'
import explain from './content/explain.py?raw'
import { startPython } from './python.ts'

// JSPI가 없는 브라우저에서 친구 하나의 파이썬을 돌린다.
const send: (message: FromPython) => void = self.postMessage.bind(self)

onmessage = ({ data }: MessageEvent<SharedArrayBuffer>) => {
  startPython()
    .then((python) => serve(python, { 'player.py': player, 'explain.py': explain }, data, send))
    .catch((error) => send({ type: 'broken', message: String(error) }))
}
