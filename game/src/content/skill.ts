import type { Change, Exam, Forecast, Growth, Kind, Range } from '../../engine/skill.ts'

export const KIND_NAMES: Record<Kind, string> = {
  code: '구현과 문자열', hash: '해시', grid: '2차원 배열', bfs: 'BFS와 DFS', greedy: '정렬과 탐욕', dp: '동적 계획', stack: '스택, 큐, 힙', search: '이분 탐색과 투 포인터'
}

export const EXAM_TEXTS: Record<Exam, { title: string; text: string }> = {
  normal: { title: '보통 시험', text: '4문제 가운데 2문제를 풀면 합격이라고 보았어요.' },
  hard: { title: '어려운 시험', text: '문제가 더 어렵고, 4문제 가운데 3문제를 풀면 합격이라고 보았어요.' }
}

export const SKILL_TEXTS = {
  title: '내 실력',
  growth: '늘었는지 보기',
  forecast: '합격 어림하기',
  meets: '처음 만난 유형',
  kinds: '유형마다 보기',
  /** 확률 바로 아래에 늘 함께 보인다. */
  caution: '어림값이에요. 합격을 보장하지 않아요.',
  /** "어떻게 어림했나요?"를 누르면 보인다. */
  how: [
    '처음 보는 문제를 40분 안에 첫 제출로 풀었는지만 봐요. 다시 내서 푼 것은 실력을 잴 때 넣지 않아요.',
    '회사마다 시험이 다르고 합격 기준은 알려져 있지 않아요. 유형의 비중, 난이도, 합격 문제 수는 우리가 정한 값이에요.',
    '문제마다 난이도가 달라요. 게임 문제가 진짜 시험보다 쉬우면 어림한 값이 실제보다 높게 나와요.',
    '실력이 늘었어도 게임 덕분인지, 다른 공부 덕분인지는 알 수 없어요.',
    '기록은 이 브라우저에만 있어요. 밖으로 보내지 않아요.'
  ],
  /** 옛 기록이 있을 때 한 번 */
  old: '전에 푼 문제는 걸린 시간을 몰라서 어림할 때 뺐어요. 푼 기록은 그대로 있어요.',
  meetRight: '처음 만난 문제를 첫 제출로 풀었어요.',
  meetNot: '처음 만난 문제는 한 번에 풀지 못했어요. 처음에는 그럴 때가 많아요.',
  untaught: '섬에서 배운 적 없는 유형이에요.',
  noRange: '아직 푼 문제가 없어요.'
}

export const CHANGE_TEXTS: Record<Change, string> = { better: '나아졌어요', same: '비슷해요', worse: '이번에는 더 걸렸어요' }

export function growthText({ verdict, more }: Pick<Growth, 'verdict' | 'more'>) {
  if (verdict === 'up') return '늘었어요. 첫날보다 7일 뒤에 더 잘 푼 유형이 많아요.'
  if (verdict === 'mixed') return '아직 뚜렷하지 않아요. 문제마다 난이도가 달라서, 이만큼으로는 늘었다고 말하기 어려워요.'
  return `아직 몰라요. 첫날 문제와 7일 뒤 문제를 모두 푼 유형이 ${more}가지 더 있으면 견줘 볼 수 있어요.`
}

const percent = (value: number) => `${Math.round(value * 100)}%`
/** 끝에 닿은 범위는 한쪽만 말한다. */
export function rangeText({ low, high }: Range) {
  if (low <= 0.05 && high >= 0.95) return '아직 몰라요'
  if (low <= 0.05) return `${percent(high)} 아래`
  if (high >= 0.95) return `${percent(low)} 위`
  return low === high ? `${percent(low)}쯤` : `${percent(low)}~${percent(high)}`
}

/** chance: 크게 보일 말, note: 근거, plan: 합격선까지 */
export function forecastText(forecast: Forecast): { chance: string | null; note: string; plan: string | null } {
  if (!forecast.ready) {
    const { problems, kinds } = forecast
    const wanted = [problems && `문제 ${problems}개`, kinds && `새로운 유형 ${kinds}가지`].filter(Boolean).join('와 ')
    return { chance: null, note: `${wanted}를 더 풀면 어림할 수 있어요.`, plan: null }
  }
  return { chance: rangeText(forecast.chance), note: `처음 보는 문제 ${forecast.count}개를 푼 기록으로 어림했어요. ${SKILL_TEXTS.caution}`, plan: planText(forecast.plan) }
}

function planText(plan: Extract<Forecast, { ready: true }>['plan']) {
  if (!plan) return '합격선까지 얼마나 걸릴지는 아직 어림하기 어려워요. 문제를 더 풀면 다시 어림해요.'
  const { problems, weeks } = plan
  if (problems.high === 0) return '지금 실력이면 합격선을 넘었을 것 같아요. 합격 확률 70%를 합격선으로 보았어요.'
  if (problems.low === 0 && problems.high === null) return '이미 합격선을 넘었을 수도 있고, 한참 남았을 수도 있어요. 문제를 더 풀면 다시 어림해요.'
  const goal = '합격 확률이 70%가 되려면 여러 유형을 고르게'
  if (problems.high === null || weeks.high === null) return `${goal} ${problems.low}개 넘게 더 풀어야 할 것 같아요. 하루 30분씩이면 ${weeks.low}주가 넘게 걸려요.`
  if (!problems.low) return `벌써 합격선에 닿았을 수도 있어요. 아직이라면 여러 유형을 고르게 ${problems.high}개까지 더 풀어야 할 수 있어요. 하루 30분씩이면 ${weeks.high}주쯤이에요.`
  return `${goal} ${problems.low}~${problems.high}개 더 풀어야 할 것 같아요. 하루 30분씩이면 ${weeks.low}~${weeks.high}주 걸려요.`
}

export const MOCK_TEXTS = {
  title: '모의고사',
  text: '처음 보는 4문제를 120분 동안 풀어요. 힌트는 없고, 어떤 유형인지도 알려 주지 않아요. 하고 싶을 때만 하면 돼요.',
  /** 문제를 펼 때 */
  once: '답은 문제마다 한 번만 낼 수 있어요. 내기 전에 "예시로 확인"으로 돌려 보세요. 맞았는지는 끝난 뒤에 보여요.',
  sent: '답을 냈어요. 결과는 모의고사가 끝나면 보여요.',
  sure: '내지 않은 답은 채점하지 않아요. 지금 끝낼까요?',
  pause: '창을 닫으면 시간이 멈추고, 쓰던 코드도 그대로 남아요.',
  next: (names: string[]) => `${names.join(', ')}. 도감에서 이 유형에 쓰는 도구를 다시 보고, 편지 문제로 연습해 보세요.`,
  all: '네 문제를 모두 맞혔어요. 다시 볼 유형이 없어요.',
  /** 준비한 모의고사를 다 봤을 때와 그다음에 할 일. names는 거기에서 맞히지 못한 유형 */
  none: '준비한 모의고사를 모두 봤어요. 이미 본 문제로는 실력을 잴 수 없어서 다시 내지 않아요.',
  after: (names: string[]) => names.length ? `더 볼 유형: ${names.join(' / ')}. 도감에서 이 유형에 쓰는 도구를 다시 보고, 편지 문제로 연습해 보세요.` : '놓친 유형이 없어요. 편지 문제로 감을 이어 가 보세요.',
  letters: '기다리는 편지가 없으면 섬의 다음 목표를 이루어 새 편지를 받거나, 부두에서 오늘의 물길을 풀어 보세요.',
  done: (right: number) => `4문제 가운데 ${right}문제를 첫 제출로 풀었어요. 한 번의 결과라서, 내 실력에는 다른 기록과 함께 더해요.`
}
