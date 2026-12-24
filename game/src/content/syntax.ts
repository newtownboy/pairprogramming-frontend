import type { Entry } from './types.ts'

/** 문법 도감. 섬에서 바로 써 볼 수 있는 예시만 둔다. */
export const SYNTAX: Entry[] = [
  {
    name: 'variable', call: '이름 = 값', kind: 'syntax', needs: null,
    text: '값에 이름을 붙여 기억해요.',
    when: '몇 번 했는지 세거나, 나중에 다시 쓸 값이 있을 때 써요.',
    more: '`=`는 오른쪽 값을 왼쪽 이름에 담으라는 뜻이에요. `got += 1`은 1을 더해서 다시 담아요.',
    example: 'got = 0\nwhile got < 3:\n    if harvest():\n        got += 1\nprint("모두", got, "개")'
  },
  {
    name: 'while', call: 'while 조건:', kind: 'syntax', needs: null,
    text: '조건이 맞는 동안 되풀이해요.',
    when: '몇 번 할지 모를 때 써요. `while True:`는 끝없이 되풀이해요.',
    more: '되풀이할 줄은 네 칸 들여 써요. 그 안에 `harvest()`나 `wait()` 같은 명령이 있어야 섬의 시간이 흘러요.',
    example: 'harvest()\nwhile not harvest():\n    wait(1)\nprint("두 번째도 거뒀어요")'
  },
  {
    name: 'for', call: 'for x in range(3):', kind: 'syntax', needs: 'walk',
    text: '하나씩 꺼내며 되풀이해요.',
    when: '몇 번 할지 알거나, 목록에 든 것을 차례로 볼 때 써요.',
    more: '`range(3)`은 0, 1, 2를 차례로 줘요. 3은 나오지 않아요.',
    example: 'for x in range(3):\n    print(x, "번 칸으로 가요")\n    goto(x, 0)'
  },
  {
    name: 'if', call: 'if 조건:', kind: 'syntax', needs: null,
    text: '조건이 맞을 때만 해요.',
    when: '그때그때 다르게 하고 싶을 때 써요. 맞지 않으면 `else:` 아래를 해요.',
    more: '같은지 물을 때는 `==`를 써요. `=` 하나는 값을 담을 때 써요.',
    example: 'while True:\n    if harvest():\n        print("하나 거뒀어요")\n    else:\n        wait(1)'
  },
  {
    name: 'def', call: 'def 이름():', kind: 'syntax', needs: 'walk',
    text: '여러 줄을 묶어 새 명령을 만들어요.',
    when: '같은 줄을 여러 번 쓰고 있을 때 묶어 두면 짧아져요.',
    more: '만들기만 하면 아무 일도 안 해요. `pick(0)`처럼 불러야 움직여요.',
    example: 'def pick(x):\n    goto(x, 0)\n    harvest()\n\npick(0)\npick(2)'
  },
  {
    name: 'list', call: '[값, 값]', kind: 'syntax', needs: 'walk',
    text: '여러 값을 차례대로 담는 목록이에요.',
    when: '들를 칸이나 심을 씨앗처럼 여러 개를 한 이름으로 다룰 때 써요.',
    more: '번호는 0부터예요. `stops[0]`이 첫 번째이고, `len(stops)`는 몇 개인지 알려 줘요.',
    example: 'stops = [0, 2]\nprint("첫 번째 칸은", stops[0])\nfor x in stops:\n    goto(x, 0)\n    harvest()'
  },
  {
    name: 'dict', call: '{이름: 값}', kind: 'syntax', needs: null,
    text: '이름으로 값을 찾는 표예요. 딕셔너리라고 불러요.',
    when: '가격표처럼 이름과 값이 짝을 이룰 때 써요. 번호를 외우지 않아도 돼요.',
    more: '`names["berry"]`로 값을 꺼내요. 없는 이름을 꺼내면 오류가 나요.',
    example: 'names = {"berry": "산딸기", "wheat": "밀"}\nnames["grape"] = "포도"\nprint(names["berry"])\nfor key in names:\n    print(key, names[key])'
  }
]
