# 화면 부품과 소리

부품은 놀이 규칙을 모릅니다. 값을 `set()`으로 받아 그리고, 누른 일은 만들 때 넘긴 함수로 알립니다.
모든 부품은 `ui.html`에서 가짜 값으로 볼 수 있습니다(`npm run dev` 뒤 `/ui.html#error,guide`처럼 상태 이름을 붙임).

```ts
import { createHud, createLayout /* ... */ } from './ui/index.ts' // CSS와 글꼴도 함께 들어옵니다
import { createSound } from './sound/index.ts'

const hud = createHud({ revert })
hud.set({ resources: [{ icon: 'coin', name: '코인', amount: 40 }], perMinute: 12, compare: { before: 12, after: null } })

const layout = createLayout({ hud: hud.el, goal: goal.el, shop: shop.el, code: code.el, guide: guide.el, letter: letter.el,
  envelope: letter.notice, bubble: bubble.el, welcome: welcome.el, settings: settings.el, toasts: toasts.el })
document.body.append(layout.el)                        // 섬(#island) 위에 덮입니다. 빈 곳의 클릭은 섬으로 갑니다.
layout.onClear((clear) => view.setInsets(clear))       // 패널에 안 가린 자리가 바뀔 때마다
```

| 만들기 | 쓰는 법 |
| --- | --- |
| `createHud({ revert })` | `set({ resources, perMinute, prices, history, compare })`. `compare.after`가 `null`이면 재는 중. `history`의 `applied`는 깃발로 보임 |
| `createGoal({ hint })` | `set({ title, detail, progress, hints, moreHints })` |
| `createShop({ buy })` | `set(물건들)`. 값과 가진 양만 주면 살 수 있는지, 얼마나 모자란지는 부품이 그림. `tone`은 카드 띠 색(sea, soil, leaf, coral) |
| `createCodePanel({ apply, tab, jump, stop, revert, guide, settings })` | `editor`에 CodeMirror를 넣음. `set({ tabs, active, state, error, output, canStop, canRevert })` |
| `createGuide({ insert })` | `set(명령들)`, `open()`, `show(id)` |
| `createLetter({ accept, later })` | `set(편지 또는 null)`. 봉투 `notice`를 누르면 열림 |
| `createBubble()` | `say(글, { mood, at, seconds })`. `at`은 토리의 화면 좌표, 없으면 아래쪽 정해진 자리 |
| `createWelcome({ start, fresh, back, motion })` | `showStart(...)`, `showBack(...)`. `motion`을 주면 컴퓨터 설정 때문에 움직임이 꺼진 사람에게 "움직임 켜기" 단추가 보임 |
| `createSettings({ change, tryVolume, reset })` | `set(저장한 값)`, `open()`. 저장은 부르는 쪽이 함 |
| `createTrace({ close, example })` | `ui/trace.ts`에서 바로 부름. `set({ title, code, examples, example, steps, end })`, `open()`. `steps`가 `null`이면 준비 중(`waking`이면 파이썬을 켜는 중). 단계는 `src/trace.ts`의 `TraceRun`이 채점용 Worker를 빌려 만듦 |
| `createSkill({ mock })` | `open(기록, 모의고사 상태)`. 열 때 `engine/skill.ts`로 세어 그림. 아직 못 푼 문제의 유형은 보이지 않음 |
| `createToasts()` | `show(글, { icon, kind, action })` |
| `createSound()` | `play('harvest' \| 'plant' \| 'apply' \| 'buy' \| 'fail' \| 'goal' \| 'record' \| 'letter')`, `setVolume(0~1)` |

글 속의 `` `코드` ``는 코드 글자로 바뀝니다. HTML은 해석하지 않습니다.
`set()`은 0.1초마다 불러도 바뀐 곳만 고칩니다. 업그레이드는 고르는 중(마우스나 초점이 안에 있을 때)에는 자리를 바꾸지 않습니다.

## CodeMirror
`ui.css`가 `.editor .cm-*`에 색을 입힙니다. 쓰는 클래스: 문법은 `classHighlighter`의 `tok-*`와 `tok-function`(또는 `cm-command`), 지금 도는 줄 `cm-now`(또는 `cm-runningLine`, 줄 번호 쪽 `cm-runningGutter`), 오류 줄 `cm-errorLine`.

코드 칸은 창의 42%를 넘지 않습니다. 그보다 좁으면 60자가 안 들어가니 `EditorView.lineWrapping`을 켜 주세요.

## 지킬 것
- 화면 프레임워크는 쓰지 않습니다. 부품끼리 나누는 상태가 거의 없어 받을 파일만 늘어납니다.
- 색과 간격은 `STYLE.md`를 따르고 값은 `ui.css` 맨 위 변수에서만 고칩니다.
- 노란 단추는 지금 눌러야 할 것 하나만. 적용 단추도 고친 내용이 있을 때만 노랗습니다.
- 상태는 색과 함께 아이콘이나 글로도 보입니다.

## 라이선스 (`public/THIRD_PARTY.txt`로 옮길 것)
설치한 패키지의 `LICENSE`를 확인했습니다. 셋 다 SIL Open Font License 1.1이고 고치지 않고 제공합니다.
- Bagel Fat One: Copyright 2022 The Bagel Fat Project Authors (https://github.com/JAMO-TYPEFACE/BagelFat)
- IBM Plex Sans KR: Copyright 2018 IBM Corp.
- D2Coding: Copyright (c) 2015, NAVER Corporation (https://www.navercorp.com), with Reserved Font Name D2Coding.

아이콘, 토리 얼굴, 소리는 모두 코드로 직접 만들었습니다.

## 움직임

설정의 `motion`은 `system`(컴퓨터대로), `full`(모두 켜기), `reduced`(줄이기)이고 `<html data-motion>`에 적힙니다. 지금 줄여야 하는지는 `isCalm()`으로 묻습니다. 섬 그림도 같은 값을 따라야 화면과 섬이 따로 놀지 않습니다.

## 나중에 붙은 것

- `hud.coinAt()`: 코인이 날아올 자리(화면 px). `hud.land()`: 코인이 닿은 순간 숫자가 톡 튐. `set`은 숫자만 바꿈.
- `HudValue.resting`: 일하는 친구가 없으면 분당 수확 대신 "쉬는 중". `perMinute`이 null이면 "–".
- `prices[].high: { left }`: 손님 배가 두 배로 사는 작물. 초록 바탕, 위 화살표, 남은 초. 비교 줄이 떠도 이 작물은 남음.
- `GoalValue.tip`과 `createGoal({ tip })`: 막힌 것 같을 때 토리가 거는 말. 단추는 "토리에게 물어보기", 연 뒤에는 "더 물어보기".
- `rich()`: 백틱 안에 줄 바꿈이 있으면 들여쓰기가 보이는 덩어리로 그림.
- `onClear`의 top은 목표 칸 아래까지 포함하고 48px 단위로 바뀌며, 넓은 창에서는 높이의 1/4(최소 140px)에서 멈춤. 휴대폰은 목표 첫 줄까지.
