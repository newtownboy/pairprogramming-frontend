import explain from './content/explain.py?raw'
import habits from '../engine/python/habits.py?raw'
import judge from '../engine/python/judge.py?raw'
import tracer from '../engine/python/tracer.py?raw'
import cases from '../problems/cases.py?raw'
import { again } from './again.ts'
import { startPython } from './python.ts'

const post = self.postMessage.bind(self)
const sources = import.meta.glob<string>(['../problems/*/generate.py', '../problems/*/solution.py'], { query: '?raw', import: 'default' })

/** 채점에 쓰는 파일. 고른 문제 것만 읽는다. */
async function filesOf(id: string) {
  const [generate, solution] = await again(() => Promise.all(['generate.py', 'solution.py'].map((name) => sources[`../problems/${id}/${name}`]())))
  return JSON.stringify({ 'cases.py': cases, 'generate.py': generate, 'solution.py': solution })
}

startPython().then((python) => {
  python.FS.mkdirTree('/engine')
  python.FS.writeFile('/engine/explain.py', explain)
  python.FS.writeFile('/engine/judge.py', judge)
  python.FS.writeFile('/engine/habits.py', habits)
  python.FS.writeFile('/engine/tracer.py', tracer)
  python.runPython('import sys; sys.path.insert(0, "/engine")')
  const run = python.pyimport('judge').judge, read = python.pyimport('habits').read
  onmessage = async ({ data }) => {
    // 한 단계씩 보기도 여기서 돈다. 한 줄에서 멈춰 버려도 거기까지는 보이도록 단계마다 보낸다.
    if (data.type === 'trace') return post({ type: 'end', ...JSON.parse(python.pyimport('tracer').trace(data.code, data.function, JSON.stringify(data.args), (step: string) => post({ type: 'step', step }))) })
    const files = await filesOf(data.id).catch(() => null)
    if (!files) return post({ type: 'broken', message: '채점 파일을 읽지 못함' })
    // 이름표를 못 뽑아도 채점은 한다.
    const reading = (verdict: string) => { try { return JSON.parse(read(data.code, 'letter', verdict, data.statement)) } catch { return { labels: [], habits: [] } } }
    // 시간이 넘으면 이 Worker를 끝내므로, 느릴 때의 이름표를 먼저 알려 둔다.
    post({ type: 'reading', reading: reading('slow') })
    const begin = (index: number, total: number, limit: number) => post({ type: 'case', index, total, limitMs: limit * 1000 })
    const result = JSON.parse(run(data.code, data.function, JSON.stringify(data.examples), files, begin, data.only))
    post({ type: 'result', ...result, reading: reading(result.verdict) })
  }
  post({ type: 'ready' })
}).catch((error) => post({ type: 'broken', message: String(error) }))
