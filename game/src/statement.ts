import { el } from './dom.ts'
import type { Paper } from './papers.ts'

/** 처음 보이는 코드 */
export const firstCode = ({ function: name, params, returns }: Paper['problem']) =>
  `def ${name}(${params.map((each) => each.name).join(', ')}):\n    answer = ${returns.endsWith('[]') ? '[]' : '0'}\n    return answer\n`

/** 문제 글과 예시 */
export const paperText = ({ statement, problem }: Paper) => el('article', 'exam-text', ...render(statement), ...examples(problem))

/** 문제 설명에 쓰는 만큼만 읽는 작은 마크다운(제목, 목록, 문단, 굵게, 코드) */
function render(source: string) {
  const inline = (line: string) => line.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part) =>
    part.startsWith('`') ? el('code', '', part.slice(1, -1))
      : part.startsWith('**') ? el('strong', '', part.slice(2, -2)) : part)
  return source.replaceAll('\r', '').split(/\n\n+/).slice(1).map((block) => {
    if (block.startsWith('## ')) return el('h3', '', block.slice(3))
    if (block.startsWith('- ')) return el('ul', '', ...block.trim().split('\n').map((line) => el('li', '', ...inline(line.slice(2)))))
    if (/^1\. /.test(block)) return el('ol', '', ...block.trim().split('\n').map((line) => el('li', '', ...inline(line.replace(/^\d+\. /, '')))))
    return el('p', '', ...inline(block.trim()))
  })
}

function examples(problem: Paper['problem']) {
  return problem.examples.flatMap(({ args, expected, explain }, i) => [
    el('h3', '', `예시 ${i + 1}`),
    el('pre', '', args.map((value, j) => `${problem.params[j].name} = ${JSON.stringify(value)}`).join('\n') + `\n답: ${JSON.stringify(expected)}`),
    el('p', '', explain)
  ])
}
