// 게임과 함께 나가는 글꼴과 라이브러리의 라이선스 전문을 public/THIRD_PARTY.txt에 싣는다.
// MIT와 OFL은 사본마다 전문을 함께 주어야 한다. 라이브러리나 글꼴을 바꾸면 다시 돌린다: node scripts/licenses.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const PAGE = 'public/THIRD_PARTY.txt'
const MARK = '\n==== 라이선스 전문 ====\n'
// 게임 파일에 들어가지 않는 것: 타입 선언과 Node에서만 쓰는 통신 모듈
const NOT_SHIPPED = ['@types/emscripten', 'ws']
// 전문 대신 원문과 소스의 주소를 알리면 되는 것(MPL 2.0의 3.2항)
const LINK_ONLY = ['pyodide']

const { packages } = JSON.parse(readFileSync('package-lock.json', 'utf8'))
const names = Object.entries(packages).filter(([path, each]) => path && !each.dev).map(([path]) => path.replace('node_modules/', ''))
const owners = new Map()
for (const name of names.filter((each) => ![...NOT_SHIPPED, ...LINK_ONLY].includes(each))) {
  const file = `node_modules/${name}/LICENSE`
  if (!existsSync(file)) throw new Error(`${name}: 라이선스 파일이 없습니다. 출처를 확인해 주세요.`)
  const text = readFileSync(file, 'utf8').replace(/\r/g, '').replace(/[ \t]+$/gm, '').trim()
  owners.set(text, [...(owners.get(text) ?? []), name])
}
const intro = readFileSync(PAGE, 'utf8').split(MARK)[0].trimEnd()
const texts = [...owners].map(([text, users]) => `---- ${users.join(', ')} ----\n\n${text}\n`)
writeFileSync(PAGE, `${intro}\n${MARK}\n${texts.join('\n')}`)
