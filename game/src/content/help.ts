// 편지에서 막혔을 때 하나씩 여는 도움말과, 편지를 권하는 까닭. 정답 코드는 적지 않는다.
import type { Advice, Why } from '../../engine/help.ts'
import type { Found, Label } from '../../engine/habits.ts'
import { MISTAKES } from './habits.ts'
import { KNOWN, MEASURED } from './mistakes.ts'
import type { Entry } from './types.ts'

/** 첫 단계. 어디를 볼지만 묻는다. */
const LOOK: Record<Label, string> = {
  'no-start': '이 이름에는 처음에 무엇이 들어 있나요?',
  'other-island': '이 명령은 어디에서 쓰던 것인가요?',
  'no-quotes': '여기 적은 이름은 변수인가요, 글자인가요?',
  'no-call': '이 줄에서 명령이 정말 움직이나요?',
  'name-not-price': '여기서는 무엇의 크기를 견주고 있나요?',
  'shared-rows': '한 줄의 값을 바꾸면 다른 줄은 어떻게 되나요? 바꾼 뒤에 모두 찍어 보세요.',
  'returns-early': '이 줄은 반복을 몇 번 돈 뒤에 만나나요?',
  'edge-missed': '두 값이 똑같을 때는 어떻게 되나요? 문제의 말과 견줘 보세요.',
  'one-way': '반대쪽에서 출발하면 이 사이를 지나갈 수 있나요?',
  'one-side': '뺀 값이 0보다 작으면 이 조건은 어떻게 되나요?',
  'cut-average': '1과 2의 평균을 이 식으로 구하면 얼마인가요?',
  'square-only': '가로와 세로의 길이가 다를 때 이 반복은 몇 번 도나요?',
  'set-drops-twins': '똑같은 것이 두 번 들어오면 여기에 몇 개가 남나요?',
  'stops-before-first': '이 반복이 마지막으로 보는 번호는 몇 번인가요?',
  'late-mark': '같은 곳이 여기에 몇 번이나 들어갈 수 있나요?',
  'search-again': '입력이 만 개면 이 줄은 모두 몇 번을 살펴보나요?',
  'near-sighted': '지금 가장 좋아 보이는 것을 고르면, 뒤에서도 가장 좋은가요?',
  'once-only': '같은 일이 두 번 일어나면 답이 어떻게 달라지나요?',
  'counts-twice': '똑같은 것이 두 번 나오면 몇 번 세나요?',
  'order-missed': '값이 같은 것이 둘이면 어느 것이 먼저인가요?',
  'condition-missed': '문제에 적힌 조건이 코드에 하나씩 다 들어 있나요?'
}

/** 어떤 실수인지 확실하지 않을 때 */
const GENERAL: Record<Advice['verdict'], [string, string]> = {
  wrong: ['답이 다른 예시를 손으로 풀어 보세요. 코드의 값은 어느 줄부터 손으로 푼 것과 달라지나요?', '"한 단계씩 보기"로 그 예시를 돌리면 줄마다 값이 보여요. 손으로 푼 것과 처음 달라지는 줄이 고칠 곳이에요.'],
  slow: ['입력이 만 개라면, 가장 안쪽 줄은 모두 몇 번 도나요?', '같은 것을 다시 찾거나 다시 더하는 줄이 있는지 보세요. 한 번 구한 값은 적어 두고 꺼내 쓸 수 있어요.'],
  error: ['멈춘 줄에 나오는 이름마다 지금 무엇이 들어 있을까요?', '"한 단계씩 보기"로 멈추기 바로 앞의 값을 보세요. 비어 있거나 생각과 다른 종류일 때가 많아요.']
}

/** 예시는 모두 맞아서 다시 돌려 봐도 어긋난 곳이 보이지 않을 때 */
const HIDDEN: Partial<typeof GENERAL> = {
  wrong: ['예시는 모두 맞았어요. 문제에서 "같거나", "이상", "없으면"처럼 조건을 정하는 말을 찾아보세요. 코드에 그 말이 하나씩 다 들어 있나요?', '작은 입력을 직접 만들어 답을 손으로 구하고, 코드를 한 줄씩 따라가 보세요. 두 값이 똑같을 때, 하나뿐일 때, 답이 없을 때가 좋아요.'],
  error: ['예시에서는 멈추지 않았어요. 비어 있거나, 하나뿐이거나, 0인 값이 이 줄에 오면 어떻게 되나요?', '문제의 제한사항에서 가장 작은 입력을 찾아 손으로 넣어 보세요. 멈춘 줄에 닿을 때 이름마다 무엇이 들어 있는지 적으면 보여요.']
}

/** titleOf: 전에 푼 편지의 제목. guide: 함께 볼 도감 글 */
export function helpSteps(id: string, { verdict, hidden, label, line, wrong, past }: Advice, titleOf: (id: string) => string | null, guide: Entry[]): string[] {
  const before = past && titleOf(past)
  const known = wrong && KNOWN[id]?.[wrong - 1]
  const [look, off] = label
    ? [`${line ? `${line}째 줄을 보세요. ` : ''}${known ? known.look : LOOK[label]}`, `${known ? known.why : MISTAKES[label].why}${before ? ` 전에 "${before}"에서도 같은 실수를 고쳤어요.` : ''}`]
    : hidden && HIDDEN[verdict] || GENERAL[verdict]
  const concept = guide.map((each) => `\`${each.call}\`: ${each.text} ${each.when}`).join('\n')
  return [look, off, ...concept ? [`도감에서 함께 볼 글이에요.\n${concept}`] : []]
}

/** 유리병 편지나 모의고사에서 한 실수의 이름과 까닭 */
export const backText = (id: string, { label, wrong }: Found) => ({ title: MISTAKES[label].title, why: (wrong && MEASURED[id]?.[wrong - 1])?.why ?? MISTAKES[label].why })

export const BACK_TEXTS = {
  solved: { title: '풀면서 한 실수', text: '다 풀었어요. 다음에 비슷한 문제를 만나면 떠올려 보세요.' },
  stuck: { title: '마지막 답에서 한 실수', text: '실력은 첫 제출로 이미 재었어요. 이것을 보고 다시 풀어도 잰 값은 그대로예요.' }
}

export const HELP_TEXTS = { open: '도움 보기', more: '도움 더 보기' }

/** 이 편지를 먼저 보여 주는 까닭. 유형의 이름은 힌트가 되므로 적지 않는다. */
export const WHY_TEXTS: Record<Why, string> = {
  week: '첫날 문제를 푼 지 7일이 지나서 온 편지예요. 얼마나 늘었는지 볼 수 있어요.',
  weak: '전에 한 번에 풀지 못한 것과 닮아서 먼저 권해요. 다른 편지부터 보려면 "나중에"를 누르세요.',
  fade: '푼 지 오래된 방법이라 먼저 권해요. 다른 편지부터 보려면 "나중에"를 누르세요.'
}
