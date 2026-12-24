import type { Entry, GoalText } from './types.ts'

/** 갈림길 섬의 명령 도감 */
export const TOWN_GUIDE: Entry[] = [
  {
    name: 'orders', call: 'orders()', kind: 'function', needs: null,
    text: '부두에서 기다리는 소포를 모두 알려 줘요.',
    when: '무엇을 어디로 보낼지 고를 때 써요.',
    more: '소포마다 `(번호, 집, 값, 무게)`가 묶여 나와요. 1분마다 배가 와서 가져간 자리를 채워요.',
    example: 'for number, home, price, weight in orders():\n    print(number, home, price)'
  },
  {
    name: 'pick', call: 'pick(번호)', kind: 'function', needs: null,
    text: '그 번호의 소포를 들어요.',
    when: '부두 (0, 0)에 서 있을 때 써요.',
    more: '들면 `True`, 없는 소포거나 손이 차 있으면 `False`가 나와요. 못 건넨 소포는 부두에 돌아와 다른 소포를 들 때 내려놓아요.',
    example: 'first = orders()[0]\nprint(pick(first[0]))'
  },
  {
    name: 'step', call: 'step(x, y)', kind: 'function', needs: null,
    text: '바로 옆 칸으로 한 걸음 가요.',
    when: '바위 사이 길을 따라 걸을 때 써요.',
    more: '바위나 먼 칸이면 `False`가 나오고 그 자리에 있어요. 섬의 칸을 누르면 그 칸의 번호를 볼 수 있어요.',
    example: 'for x in range(1, 5):\n    step(x, 0)'
  },
  {
    name: 'give', call: 'give()', kind: 'function', needs: null,
    text: '지금 선 집에 소포를 건네요.',
    when: '소포에 적힌 집에 도착했을 때 써요. 건네면 조개를 받아요.',
    more: '건네면 `True`, 이 집의 소포가 없으면 `False`가 나와요.',
    example: 'print(give())'
  },
  {
    name: 'paths', call: 'paths()', kind: 'function', needs: null,
    text: '지금 칸에서 갈 수 있는 옆 칸을 알려 줘요.',
    when: '길을 외우지 않고 찾아다닐 때 써요.',
    more: '`[(1, 0), (0, 1)]`처럼 나와요. 하나를 골라 `step(*자리)`로 갈 수 있어요.',
    example: 'for spot in paths():\n    print(spot)'
  },
  {
    name: 'sign', call: 'sign()', kind: 'function', needs: null,
    text: '이 칸에 있는 집의 문패를 읽어요.',
    when: '찾던 집에 왔는지 볼 때 써요.',
    more: '집이 없는 칸이면 `None`이 나와요.',
    example: 'step(1, 0)\nif sign() is None:\n    print("집이 없어요")'
  },
  {
    name: 'town', call: 'town()', kind: 'function', needs: 'map',
    text: '마을 지도를 글자로 돌려줘요.',
    when: '떠나기 전에 짧은 길을 미리 찾을 때 써요.',
    more: '`town()[y][x]`가 (x, y) 칸이에요. `#`은 바위, `.`은 길, `~`는 물에 잠긴 길, 글자는 집이에요. 잠긴 길도 갈 수 있지만 네 배 느려요.',
    example: 'for row in town():\n    print(row)'
  },
  {
    name: 'width', call: 'width', kind: 'variable', needs: null,
    text: '마을의 가로 칸 수예요.', when: '마을이 넓어져도 그대로 도는 코드를 짤 때 써요.', more: '마을을 넓히면 저절로 바뀌어요.', example: 'print(width)'
  },
  {
    name: 'height', call: 'height', kind: 'variable', needs: null,
    text: '마을의 세로 칸 수예요.', when: '마을이 넓어져도 그대로 도는 코드를 짤 때 써요.', more: '마을을 넓히면 저절로 바뀌어요.', example: 'print(height)'
  }
]

export const TOWN_GOAL_TEXTS: Record<string, GoalText> = {
  parcel: {
    title: '첫 소포 건네기', text: '부두의 소포를 들고 그 집까지 걸어가 건네요. A는 부두에서 옆으로 곧장 가면 있어요.',
    hint: { ask: '`orders()`에서 집이 "A"인 소포를 찾으면 번호를 알 수 있어요. 그 번호로 무엇을 할까요?', way: '들고(`pick`), 한 칸씩 걷고(`step`), 건네요(`give`).', example: 'for number, home, price, weight in orders():\n    if home == "A":\n        print(number)' }
  },
  again: {
    title: '여섯 번 건네기', text: '한 번으로 끝내지 말고 계속 다녀오게 해 보세요.',
    hint: { ask: '다음 소포를 들려면 토리가 어디에 있어야 할까요?', way: '온 길을 거꾸로 걸어 부두로 돌아온 뒤 `while True:`로 되풀이해요.', example: 'for x in range(3, -1, -1):\n    step(x, 0)' }
  },
  three: {
    title: '서로 다른 세 집에 배달하기', text: '집마다 가는 길이 달라요. 갈림길에서 어디로 갈지 정해야 해요.',
    hint: { ask: '집마다 걸음을 따로 적을 수도 있고, 길을 찾아다니게 할 수도 있어요. 막다른 길에서는 어떻게 할까요?', way: '지나온 칸을 목록에 쌓아 두면 막혔을 때 하나씩 꺼내며 되돌아올 수 있어요.', example: 'trail = [(0, 0)]\ntrail.append((1, 0))\nprint(trail.pop())' }
  },
  town2: {
    title: '마을 넓히기', text: '먼 집은 소포 값이 더 비싸요. 200조개를 모아 마을을 넓혀요.',
    hint: { ask: '토리가 이미 가 본 집을 또 헤매며 찾고 있지는 않나요?', way: '찾은 집의 길을 딕셔너리에 적어 두면 다음에는 바로 갈 수 있어요.', example: 'way = {}\nway["A"] = [(1, 0), (2, 0)]\nprint("A" in way)' }
  },
  far: {
    title: '여섯 집에 배달하기', text: '새로 생긴 E, F, G, H에도 가 보세요.',
    hint: { ask: '처음 보는 집은 어떻게 찾을까요?', way: '`paths()`로 갈 수 있는 칸을 보고, 가 본 칸은 빼고 고르세요.', example: 'seen = {(0, 0)}\nways = [spot for spot in paths() if spot not in seen]' }
  },
  map: {
    title: '지도 사기', text: '지도가 있으면 걷기 전에 길을 알 수 있어요. 350조개를 모아요.',
    hint: { ask: '바로 옆집인데 섬을 한 바퀴 돌아서 가고 있지는 않나요?' }
  },
  fast: {
    title: '분당 120 넘기기', text: '`town()`으로 길을 미리 보고 가장 짧은 길로만 다녀 보세요.',
    hint: { ask: '부두에서 한 걸음에 갈 수 있는 칸, 두 걸음에 갈 수 있는 칸을 차례로 표시하면 무엇을 알 수 있을까요?', way: '먼저 넣은 칸을 먼저 꺼내며 옆 칸을 넣고, 어느 칸에서 왔는지 적어요. 집에서 거꾸로 따라오면 길이 돼요.', example: 'from collections import deque\nline = deque([(0, 0)])\nline.append((1, 0))\nprint(line.popleft())' }
  }
}

/** 안 되는 일을 했을 때 토리가 하는 말 */
export const TOWN_FAILS: Record<string, string> = {
  far: '옆 칸이 아니라서 한 걸음에 못 가요.',
  rock: '바위가 막고 있어요.',
  'not-dock': '소포는 부두 (0, 0)에서만 들 수 있어요.',
  gone: '그 번호의 소포가 부두에 없어요.',
  full: '손이 차서 더 못 들어요.',
  'no-home': '여기에는 집이 없어요.',
  'wrong-home': '이 집의 소포가 아니에요.',
  empty: '건넬 소포가 없어요.'
}
