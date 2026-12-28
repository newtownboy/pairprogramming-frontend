import type { Entry, GoalText, Situation } from './types.ts'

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
    name: 'river', call: 'river()', kind: 'function', needs: 'raft',
    text: '앞에 떠 있는 조개를 숫자 표로 알려 줘요.',
    when: '어느 물길로 갈지 떠나기 전에 정할 때 써요.',
    more: '`river()[y][x]`는 y번 물길에서 `drift()`를 x + 1번 했을 때 닿는 칸이에요. 물길은 위에서부터 0번, 떠나는 곳은 가운데 3번이에요. 아직 탈 수 없으면 빈 목록 `[]`이 나와요.',
    example: 'sea = river()\nfor lane in sea:\n    print(lane)'
  },
  {
    name: 'drift', call: 'drift(방향)', kind: 'function', needs: 'raft',
    text: '뗏목을 타고 한 칸 떠내려가며 조개를 건져요.',
    when: '부두에서 써요. -1은 위쪽 물길, 0은 그대로, 1은 아래쪽 물길이에요.',
    more: '건진 조개 수가 나와요. 23칸을 가면 부두로 돌아와요. 1분에 한 번 탈 수 있고, 아직 못 타면 `False`가 나와요.',
    example: 'sea = river()\nif sea:\n    for x in range(len(sea[0])):\n        drift(0)'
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

/** 이 섬에서 쓰는 문법. 예시는 부두에서 바로 돌려 볼 수 있다. */
export const TOWN_SYNTAX: Entry[] = [
  {
    name: 'while', call: 'while 조건:', kind: 'syntax', needs: null,
    text: '조건이 맞는 동안 되풀이해요.',
    when: '배달을 끝없이 할 때는 `while True:`를 써요.',
    more: '한 바퀴를 돌고 부두로 돌아와야 다음 바퀴에서 소포를 들 수 있어요.',
    example: 'x = 0\nwhile x < 4:\n    x += 1\n    step(x, 0)'
  },
  {
    name: 'for', call: 'for x in range(1, 5):', kind: 'syntax', needs: null,
    text: '하나씩 꺼내며 되풀이해요.',
    when: '곧은 길을 걷거나 소포를 하나씩 볼 때 써요.',
    more: '`range(1, 5)`는 1, 2, 3, 4를 줘요. 거꾸로 셀 때는 `range(3, -1, -1)`처럼 써요. 3, 2, 1, 0이 나와요.',
    example: 'for x in range(1, 5):\n    step(x, 0)\nfor x in range(3, -1, -1):\n    step(x, 0)'
  },
  {
    name: 'def', call: 'def 이름(값):', kind: 'syntax', needs: null,
    text: '여러 줄을 묶어 새 명령을 만들어요.',
    when: '길을 걷는 일처럼 여러 곳에서 똑같이 쓰는 줄을 묶어요.',
    more: '괄호 안의 이름으로 값을 받아요. `return`을 쓰면 값을 돌려줘요.',
    example: 'def walk(way):\n    for x, y in way:\n        step(x, y)\n\nwalk([(1, 0), (2, 0)])'
  },
  {
    name: 'tuple', call: '(값, 값)', kind: 'syntax', needs: null,
    text: '여러 값을 하나로 묶어요. 튜플이라고 불러요.',
    when: '칸 번호 `(x, y)`나 소포 하나처럼 늘 함께 다니는 값에 써요.',
    more: '이름을 여러 개 적으면 풀려요. 명령에 넣을 때는 앞에 별을 붙여 풀어요. `step(*spot)`은 `step(1, 0)`과 같아요.',
    example: 'spot = (1, 0)\nx, y = spot\nprint(x, y)\nstep(*spot)'
  },
  {
    name: 'dict', call: '{이름: 값}', kind: 'syntax', needs: null,
    text: '이름으로 값을 찾는 표예요. 딕셔너리라고 불러요.',
    when: '집마다 가는 길처럼, 한 번 알아낸 것을 적어 두고 다시 쓸 때 써요.',
    more: '`"A" in ways`로 적어 둔 것이 있는지 먼저 물어요. 없는 이름을 꺼내면 오류가 나요.',
    example: 'ways = {}\nways["A"] = [(1, 0), (2, 0)]\nif "A" in ways:\n    for x, y in ways["A"]:\n        step(x, y)'
  },
  {
    name: 'set', call: '{값, 값}', kind: 'syntax', needs: null,
    text: '들어 있는지만 보는 주머니예요. 집합이라고 불러요.',
    when: '가 본 칸을 적어 두고 다시 안 가게 할 때 써요.',
    more: '`add()`로 넣고 `in`으로 물어요. 같은 것을 두 번 넣어도 하나예요. 빈 집합은 `set()`으로 만들어요.',
    example: 'seen = {(0, 0)}\nseen.add((1, 0))\nfor spot in paths():\n    print(spot, spot in seen)'
  },
  {
    name: 'stack', call: 'trail.pop()', kind: 'syntax', needs: null,
    text: '목록 끝에 넣고 끝에서 꺼내요. 스택이라고 불러요.',
    when: '막다른 길에서 온 길을 되돌아올 때 써요.',
    more: '`append()`로 넣고 `pop()`으로 꺼내요. 마지막에 넣은 것이 먼저 나와요. `trail[-1]`은 꺼내지 않고 마지막 것을 보여 줘요.',
    example: 'trail = [(0, 0)]\nstep(1, 0)\ntrail.append((1, 0))\ntrail.pop()\nstep(*trail[-1])'
  },
  {
    name: 'deque', call: 'line.popleft()', kind: 'syntax', needs: null,
    text: '뒤에 넣고 앞에서 꺼내요. 큐라고 불러요.',
    when: '가까운 칸부터 차례로 살펴볼 때 써요.',
    more: '맨 위에 `from collections import deque`를 적어야 쓸 수 있어요. 먼저 넣은 것이 먼저 나와요.',
    example: 'from collections import deque\nline = deque(["첫째", "둘째"])\nline.append("셋째")\nwhile line:\n    print(line.popleft())'
  },
  {
    name: 'sorted', call: 'sorted(목록, key=...)', kind: 'syntax', needs: null,
    text: '작은 것부터 줄을 세워요.',
    when: '어느 소포부터 나를지 순서를 정할 때 써요.',
    more: '`key`에는 무엇으로 견줄지 알려 주는 함수를 넣어요. `lambda box: box[2]`는 box를 받아 셋째 값을 돌려줘요. 앞에 `-`를 붙이면 큰 것부터예요.',
    example: 'boxes = sorted(orders(), key=lambda box: -box[2])\nfor number, home, price, weight in boxes:\n    print(home, price)'
  },
  {
    name: 'heapq', call: 'heapq', kind: 'syntax', needs: null,
    text: '가장 작은 것을 바로 꺼내요. 힙이라고 불러요.',
    when: '새것을 넣으면서 가장 작은 것을 자꾸 꺼낼 때 써요. `heappush`로 넣고 `heappop`으로 꺼내요.',
    more: '큰 것부터 꺼내려면 `-price`처럼 음수로 넣고, 꺼낸 뒤 `-`를 다시 붙여요. `sorted`는 하나가 늘 때마다 모두 다시 줄 세우지만, 힙은 조금만 옮겨서 빨라요.',
    example: 'from heapq import heappush, heappop\nheap = []\nfor number, home, price, weight in orders():\n    heappush(heap, (-price, home))\nprice, home = heappop(heap)\nprint("가장 비싼 소포", home, -price)'
  }
]

export const TOWN_GOAL_TEXTS: Record<string, GoalText> = {
  parcel: {
    title: '첫 소포 건네기', text: '부두의 소포를 들고 그 집까지 걸어가 건네요. A는 부두에서 옆으로 곧장 가면 있어요.',
    hint: { ask: '`orders()`의 소포는 (번호, 집, 값, 무게)예요. 집이 "A"인 소포는 몇 번인가요?', way: '들고(`pick`), 한 칸씩 걷고(`step`), 건네요(`give`).', example: 'for number, home, price, weight in orders():\n    if home == "A":\n        print(number)' }
  },
  again: {
    title: '여섯 번 건네기', text: '한 번으로 끝내지 말고 계속 다녀오게 해 보세요.',
    hint: { ask: '다음 소포를 들려면 토리가 어디에 있어야 할까요?', way: '온 길을 거꾸로 걸어 부두로 돌아온 뒤 `while True:`로 되풀이해요.', example: 'for x in range(3, -1, -1):\n    step(x, 0)' }
  },
  three: {
    title: '서로 다른 세 집에 배달하기', text: '집마다 가는 길이 달라요. 갈림길에서 어디로 갈지 정해야 해요.',
    hint: { ask: '섬의 칸을 누르면 번호가 나와요. 부두에서 B까지 가는 칸을 차례로 적어 볼까요?', way: '적은 칸을 하나씩 `step()`으로 걷고, 올 때는 거꾸로 걸어요. 토리가 스스로 길을 찾게 하고 싶으면, 도감의 `trail.pop()`처럼 지나온 칸을 쌓아 두고 되돌아와요.', example: 'way = [(1, 0), (2, 0)]\nfor x, y in way:\n    print("다음 칸", x, y)' }
  },
  town2: {
    title: '마을 넓히기', text: '먼 집은 소포 값이 더 비싸요. 200조개를 모아 업그레이드에서 마을을 넓혀요.',
    hint: { ask: '부두에 남아 있는 소포는 어느 집 것인가요? 토리가 안 가는 집이 있는지 보세요.', way: '`if`를 하나 더 두면 다른 집의 소포도 나를 수 있어요. 가까운 A, B, C만 다녀도 금방 모여요.', example: 'for number, home, price, weight in orders():\n    if home == "B":\n        print("B의 소포", number)' }
  },
  memo: {
    title: '새 집에 헤매지 않고 세 번', text: '새로 생긴 E, F, G, H 가운데 가 본 집에 다시 갈 때는 같은 칸을 두 번 밟지 말고 가요.',
    hint: { ask: '토리가 아까 찾은 집을 또 처음부터 찾고 있지는 않나요?', way: '집을 찾으면 온 길을 딕셔너리에 적어요. 막다른 길에 다녀온 칸은 빼요. 이미 아는 A, B, C의 길은 처음부터 적어 둬도 돼요.', example: 'way = {}\nway["E"] = [(1, 0), (2, 0)]\nif "E" in way:\n    print(way["E"])' }
  },
  map: {
    title: '지도 사기', text: '지도가 있으면 걷기 전에 길을 알 수 있어요. 250조개를 모아 업그레이드에서 사요.',
    hint: { ask: '바로 옆집인데 섬을 한 바퀴 돌아서 가고 있지는 않나요? 지도를 사면 떠나기 전에 더 짧은 길을 고를 수 있어요.' }
  },
  short: {
    title: '새 집에 가장 짧은 길로 열 번', text: '`town()`으로 길을 미리 보고, 새로 생긴 집에 가장 적은 걸음으로 가요.',
    hint: { ask: '부두에서 한 걸음에 갈 수 있는 칸, 두 걸음에 갈 수 있는 칸을 차례로 표시하면 무엇을 알 수 있을까요?', way: '먼저 넣은 칸을 먼저 꺼내며 옆 칸을 넣고, 어느 칸에서 왔는지 적어요. 집에서 거꾸로 따라오면 길이 돼요.', example: 'from collections import deque\nline = deque([(0, 0)])\nline.append((1, 0))\nprint(line.popleft())' }
  },
  ebb: {
    title: '물때가 바뀌어도 다섯 번', text: '4분마다 물에 잠기는 길이 달라져요. 코드를 고치지 않고, 새 집에 마른 길 가운데 가장 짧은 길로 가요. 물때가 바뀐 뒤에 `town()`을 다시 읽고 간 배달만 세요.',
    hint: { ask: '코드가 지도를 언제 읽나요? 처음 한 번만 읽으면 물이 찬 뒤에는 어떻게 될까요?', way: '떠날 때마다 `town()`을 다시 읽고, `~`인 칸은 바위처럼 피해요.', example: 'rows = town()\nif rows[0][1] in "#~":\n    print("다른 길로 가요")' }
  },
  choose: {
    title: '분당 280 넘기기', text: '먼 집의 싼 소포를 나르느라 시간을 쓰고 있어요. 무엇부터 나를지 골라서, 2분 동안의 평균으로 분당 280을 넘겨 보세요.',
    hint: { ask: '값이 같은 소포라면 가까운 집과 먼 집 가운데 어디가 이득일까요?', way: '값을 걸리는 걸음으로 나누면 한 걸음에 얼마를 버는지 알 수 있어요. 그 수가 큰 것부터 줄을 세워요.', example: 'boxes = [("A", 10, 4), ("E", 40, 20)]\nboxes.sort(key=lambda box: -box[1] / box[2])\nprint(boxes[0])' }
  },
  full: {
    title: '한 번에 셋 이상 배달하기', text: '배달 가방을 사면 여러 개를 담을 수 있어요. 부두를 한 번 떠나 셋 이상 건네는 것을 세 번 해 보세요.',
    hint: { ask: '가방에는 무게 10까지 들어가요. 무거운 것 하나와 가벼운 것 셋 가운데 무엇이 나을까요?', way: '남은 무게를 세며 담고, 지금 있는 곳에서 가까운 집부터 들러요.', example: 'room = 10\nfor weight in [4, 5, 3]:\n    if weight <= room:\n        room -= weight\nprint(room)' }
  },
  split: {
    title: '친구와 집을 나눠 열 번', text: '친구 보리를 부르고 맡을 집을 나눠요. 서로 같은 집에 가지 않고 이어서 열 번 건네요.',
    hint: { ask: '토리와 보리가 같은 코드로 일하면 누가 어느 집에 갈까요?', way: '맡을 집 이름을 적어 두고, 그 집의 소포만 골라요. 보리 코드에는 다른 이름을 적어요.', example: 'mine = "ABEF"\nfor number, home, price, weight in orders():\n    if home in mine:\n        print(number, home)' }
  },
  drift: {
    title: '해류에서 세 번 이어서 300개', text: '큰 마을 다음에 뗏목을 살 수 있어요. 한 번 탈 때 조개를 300개 넘게 건지는 것을 세 번 이어서 해 보세요.',
    hint: { ask: '바로 앞의 큰 조개를 잡으러 가면 그 뒤에는 어떤 물길로만 갈 수 있을까요?', way: '맨 끝 칸부터 거꾸로, 그 칸에서 끝까지 갈 때 가장 많이 건지는 수를 적어요. 앞 칸은 바로 뒤에 적은 세 수만 보면 돼요.', example: 'last = [5, 0, 9]\nhere = 2\nprint(here + max(last))' }
  },
  belltower: {
    title: '종탑 울리기', text: '11,000조개를 모아 오래된 종을 울려요. 세 번째 섬이 보일 거예요.',
    hint: { ask: '지금 가장 오래 걸리는 일은 무엇인가요? 걷기, 고르기, 쉬기 가운데 하나를 골라 줄여 보세요.', way: '친구마다 다른 일을 맡겨 보세요. 1분에 한 번은 해류를 타고, 나머지 시간에는 배달해요.' }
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
  empty: '건넬 소포가 없어요.',
  'no-raft': '뗏목은 부두 (0, 0)에서만 탈 수 있어요.',
  calm: '물살이 아직 약해요. 한 번 타면 1분 뒤에 다시 탈 수 있어요.'
}

/** 처음 겪을 때 한 번만 알려 주는 것. think: 'think' 사건이 처음 왔을 때 */
export const TOWN_FIRSTS = {
  think: '토리가 생각하고 있어요. 이 섬에서는 생각에도 시간이 들어요. 파이썬 1,000줄을 도는 데 0.2초예요. 같은 답이라도 덜 도는 코드가 더 빨리 출발해요.'
}

/** 목표와 상관없이, 갈림길 섬에서 같은 일로 자꾸 막힐 때 꺼내는 도움말. 첫 섬의 SITUATIONS와 같은 모양이다. */
export const TOWN_SITUATIONS: Record<string, Situation> = {
  finished: {
    when: '코드가 끝까지 돌아서 토리나 친구가 20초 넘게 쉬고 있다',
    say: '코드가 끝나서 쉬고 있어요.',
    hint: {
      ask: '한 번 배달하고 코드가 끝났나요? 계속 다니게 하려면 어떤 줄이 필요할까요?',
      way: '배달하고 부두로 돌아오는 줄을 모두 `while True:` 아래에 네 칸 들여 쓰세요.',
      example: 'while True:\n    print(len(orders()))'
    }
  },
  unbought: {
    when: '목표에 필요한 것을 살 수 있는데 2분 넘게 안 샀다. 목표마다 한 번만 말한다',
    say: '목표에 필요한 것을 이제 살 수 있어요.',
    hint: {
      ask: '업그레이드에서 "목표" 깃발이 붙은 카드를 보셨나요?',
      way: '그 카드를 누르면 바로 사요. 다른 것을 먼저 모으고 싶으면 그대로 두어도 괜찮아요.'
    }
  },
  lost: {
    when: '최근 1분에 옆 칸이 아닌 곳으로 가려 한 일(fail far)이 5번 이상이다. 코드가 끝났으면 2번 이상이다',
    say: '적힌 길과 지금 선 자리가 안 맞아요.',
    hint: {
      ask: '토리가 코드에 적힌 첫 걸음의 바로 옆 칸에 서 있나요?',
      way: '`step(x, y)`에는 몇 칸 갈지가 아니라 가려는 칸의 번호를 적고, 옆 칸으로만 가요. 돌아올 때 `(0, 0)`까지 다 왔는지, 중간에 빠뜨린 칸이 없는지 보세요.',
      example: 'for x in range(3, -1, -1):\n    print("돌아오는 칸", x)'
    }
  },
  rock: {
    when: '최근 1분에 바위로 가려 한 일(fail rock)이 5번 이상이다. 코드가 끝났으면 2번 이상이다',
    say: '자꾸 바위에 막혀요.',
    hint: {
      ask: '막힌 칸의 번호는 몇 번인가요? 섬에서 그 칸을 눌러 보세요.',
      way: '`step()`은 갔으면 `True`, 막혔으면 `False`를 줘요. `paths()`로 갈 수 있는 칸을 먼저 물어도 돼요.',
      example: 'if not step(1, 1):\n    print(paths())'
    }
  },
  emptyHands: {
    when: '최근 1분에 빈손으로 건네려 한 일(fail empty)이 건넨 일보다 많다',
    say: '빈손으로 집까지 걸어왔어요.',
    hint: {
      ask: '떠나기 전에 정말 소포를 들었나요?',
      way: '`pick()`은 들었으면 `True`를 줘요. 들었을 때만 떠나게 하면 헛걸음이 없어요.',
      example: 'number = orders()[0][0]\nif pick(number):\n    print("이제 떠나요")'
    }
  },
  wrongHome: {
    when: '최근 1분에 다른 집에서 건네려 한 일(fail wrong-home)이 3번 이상이다',
    say: '소포에 적힌 집이 여기가 아니에요.',
    hint: {
      ask: '지금 든 소포는 어느 집 것인가요? 그 집으로 가고 있나요?',
      way: '소포를 들 때 집 이름도 함께 기억해요. 그 이름에 따라 갈 길을 고르게 하세요.',
      example: 'number, home, price, weight = orders()[0]\nprint(home, "집으로 가요")'
    }
  },
  wander: {
    when: '코드가 도는데 90초 동안 소포를 하나도 못 건넸다',
    say: '집을 못 찾고 오래 헤매고 있어요.',
    hint: {
      ask: '토리가 같은 칸을 여러 번 지나가나요?',
      way: '가 본 칸을 집합에 적어 두고 안 가 본 칸부터 가요. 찾은 집의 길은 딕셔너리에 적으면 다음에는 안 헤매요.',
      example: 'seen = {(0, 0)}\nseen.add((1, 0))\nprint((1, 0) in seen)'
    }
  },
  oldMap: {
    when: '지도가 있는데 최근 1분에 물에 잠긴 칸(move swim)을 10번 이상 지났다',
    say: '물에 잠긴 길로 헤엄쳐 가느라 느려요.',
    hint: {
      ask: '물때가 바뀐 뒤에도 전에 찾은 길로 가고 있나요?',
      way: '떠나기 전에 `town()`을 다시 부르면 지금 잠긴 길을 알 수 있어요. `~`인 칸을 피해 길을 찾으세요.',
      example: 'for row in town():\n    print("잠긴 칸", row.count("~"))'
    }
  },
  full: {
    when: '최근 1분에 가득 차서 못 든 일(fail full)이 10번 이상이다',
    say: '더 들 수 없는데 자꾸 들려고 해요.',
    hint: {
      ask: '지금 몇 개를, 얼마나 무겁게 들고 있나요?',
      way: '가방이 없으면 하나만 들어요. 가방이 있으면 무게 10까지예요. 남은 무게를 세면서 들어갈 때만 드세요.',
      example: 'room = 10\nnumber, home, price, weight = orders()[0]\nif weight <= room:\n    print("들어가요")'
    }
  },
  sameParcel: {
    when: '친구가 둘 이상이고 최근 1분에 없는 소포를 들려 한 일(fail gone)이 5번 이상이다',
    say: '친구가 먼저 가져간 소포를 찾고 있어요.',
    hint: {
      ask: '친구와 똑같은 소포를 고르고 있지는 않나요?',
      way: '친구마다 맡을 집을 나누면 같은 소포를 고르지 않아요. `pick()`이 `False`면 `orders()`를 다시 불러 새로 고르세요.',
      example: 'mine = "ACE"\nfor number, home, price, weight in orders():\n    if home in mine:\n        print(number)'
    }
  },
  slower: {
    when: '새 코드를 넣고 비교했더니 분당 수입이 전보다 20% 넘게 줄었다',
    say: '전보다 조금 느려졌어요. 이전 코드로 돌아가도 돼요.',
    hint: {
      ask: '새 집을 찾는 중인가요? 처음 찾을 때는 오래 걸리지만, 길을 적어 두면 다음부터 빨라져요.',
      way: '찾는 중이 아니라면 전보다 먼 집에 먼저 가는지, 빈손으로 걷는지 보세요. 한 번에 한 곳만 고치면 까닭을 알기 쉬워요.',
      example: 'print("여기까지 왔어요")'
    }
  },
  sameError: {
    when: '같은 줄에서 오류가 3번 이어서 났다',
    say: '같은 줄에서 자꾸 멈춰요. 같이 볼까요?',
    hint: {
      ask: '오류가 난 줄 바로 윗줄도 봤나요? 괄호나 콜론은 윗줄에서 빠질 때가 많아요.',
      way: '그 줄을 잠시 지우고 적용해 보세요. 잘 돌면 한 부분씩 다시 넣어요. 도감의 예시와 나란히 놓고 봐도 좋아요.',
      example: 'print("여기까지 왔어요")'
    }
  }
}
