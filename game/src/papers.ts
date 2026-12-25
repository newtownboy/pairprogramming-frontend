import { again } from './again.ts'
import type coupon from '../problems/coupon-use/problem.json'

export type Problem = Omit<typeof coupon, 'examples'> & { examples: { args: unknown[]; expected: unknown; explain: string }[] }
/** 문제지 한 장. 제목 앞에 붙는 말은 편지의 종류에 따라 다르다. */
export type Paper = { problem: Problem; statement: string; label: string }

// 고른 문제만 그때 읽는다. 유형, 힌트, 풀이가 든 파일은 여기에서 부르지 않는다.
const problems = import.meta.glob<Problem>('../problems/*/problem.json', { import: 'default' })
const statements = import.meta.glob<string>('../problems/*/statement.md', { query: '?raw', import: 'default' })

export async function loadPaper(id: string, kind: 'order' | 'bottle' | 'mock'): Promise<Paper> {
  const [problem, statement] = await again(() => Promise.all([problems[`../problems/${id}/problem.json`](), statements[`../problems/${id}/statement.md`]()]))
  return { problem, statement, label: { order: '급한 주문', bottle: '유리병 편지', mock: '모의고사' }[kind] }
}
