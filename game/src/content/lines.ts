/**
 * 토리의 말. 여러 개면 돌아가며 쓴다. {name} 같은 자리는 toriSays()가 채운다.
 * 자주 일어나는 일(수확, 헛손질)마다 말하지 않는다. 한 번 말하면 30초쯤 쉬는 것이 좋다.
 */
export const TORI = {
  /** 처음 깨어났을 때 */
  hello: ['안녕하세요, 해달 토리예요. 쪽지대로 해 드릴게요.'],
  /** 다시 왔을 때 */
  back: ['다시 왔네요. 섬은 잘 있었어요.', '기다리고 있었어요.'],
  firstHarvest: ['첫 산딸기예요!'],
  /** 새 코드를 넣었을 때 */
  applied: ['유리병이 왔네요. 새 쪽지대로 해 볼게요.', '알겠어요!', '이대로 해 볼게요.'],
  /** 새 코드가 전보다 빠를 때 */
  faster: ['훨씬 빨라졌어요!', '덜 걷고 더 거뒀어요. 분당 {after}까지 올랐어요.'],
  /** 큰 차이가 없을 때 */
  same: ['전이랑 비슷해요.'],
  slower: ['전보다 조금 느려요. 이전 코드로 돌아가도 돼요.'],
  /** 읽을 수 없는 코드. 하던 일은 이어서 한다. */
  unreadable: ['{line}째 줄을 못 읽었어요. 고칠 동안 하던 일을 할게요.'],
  /** 돌다가 오류로 멈췄을 때 */
  error: ['{line}째 줄에서 멈췄어요. 같이 볼까요?', '{line}째 줄이 잘 안 돼요.'],
  finished: ['다 했어요. 잠깐 쉴게요.', '쪽지에 적힌 일을 다 했어요.'],
  stopped: ['멈췄어요. 언제든 다시 불러 주세요.'],
  /** 새 명령을 샀을 때 */
  learned: ['{name}, 배웠어요!', '이제 {name}도 할 수 있어요.'],
  /** 밭을 넓혔을 때 */
  expanded: ['밭이 넓어졌어요. 새 칸에도 가 보고 싶어요.'],
  decorated: ['섬이 예뻐졌어요.', '손님이 좋아하겠어요.'],
  /** 새 친구가 왔을 때. {name}은 친구 이름 */
  friend: ['{name}가 왔어요. 반가워요!'],
  /** 손님 배가 왔을 때. {name}은 찾는 작물 이름 */
  feast: ['손님 배가 왔어요. 찾는 작물은 {name}!', '손님 배예요. 지금 {name} 값이 두 배래요.'],
  /** 황금 작물을 거뒀을 때 */
  lucky: ['황금 작물이에요! 값을 여섯 배로 받았어요.', '반짝반짝, 또 황금이에요!'],
  goal: ['해냈어요!', '하나 끝냈어요. 다음은 뭘까요?'],
  record: ['지금까지 가장 많이 거뒀어요!'],
  letter: ['편지가 왔어요. 바쁘면 나중에 봐도 돼요.'],
  letterDone: ['선장님이 고맙대요.'],
  /** 편지 문제의 답이 틀렸을 때 */
  letterWrong: ['답이 조금 달라요. 작은 예시부터 다시 볼까요?'],
  night: ['해가 졌어요. 조용해서 좋네요.'],
  morning: ['아침이에요.'],
  lighthouse: ['불이 켜졌어요. 저기, 다른 섬이 보여요!']
} as const satisfies Record<string, readonly string[]>

export type ToriMoment = keyof typeof TORI

/** 말 하나를 고른다. turn에 몇 번째인지 넣으면 차례로 돌아간다. */
export function toriSays(moment: ToriMoment, turn = 0, values: Record<string, string | number> = {}) {
  const lines: readonly string[] = TORI[moment]
  return lines[turn % lines.length].replace(/\{(\w+)\}/g, (whole, key: string) => String(values[key] ?? whole))
}
