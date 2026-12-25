import type { Entry } from './types.ts'

/** 명령 도감. 예시는 content.check.mjs가 필요한 업그레이드만 산 섬에서 돌려 본다. */
export const GUIDE: Entry[] = [
  {
    name: 'harvest', call: 'harvest()', kind: 'function', needs: null,
    text: '지금 선 칸의 작물을 거둬요.',
    when: '작물이 다 자랐을 때 써요. 거두면 바로 팔려서 코인이 들어와요.',
    more: '거두면 `True`, 덜 익었으면 `False`가 나와요. 거둔 자리에는 산딸기가 저절로 다시 자라요. 가끔 나오는 황금 작물은 값을 여섯 배로 받아요.',
    example: 'while True:\n    got = harvest()\n    print(got)'
  },
  {
    name: 'wait', call: 'wait(초)', kind: 'function', needs: null,
    text: '그 자리에서 기다려요.',
    when: '익을 때까지 할 일이 없을 때 써요. 덜 익은 것을 자꾸 거두는 것보다 나아요.',
    more: '`wait(3)`은 3초 기다려요. 숫자를 비우면 1초예요.',
    example: 'while True:\n    harvest()\n    wait(4)'
  },
  {
    name: 'goto', call: 'goto(x, y)', kind: 'function', needs: 'walk',
    text: '그 칸까지 걸어가요.',
    when: '다른 칸에서 일하고 싶을 때 써요. 멀수록 오래 걸려요.',
    more: '`x`는 오른쪽으로, `y`는 아래로 갈수록 커져요. 둘 다 0부터 세요. 밭 바깥이면 가지 않고 `False`가 나와요.',
    example: 'while True:\n    goto(0, 0)\n    harvest()\n    goto(1, 0)\n    harvest()'
  },
  {
    name: 'plant', call: 'plant("wheat")', kind: 'function', needs: 'wheat',
    text: '거둔 자리에 씨앗을 심어요.',
    when: '거둔 바로 다음에 써요. 산딸기보다 비싼 작물을 키울 수 있어요.',
    more: '씨앗 이름은 따옴표로 감싸요. 씨앗 값은 없어요. 심은 것이 자라는 동안에는 다시 심을 수 없어요.',
    example: 'while True:\n    if harvest():\n        plant("wheat")\n    else:\n        wait(1)'
  },
  {
    name: 'ripe', call: 'ripe()', kind: 'function', needs: 'magnifier',
    text: '지금 칸이 익었는지 살펴봐요.',
    when: '거두기 전에 물어봐요. 헛손질하는 시간을 아낄 수 있어요.',
    more: '익었으면 `True`, 아니면 `False`예요. 토리가 서 있는 칸만 볼 수 있어요.',
    example: 'while True:\n    if ripe():\n        harvest()\n    else:\n        wait(1)'
  },
  {
    name: 'ripe_list', call: 'ripe_list()', kind: 'function', needs: 'lookout',
    text: '익은 칸을 모두 알려 줘요.',
    when: '밭이 넓어서 모든 칸을 돌기 힘들 때 써요. 익은 칸에만 갈 수 있어요.',
    more: '`[(0, 0), (2, 1)]`처럼 칸의 `(x, y)`를 모은 목록이에요. 익은 칸이 없으면 빈 목록이에요.',
    example: 'spots = ripe_list()\nprint(len(spots), "칸이 익었어요")\nfor x, y in spots:\n    goto(x, y)\n    harvest()'
  },
  {
    name: 'prices', call: 'prices()', kind: 'function', needs: 'market',
    text: '지금 시세를 표로 줘요.',
    when: '무엇을 심을지 고를 때 써요. 많이 판 작물은 값이 내려가고, 손님 배가 찾는 작물은 두 배가 돼요.',
    more: '`{"wheat": 30, "pumpkin": 52}`처럼 씨앗 이름으로 값을 찾는 딕셔너리예요.',
    example: 'price = prices()\nprint(price["wheat"])\nfor name in price:\n    print(name, price[name])'
  },
  {
    name: 'width', call: 'width', kind: 'variable', needs: 'field2',
    text: '밭의 가로 칸 수',
    when: '가로로 끝까지 돌 때 숫자 대신 써요. 밭이 넓어지면 저절로 커져요.',
    more: '가로 번호는 0부터 `width - 1`까지예요. 괄호는 붙이지 않아요.',
    example: 'while True:\n    for x in range(width):\n        goto(x, 0)\n        harvest()'
  },
  {
    name: 'height', call: 'height', kind: 'variable', needs: 'field2',
    text: '밭의 세로 칸 수',
    when: '세로로 끝까지 돌 때 숫자 대신 써요.',
    more: '세로 번호는 0부터 `height - 1`까지예요. 괄호는 붙이지 않아요.',
    example: 'while True:\n    for y in range(height):\n        goto(0, y)\n        harvest()'
  },
  {
    name: 'seeds', call: 'seeds', kind: 'variable', needs: 'wheat',
    text: '지금 심을 수 있는 씨앗 목록',
    when: '여러 씨앗을 번갈아 심을 때 써요. 새 씨앗을 사면 저절로 늘어나요.',
    more: '`["berry", "wheat", "carrot"]`처럼 이름이 들어 있어요. 첫 번째는 `seeds[0]`이에요.',
    example: 'print(len(seeds), "가지를 심을 수 있어요")\nfor name in seeds:\n    print(name)'
  }
]

/** 자동완성에 나오는 파이썬 말과 한 줄 설명 */
export const PYTHON_WORDS: Record<string, string> = {
  while: '조건이 맞는 동안 되풀이', for: '하나씩 꺼내며 되풀이', if: '만약 ~이면', elif: '아니고 만약 ~이면', else: '그 밖에는',
  def: '함수 만들기', return: '함수의 결과 돌려주기', break: '반복 끝내기', continue: '이번은 건너뛰고 다음 차례로', in: '안에 있는지',
  and: '둘 다 맞으면', or: '하나라도 맞으면', not: '반대로', True: '맞음', False: '아님', None: '값 없음',
  import: '모듈 불러오기', global: '함수 안에서 바깥 변수 바꾸기', pass: '아무것도 하지 않기',
  range: '0부터 차례대로 나오는 수', len: '몇 개인지', print: '값을 화면에 적기', max: '가장 큰 것', min: '가장 작은 것', sum: '모두 더하기',
  sorted: '차례대로 늘어놓은 새 목록', enumerate: '번호와 값을 함께 꺼내기', zip: '여러 목록을 나란히 꺼내기', abs: '부호를 뗀 값',
  list: '목록', dict: '딕셔너리(이름표가 붙은 표)', set: '겹치지 않는 모음', int: '정수로 바꾸기', str: '글자로 바꾸기', reversed: '거꾸로 꺼내기',
  from: '모듈에서 골라 불러오기', lambda: '한 줄짜리 함수', deque: '앞에서도 꺼낼 수 있는 줄(큐)',
  heapq: '가장 작은 것을 바로 꺼내는 모듈(힙)', heappush: '힙에 넣기', heappop: '힙에서 가장 작은 것 꺼내기'
}
