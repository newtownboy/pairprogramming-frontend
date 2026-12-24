/** 도감 한 칸. 글 속의 `코드`는 화면에서 코드 글자로 보인다. */
export type Entry = {
  name: string
  /** 화면에 크게 보일 모양. 예: goto(x, y) */
  call: string
  kind: 'function' | 'variable' | 'syntax'
  /** 이 업그레이드를 사야 쓸 수 있다. null이면 처음부터 */
  needs: string | null
  /** 한 줄 설명. 자동완성에도 나온다. */
  text: string
  /** 언제 쓰는지 */
  when: string
  /** 더 알아 둘 것 */
  more: string
  /** 그대로 넣어도 도는 3~6줄 코드 */
  example: string
}

/** 힌트는 질문 → 방향 → 작은 예시 순서로 하나씩 연다. 완성된 코드는 주지 않는다. */
export type Hint = { ask: string; way?: string; example?: string }

export type GoalText = { title: string; text: string; hint: Hint }

export type Situation = {
  /** 언제 보여 주는지. 놀이 쪽이 이 설명대로 알아챈다. */
  when: string
  /** 토리가 먼저 건네는 한마디. 무엇이 문제인지 말한다. unripe, outside, taken은 한 번만 생겨도 쓴다. */
  say: string
  hint: Hint
}
