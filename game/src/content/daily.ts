import type { RiverKind, ShipKind } from '../../engine/daily.ts'
import type { Entry, GoalText } from './types.ts'

/** 날마다의 물길. 규칙이 세 가지로 돌아가며 바뀐다. */
export const RIVER_TEXTS: Record<RiverKind, GoalText> = {
  calm: {
    title: '잔잔한 물길',
    text: '섬의 해류와 똑같은 물길이에요. 섬에서 쓰던 해류 코드를 그대로 넣어도 돼요.',
    hint: {
      ask: '지금 큰 조개를 고르면, 그 뒤에 더 많은 조개를 놓치지는 않나요?',
      way: '마지막 칸부터 거꾸로 생각해요. 물길마다 "여기서 끝까지 가면 몇 개"를 적어 두면 앞 칸은 그 숫자만 보고 고를 수 있어요.',
      example: 'sea = river()\nlast = [lane[-1] for lane in sea]\nprint("마지막 칸", last)'
    }
  },
  few: {
    title: '물길을 여섯 번만',
    text: '오늘은 물살이 세서 물길을 여섯 번까지만 바꿀 수 있어요. 다 쓰면 그대로 떠내려가요. 바꿀 수 있는 횟수는 `turns`에 있어요.',
    hint: {
      ask: '조개 다섯 개 때문에 물길을 바꿔도 될까요? 남은 횟수를 어디에 쓰면 가장 좋을까요?',
      way: '같은 칸이라도 남은 횟수가 다르면 앞으로 건질 양이 달라요. 적어 두는 표에 남은 횟수도 함께 넣으세요.',
      example: 'best = {}\nbest[(3, 0)] = 0\nbest[(3, 1)] = 12\nprint("한 번 남았을 때", best[(3, 1)])'
    }
  },
  wide: {
    title: '두 칸씩 옮기는 물길',
    text: '오늘은 물이 잔잔해서 한 번에 물길을 두 칸까지 옮길 수 있어요. `drift(2)`와 `drift(-2)`도 돼요. 옮길 수 있는 칸 수는 `reach`에 있어요.',
    hint: {
      ask: '지금 코드는 바로 옆 물길만 보고 있지 않나요?',
      way: '고를 물길을 셋이라고 적어 두지 말고 `reach`로 만들어요. 그러면 내일 규칙이 바뀌어도 그대로 돌아요.',
      example: 'y = 3\nfor turn in range(-reach, reach + 1):\n    print(y + turn, "번 물길")'
    }
  },
  small: {
    title: '세 줄, 여덟 칸',
    text: '가운데 물길에서 떠나 여덟 칸을 떠내려가며 조개를 건져요. 숫자가 조개의 수예요. `drift(-1)`은 위쪽, `drift(1)`은 아래쪽 물길로 가요.',
    hint: {
      ask: '숫자가 큰 칸에 닿으려면 그 앞 칸에서 어느 쪽으로 가 있어야 할까요?',
      way: '`x`가 몇일 때 방향을 바꿀지 `if`와 `elif`로 더해 보세요. 날마다 물길이 바뀌니, 익숙해지면 `river()`가 주는 숫자를 견줘서 고르게 해 보세요.',
      example: 'sea = river()\nfor x in range(8):\n    if sea[0][x] > sea[1][x]:\n        print(x, "번 칸은 위쪽이 커요")'
    }
  }
}

/** 교역 배의 주문. 세 가지가 돌아가며 온다. */
export const SHIP_TEXTS: Record<ShipKind, GoalText> = {
  many: {
    title: '짐을 가장 많이',
    text: '짐을 되도록 여러 개 보내 달래요. 값은 상관없어요. 무게는 `room`까지 실을 수 있어요.',
    hint: {
      ask: '무거운 짐 하나 대신 가벼운 짐을 몇 개 실을 수 있을까요?',
      way: '`sorted`에 `key`를 넣으면 원하는 값으로 줄을 세울 수 있어요. 어떤 값으로 세울지 정해 보세요.',
      example: 'words = ["바다", "섬", "해달이"]\nprint(sorted(words, key=lambda word: len(word)))'
    }
  },
  price: {
    title: '가장 비싼 한 배',
    text: '실은 짐의 값을 모두 더해 가장 크게 만들어 달래요. 무게는 `room`까지예요.',
    hint: {
      ask: '비싼 것부터 실었더니 무거워서 금방 차지는 않나요?',
      way: '무게 1마다 값이 얼마인지 견주면 꽤 좋아져요. 가장 좋은 답은 무게마다 "가장 큰 값"을 적어 두면 찾을 수 있어요.',
      example: 'for number, name, price, weight in goods():\n    print(name, price / weight)'
    }
  },
  few: {
    title: '네 개만 골라서',
    text: '배에 상자가 네 개뿐이에요. 짐을 `most`개까지만 실어 값의 합을 가장 크게 만들어 주세요. 무게는 `room`까지예요.',
    hint: {
      ask: '가벼운 짐만 네 개 실으면 무게가 많이 남지 않나요?',
      way: '네 개를 고르는 방법은 그리 많지 않아요. `combinations`로 모두 만들어 보고, 무게가 맞는 것끼리 값을 견줘도 돼요.',
      example: 'from itertools import combinations\nfor pair in combinations(["귤", "꿀", "모자"], 2):\n    print(pair)'
    }
  }
}

/** 오늘의 물길에서만 쓰는 도감. 섬의 명령은 여기서 쓸 수 없다. */
export const RIVER_GUIDE: Entry[] = [
  {
    name: 'river', call: 'river()', kind: 'function', needs: null,
    text: '앞에 떠 있는 조개를 숫자 표로 알려 줘요.',
    when: '어느 물길로 갈지 떠나기 전에 정할 때 써요.',
    more: '`river()[y][x]`는 y번 물길의 x번째 칸이에요. 물길은 위에서부터 0번이고, 떠나는 곳은 가운데 3번이에요. 여기서는 기다리지 않고 몇 번이든 탈 수 있어요.',
    example: 'sea = river()\nfor lane in sea:\n    print(lane)'
  },
  {
    name: 'drift', call: 'drift(방향)', kind: 'function', needs: null,
    text: '한 칸 떠내려가며 조개를 건져요.',
    when: '0은 그대로, 0보다 작으면 위쪽, 크면 아래쪽 물길로 가요.',
    more: '건진 조개 수가 나와요. 끝까지 가면 코드가 멈추고 기록이 나와요.',
    example: 'sea = river()\nfor x in range(len(sea[0])):\n    drift(0)'
  },
  {
    name: 'turns', call: 'turns', kind: 'variable', needs: null,
    text: '물길을 바꿀 수 있는 횟수예요.',
    when: '물길을 몇 번만 바꿀 수 있는 날에 써요.',
    more: '떠날 때의 횟수예요. 남은 횟수는 코드로 세요. 마음껏 바꿔도 되는 날에는 칸 수와 같아요.',
    example: 'left = turns\nif left > 0:\n    drift(1)\n    left -= 1\nprint(left)'
  },
  {
    name: 'reach', call: 'reach', kind: 'variable', needs: null,
    text: '한 번에 옮길 수 있는 물길 수예요.',
    when: '어느 날에나 도는 코드를 짤 때 써요.',
    more: '보통은 1이고, 두 칸씩 옮길 수 있는 날에는 2예요.',
    example: 'drift(reach)\nfor x in range(3):\n    drift(0)'
  }
]

/** 작은 물길의 도감. 아직 배우지 않은 것이 많을 때라 꼭 쓰는 둘만 둔다. */
export const SMALL_GUIDE: Entry[] = [
  {
    ...RIVER_GUIDE[1],
    when: '0은 그대로, -1은 위쪽, 1은 아래쪽 물길로 가요.',
    more: '맨 위에서 더 위로 가려 하면 그대로 있어요. 건진 조개 수가 나와요. 여덟 번 떠내려가면 끝이에요.',
    example: 'for x in range(8):\n    drift(0)'
  },
  {
    ...RIVER_GUIDE[0],
    more: '`river()[0]`은 맨 위 물길이고 1이 가운데, 2가 맨 아래예요. `river()[0][3]`은 맨 위 물길의 3번 칸이에요. 칸도 0번부터 세요.'
  }
]

/** 교역 배에서만 쓰는 도감 */
export const SHIP_GUIDE: Entry[] = [
  {
    name: 'goods', call: 'goods()', kind: 'function', needs: null,
    text: '아직 싣지 않은 짐을 모두 알려 줘요.',
    when: '무엇을 실을지 고를 때 써요. 짐 하나는 `(번호, 이름, 값, 무게)`예요.',
    more: '부두의 `orders()`처럼 묶음의 목록이라, 한 줄에서 이름 네 개로 풀어 쓸 수 있어요.',
    example: 'for number, name, price, weight in goods():\n    print(number, name, price, weight)'
  },
  {
    name: 'load', call: 'load(번호)', kind: 'function', needs: null,
    text: '그 번호의 짐을 배에 실어요.',
    when: '실으면 `True`, 못 실으면 `False`가 나와요.',
    more: '무게나 개수가 넘으면 못 실어요. 한번 실은 짐은 내릴 수 없지만, 코드를 고쳐 처음부터 다시 실어 볼 수 있어요.',
    example: 'box = goods()[0]\nif load(box[0]):\n    print(box[1], "실었어요")'
  },
  {
    name: 'room', call: 'room', kind: 'variable', needs: null,
    text: '배에 실을 수 있는 무게예요.',
    when: '남은 무게를 셀 때 처음 값으로 써요.',
    more: '짐을 실어도 저절로 줄지 않아요. 남은 무게는 코드로 세요.',
    example: 'left = room\nnumber, name, price, weight = goods()[0]\nif load(number):\n    left -= weight\nprint(left)'
  },
  {
    name: 'most', call: 'most', kind: 'variable', needs: null,
    text: '배에 실을 수 있는 짐의 수예요.',
    when: '몇 개만 골라 달라는 주문에서 써요.',
    more: '개수를 정해 두지 않은 주문에서는 짐 전부의 수와 같아요.',
    example: 'boxes = goods()\nprint(len(boxes), "개 가운데", most, "개까지")'
  }
]

export const RIVER_FIRST_CODE = '# 오늘의 물길을 끝까지 떠내려가요.\nsea = river()\nfor x in range(len(sea[0])):\n    drift(0)'
export const SMALL_FIRST_CODE = '# 표를 보고 숫자를 바꿔 보세요. x는 0부터 7까지예요.\nfor x in range(8):\n    if x == 2:\n        drift(-1)\n    else:\n        drift(0)'
export const SHIP_FIRST_CODE = '# 짐을 적힌 순서대로 실어요.\nfor number, name, price, weight in goods():\n    load(number)'

export const DAILY_TEXTS = {
  river: { title: '오늘의 물길', text: '하루 동안 모두가 같은 물길을 타요. 몇 번이든 다시 탈 수 있고, 지난 물길도 그대로 있어요.' },
  small: { title: '작은 물길', text: '하루에 하나씩 새 물길이 와요. 몇 번이든 다시 탈 수 있고, 쉬어도 잃는 것은 없어요.' },
  ship: { title: '교역 배', text: '먼 섬에서 온 배가 짐을 기다려요. 몇 번이든 실어 보고, 마음에 들면 보내세요. 바쁘면 보낼 때까지 기다려 줘요.' },
  shipAway: '배가 먼 섬으로 떠났어요. 며칠 뒤에 새 주문을 싣고 와요.',
  sent: '배가 떠나요. 먼 섬에서 조개로 고마움을 전했어요.',
  best: '가장 좋은 길이에요!',
  bestLoad: '더 잘 실을 수는 없어요!',
  better: '지금까지의 내 기록을 넘었어요.',
  short: '아직 끝까지 안 갔어요. 표의 칸 수만큼 `drift()`를 불러야 해요.',
  endless: '코드가 끝나지 않아서 여기서 멈췄어요. 여기까지의 기록은 남겨 뒀어요.',
  smallOpen: '부두에 작은 물길이 열렸어요. 날마다 새 물길이 와요.',
  compare: '가장 좋은 길 겹쳐 보기',
  compareOff: '겹친 길 지우기',
  copied: '기록을 복사했어요.'
}

/** 못 한 일이 있을 때의 한마디 */
export const DAILY_MISSED: Record<string, string> = {
  turns: '물길을 바꿀 수 있는 횟수를 다 써서 그대로 떠내려갔어요.',
  heavy: '무게가 넘어서 못 실은 짐이 있어요.',
  most: '상자를 다 써서 못 실은 짐이 있어요.',
  twice: '이미 실은 짐을 또 실으려 했어요.',
  none: '목록에 없는 번호를 실으려 했어요.'
}

/** 복사해서 나눌 글. 날짜와 기록만 넣는다. 코드나 이름은 넣지 않는다. */
export function shareText({ day, kind, got, best, percent, tries }: { day: string; kind: RiverKind; got: number; best: number; percent: number; tries: number }) {
  const full = Math.floor(percent / 10)
  return [
    `토리의 ${kind === 'small' ? '작은' : '오늘의'} 물길 ${day}`,
    `${RIVER_TEXTS[kind].title}, 조개 ${got}개 (가장 좋은 길은 ${best}개)`,
    `${'🐚'.repeat(full)}${'▫️'.repeat(10 - full)} ${percent}%, ${tries}번 탔어요`
  ].join('\n')
}
