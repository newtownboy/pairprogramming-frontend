// 실수 이름표와 버릇의 글. 이름표를 붙이는 규칙은 engine/python/habits.py에 있다.
import type { Habit, Label } from '../../engine/habits.ts'
import type { Kind } from '../../engine/skill.ts'

/** 실수의 이름과 까닭. 고치는 코드는 적지 않는다. */
export const MISTAKES: Record<Label, { title: string; why: string }> = {
  'no-start': { title: '처음 값이 없음', why: '값을 담기 전에 그 이름에 더하거나 꺼내 썼어요.' },
  'other-island': { title: '다른 섬의 명령', why: '이 섬에는 없는 명령을 불렀어요.' },
  'no-quotes': { title: '따옴표 빠짐', why: '글자에 따옴표가 없으면 파이썬은 변수 이름으로 읽어요.' },
  'no-call': { title: '괄호 빠짐', why: '명령은 이름만 적으면 움직이지 않아요.' },
  'name-not-price': { title: '값 대신 이름을 견줌', why: '표를 그대로 견주면 값이 아니라 이름의 글자 차례로 골라요.' },
  'shared-rows': { title: '같은 줄을 나눠 씀', why: '목록을 곱해 만든 줄은 모두 한 목록이라, 하나를 바꾸면 다 바뀌어요.' },
  'returns-early': { title: '너무 일찍 돌려줌', why: '반복 안에서 돌려주면 첫 번째만 보고 끝나요.' },
  'edge-missed': { title: '경계 빠짐', why: '"이하"와 "이상"에는 같은 값도 들어가요.' },
  'one-way': { title: '한쪽으로만 이음', why: '서로 이어진 사이인데 한쪽에서만 갈 수 있게 담았어요.' },
  'one-side': { title: '한쪽 차이만 봄', why: '뺀 값이 0보다 작을 때도 조건을 넘어가요.' },
  'cut-average': { title: '소수점을 버림', why: '평균의 소수점 아래를 버려서 크기를 견준 결과가 달라져요.' },
  'square-only': { title: '가로와 세로가 같다고 봄', why: '칸의 수 자리에 줄의 수를 써서, 가로와 세로가 다르면 어긋나요.' },
  'set-drops-twins': { title: '같은 것이 여럿인 때를 놓침', why: '집합에는 똑같은 것이 하나만 남아서, 몇 개였는지 알 수 없어요.' },
  'stops-before-first': { title: '거꾸로 도는 범위의 끝', why: '`range`는 끝 번호를 빼고 돌아서, 거꾸로 돌 때 첫 번호를 보지 않아요.' },
  'late-mark': { title: '방문 표시가 늦음', why: '꺼낼 때 표시하면 그사이에 같은 곳이 여러 번 들어가요.' },
  'search-again': { title: '목록을 되풀이해 찾음', why: '되풀이할 때마다 목록을 처음부터 다시 찾아서, 입력이 크면 느려요.' }
}

export const HABIT_NAMES: Record<Habit, string> = {
  'nested-loop': '반복 안의 반복', 'index-loop': '번호로 도는 반복', dict: '표(딕셔너리)', set: '집합', comprehension: '한 줄로 목록 만들기',
  sort: '차례대로 세우기', queue: '큐', heap: '힙', 'own-function': '함수로 나누기'
}

/** 내 실력 창의 글 */
export const HABIT_TEXTS = {
  mistakes: '고친 실수',
  none: '아직 없어요. 편지를 풀다가 고친 실수가 여기에 모여요.',
  times: (count: number) => `문제를 풀다가 ${count}번 고쳤어요.`,
  mocks: '모의고사에서 나온 실수',
  found: (count: number) => `문제 ${count}개에서 나왔어요.`,
  open: (count: number) => `아직 푸는 중인 편지에 적어 둔 실수가 ${count}개 있어요. 편지를 풀면 여기에 보여요.`,
  styles: '자주 쓰는 방법',
  used: (problems: number, count: number) => `맞힌 문제 ${problems}개 가운데 ${count}개에서 썼어요.`
}

/** 함께 볼 도감 글의 이름. 앞에 있는 것부터 권한다. */
export const SHELF: { labels: Record<Label, string[]>; kinds: Record<Kind, string[]> } = {
  labels: {
    'no-start': ['variable', 'while'], 'other-island': [], 'no-quotes': ['variable'], 'no-call': [], 'name-not-price': ['prices', 'dict'],
    'shared-rows': ['list'], 'returns-early': ['def', 'for'], 'edge-missed': ['if'], 'one-way': ['dict'], 'one-side': ['if'], 'cut-average': [],
    'square-only': ['for'], 'set-drops-twins': ['dict', 'set'], 'stops-before-first': ['for'], 'late-mark': ['deque', 'set'], 'search-again': ['dict', 'set']
  },
  kinds: { hash: ['dict', 'set'], grid: ['for', 'list'], bfs: ['deque', 'set'], greedy: ['sorted', 'heapq'], dp: ['dict', 'list'], code: ['for', 'if'], stack: ['stack'], search: ['def', 'for'] }
}
