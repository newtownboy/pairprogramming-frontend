import tracer from '../engine/python/tracer.py?raw'
import explain from './content/explain.py?raw'
import { startPython } from './python.ts'

const post = self.postMessage.bind(self)

startPython().then((python) => {
  python.FS.mkdirTree('/engine')
  python.FS.writeFile('/engine/explain.py', explain)
  python.FS.writeFile('/engine/tracer.py', tracer)
  python.runPython('import sys; sys.path.insert(0, "/engine")')
  const run = python.pyimport('tracer').trace
  // 한 줄에서 멈춰 버려도 거기까지는 보이도록 단계마다 보낸다.
  onmessage = ({ data }) => post({ type: 'end', ...JSON.parse(run(data.code, data.function, JSON.stringify(data.args), (step: string) => post({ type: 'step', step }))) })
  post({ type: 'ready' })
}).catch((error) => post({ type: 'broken', message: String(error) }))
