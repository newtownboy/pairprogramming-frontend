import explain from './content/explain.py?raw'
import judge from '../engine/python/judge.py?raw'
import cases from '../problems/cases.py?raw'
import generate from '../problems/coupon-use/generate.py?raw'
import solution from '../problems/coupon-use/solution.py?raw'
import { startPython } from './python.ts'

const post = self.postMessage.bind(self)
const files = JSON.stringify({ 'cases.py': cases, 'generate.py': generate, 'solution.py': solution })

startPython().then((python) => {
  python.FS.mkdirTree('/engine')
  python.FS.writeFile('/engine/explain.py', explain)
  python.FS.writeFile('/engine/judge.py', judge)
  python.runPython('import sys; sys.path.insert(0, "/engine")')
  const run = python.pyimport('judge').judge
  onmessage = ({ data }) => {
    const begin = (index: number, total: number, limit: number) => post({ type: 'case', index, total, limitMs: limit * 1000 })
    post({ type: 'result', ...JSON.parse(run(data.code, data.function, JSON.stringify(data.examples), files, begin)) })
  }
  post({ type: 'ready' })
}).catch((error) => post({ type: 'broken', message: String(error) }))
