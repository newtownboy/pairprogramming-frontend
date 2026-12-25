// ui.html에서만 쓰는 확인용 코드. 값은 모두 가짜입니다.
import { createSound, type SoundName } from '../sound/index.ts'
import {
  createBubble, createCodePanel, createGoal, createGuide, createHud, createLayout, createLetter, createSettings, createShop, createToasts, createWelcome, defaultSettings,
  type CodeValue, type HudValue, type LetterValue, type ShopItem
} from './index.ts'
import { loadPaper } from '../papers.ts'
import { exampleTexts, TraceRun } from '../trace.ts'
import { icon, iconNames, toriFace } from './icons.ts'
import { createTrace } from './trace.ts'

const sound = createSound()
const toasts = createToasts()
const bubble = createBubble()
const settings = createSettings({ change: (v) => sound.setVolume(v.volume), tryVolume: () => sound.play('plant'), reset: () => toasts.show('처음부터 다시 시작해요') })
settings.set(defaultSettings)

const history = [3, 4, 9, 12, 12, 11, 12, 22, 30, 31, 31].map((value, i) => ({ value, applied: i === 1 || i === 6 }))
const hudValue: HudValue = {
  resources: [{ icon: 'coin', name: '코인', amount: 1284 }, { icon: 'berry', name: '산딸기', amount: 96 }, { icon: 'wheat', name: '밀', amount: 342 }],
  perMinute: 31, history, prices: [{ icon: 'berry', name: '산딸기', price: 10 }, { icon: 'wheat', name: '밀', price: 14, low: true }, { icon: 'pumpkin', name: '호박', price: 68 }], compare: { before: 12, after: 31 }
}
const hud = createHud({ revert: () => toasts.show('전 코드로 돌아왔어요') })
hud.set(hudValue)

const goal = createGoal({ hint: () => openHint(), tip: () => (tipSteps++, showGoal()) })
const hints = ['익지 않은 칸에서도 `harvest()`를 하고 있어요.', '먼저 물어보세요.\n`if can_harvest():\n    harvest()\n    plant("wheat")`\n익은 칸만 거두게 됩니다.']
let shownHints = 0
let tipSteps = -1
const tips = ['`while True:`를 맨 위에 두면 끝나지 않고 계속 일해요.', '되풀이할 줄은 네 칸 안쪽으로 넣어요.\n`while True:\n    harvest()`']
const showGoal = () => goal.set({ title: '밀 500개 모으기', detail: '밭을 한 바퀴 도는 코드를 짜면 금방이에요.', progress: { now: 342, need: 500 }, hints: hints.slice(0, shownHints), moreHints: shownHints < 2, tip: tipSteps < 0 ? undefined : { say: '코드가 끝나서 쉬고 있어. 계속 일하게 해 줄래?', steps: tips.slice(0, tipSteps), more: tipSteps < 2 } })
const openHint = () => (shownHints++, showGoal())
showGoal()

const items: ShopItem[] = [
  { id: 'if', icon: 'word', name: 'if 문', effect: '`can_harvest()`로 익은 것만 골라요', price: [{ icon: 'coin', name: '코인', need: 400, have: 1284 }], isNew: true },
  { id: 'field', tone: 'soil', icon: 'field', name: '밭 5×5', effect: '심을 칸이 9개에서 25개로', price: [{ icon: 'coin', name: '코인', need: 900, have: 1284 }, { icon: 'wheat', name: '밀', need: 200, have: 342 }] },
  { id: 'fast', icon: 'fast', name: '빠른 바퀴', effect: '한 칸 가는 시간이 절반', price: [{ icon: 'coin', name: '코인', need: 2000, have: 1284 }] },
  { id: 'robot2', icon: 'bori', name: '친구 보리', effect: '코드 탭이 하나 더 생겨요', price: [{ icon: 'coin', name: '코인', need: 5000, have: 1284 }] },
  { id: 'pumpkin', tone: 'leaf', icon: 'pumpkin', name: '호박 씨앗', effect: '밀보다 네 배 비싸게 팔려요', price: [{ icon: 'wheat', name: '밀', need: 800, have: 342 }] },
  { id: 'lamps', tone: 'leaf', icon: 'lamps', name: '길가 등불', effect: '밤에도 섬이 환해요', price: [{ icon: 'coin', name: '코인', need: 300, have: 1284 }] }
]
const shop = createShop({
  buy: (id) => {
    const item = items.splice(items.findIndex((i) => i.id === id), 1)[0]
    sound.play('buy')
    toasts.show(`${item.name}, 이제 쓸 수 있어요`, { icon: item.icon, kind: 'good' })
    shop.set(items)
  }
})
shop.set(items)

const base: CodeValue = { tabs: [{ id: 'main', name: '토리 1', edited: true }, { id: 'two', name: '토리 2' }], active: 'main', state: 'edited', canStop: true, canRevert: true }
let codeValue = base
const showCode = (part: Partial<CodeValue>) => code.set((codeValue = { ...codeValue, ...part }))
const code = createCodePanel({
  apply: () => {
    sound.play('apply')
    showCode({ state: 'sending', error: null })
    hud.set({ ...hudValue, compare: { before: 12, after: null } })
    setTimeout(() => (showCode({ state: 'same', tabs: [{ id: 'main', name: '토리 1' }, { id: 'two', name: '토리 2' }] }), hud.set(hudValue)), 900)
  },
  tab: (active) => showCode({ active }),
  jump: (line) => toasts.show(`${line}번째 줄로`),
  guide: () => guide.toggle(),
  settings: () => settings.open()
})
code.set(base)
// 진짜 에디터는 T88이 넣습니다. 여기서는 CodeMirror가 만드는 태그를 흉내 내 색만 봅니다.
const k = (t: string) => `<span class="tok-keyword">${t}</span>`, c = (t: string) => `<span class="cm-command">${t}</span>`, n = (t: number) => `<span class="tok-number">${t}</span>`
const lines = [
  '<span class="tok-comment"># 밭을 한 줄씩 돌면서 익은 것만 거둔다</span>',
  `<span class="tok-variableName">size</span> = ${c('field_size')}()`, '',
  `${k('def')} <span class="tok-variableName tok-definition">sweep</span>(row):`,
  `    ${k('for')} step ${k('in')} range(size):`,
  `        ${k('if')} ${c('can_harvest')}():`,
  `            ${c('harvest')}()`,
  `            ${c('plant')}(<span class="tok-string">"wheat"</span>)`,
  `        ${c('move')}(<span class="tok-string">"east"</span>)  <span class="tok-comment"># 끝에 닿으면 반대쪽으로 돌아온다</span>`, '',
  `${k('while')} <span class="tok-bool">True</span>:`,
  `    ${k('for')} row ${k('in')} range(size):`,
  `        sweep(row)`,
  `        ${c('move')}(<span class="tok-string">"south"</span>)`,
  `    ${c('wait')}(${n(2)})`, `    ${c('har')}`
]
function drawEditor(error = 0, list = false) {
  code.editor.innerHTML = `<div class="cm-editor" style="display:flex;flex-direction:column"><div class="cm-scroller" style="display:flex;height:100%;overflow:auto"><div class="cm-gutters" style="flex:none"><div class="cm-gutter cm-lineNumbers" style="padding-top:12px;text-align:right">${lines
    .map((_, i) => `<div class="cm-gutterElement ${i === 6 ? 'cm-runningGutter' : ''} ${i === 15 ? 'cm-activeLineGutter' : ''}">${i + 1}</div>`).join('')}</div></div><div class="cm-content" contenteditable="true" role="textbox" aria-multiline="true" aria-label="코드" spellcheck="false" style="flex:1;min-width:0;white-space:pre-wrap;outline:none">${lines
    .map((line, i) => `<div class="cm-line ${i + 1 === error ? 'cm-errorLine' : i === 6 ? 'cm-runningLine' : i === 15 ? 'cm-activeLine' : ''}">${line || '<br>'}</div>`).join('')}</div></div>${
    list ? `<div class="cm-tooltip cm-tooltip-autocomplete" style="position:absolute;left:84px;top:408px"><ul style="margin:0;padding:0;list-style:none">${[
      ['harvest', '()', '지금 칸의 작물을 거둬요'], ['hash', '()', '값을 숫자로 바꿔요'], ['has_seed', 'x', '내가 만든 이름']
    ].map(([name, type, detail], i) => `<li ${i ? '' : 'aria-selected="true"'}><div class="cm-completionIcon ${type === '()' ? 'cm-completionIcon-function' : ''}"></div><span class="cm-completionLabel"><span class="cm-completionMatchedText">ha</span>${name.slice(2)}</span><span class="cm-completionDetail">${detail}</span></li>`).join('')}</ul></div>` : ''
  }</div>`
}
drawEditor()

const guide = createGuide({ insert: (_text, id) => toasts.show(`\`${id}\` 예시를 넣었어요`) })
guide.set([
  { id: 'move', group: '움직이기', name: 'move(방향)', what: '토리가 한 칸 갑니다. 밭 끝에서 더 가면 반대쪽으로 나옵니다.', example: 'move("east")\nmove("south")' },
  { id: 'harvest', group: '농사', name: 'harvest()', what: '지금 서 있는 칸의 작물을 거둡니다. 덜 자란 것을 거두면 아무것도 못 얻어요.', example: 'harvest()' },
  { id: 'can_harvest', group: '농사', name: 'can_harvest()', what: '다 자랐으면 `True`, 아니면 `False`를 알려 줍니다.', example: 'if can_harvest():\n    harvest()', isNew: true },
  { id: 'plant', group: '농사', name: 'plant(작물)', what: '빈 칸에 씨앗을 심습니다.', example: 'plant("wheat")' },
  { id: 'dict', group: '파이썬', name: '딕셔너리', what: '', example: '', locked: '업그레이드 "가격표"를 사면 열려요.' }
])

const letterValue: LetterValue = {
  from: '초록 돛배 선장', title: '모자란 상자 찾기', state: 'reading',
  body: '항구마다 받은 상자 수를 적어 두었는데, 어느 항구가 가장 모자란지 모르겠어요.\n\n상자 수 목록 `boxes`가 주어질 때, 가장 적은 상자를 받은 항구의 번호를 돌려주세요. 같으면 앞 번호를 고릅니다.',
  examples: [{ input: 'boxes = [4, 2, 7, 2]', output: '1', why: '2가 가장 적고 앞쪽은 1번 항구입니다.' }],
  reward: [{ icon: 'coin', name: '코인', amount: 1500 }]
}
const letter = createLetter({ accept: () => letter.set({ ...letterValue, state: 'solving' }), later: () => {} })
const welcome = createWelcome({ start: () => bubble.say('왔구나! 코드를 고치고 적용을 눌러 줘.', { mood: 'happy' }) })
const layout = createLayout({ hud: hud.el, goal: goal.el, shop: shop.el, code: code.el, guide: guide.el, letter: letter.el, envelope: letter.notice, bubble: bubble.el, welcome: welcome.el, settings: settings.el, toasts: toasts.el })
document.body.append(layout.el)
const clear = document.getElementById('clear')!
layout.onClear((c) => Object.assign(clear.style, { left: `${c.left}px`, top: `${c.top}px`, right: `${c.right}px`, bottom: `${c.bottom}px` }))

const shows: Record<string, () => void> = {
  start: () => welcome.showStart({ title: '멈춘 섬\n되살리기', line: '내가 짠 파이썬 코드가 해달 토리에게 일을 부탁해 섬을 키웁니다.' }),
  saved: () => welcome.showStart({ title: '멈춘 섬\n되살리기', line: '내가 짠 파이썬 코드가 해달 토리에게 일을 부탁해 섬을 키웁니다.', saved: '밭 5×5, 분당 31. 어제 저녁에 저장됨' }),
  back: () => welcome.showBack({ away: '3시간 12분', earned: [{ icon: 'coin', name: '코인', amount: 2140 }, { icon: 'wheat', name: '밀', amount: 618 }], notes: ['창고가 두 시간 만에 가득 차서 그 뒤로는 쉬었어요.'] }),
  error: () => {
    sound.play('fail')
    drawEditor(6)
    showCode({ state: 'stopped', error: { line: 6, text: '`can_harvest` 뒤에 `()`가 없어요. 괄호를 붙여야 물어볼 수 있어요.', detail: "SyntaxError: expected ':'" } })
    bubble.say('어? 6번째 줄에서 멈췄어.', { mood: 'hurt' })
  },
  output: () => showCode({ output: '밀 3개\n밀 4개\n밀 4개' }),
  list: () => drawEditor(0, true),
  worse: () => hud.set({ ...hudValue, perMinute: 20, compare: { before: 31, after: 20 } }),
  tip: () => (tipSteps++, showGoal()),
  hints: () => openHint(),
  resting: () => hud.set({ ...hudValue, resting: true, compare: null }),
  market: () => hud.set({ ...hudValue, resources: [{ icon: 'coin', name: '코인', amount: 24680 }], compare: null, prices: [['berry', '산딸기', 10], ['wheat', '밀', 14], ['carrot', '당근', 38], ['pumpkin', '호박', 68], ['sunflower', '해바라기', 95], ['grape', '포도', 120]].map(([icon, name, price], i) => ({ icon: icon as 'berry', name: String(name), price: Number(price), low: i === 1, high: i === 4 ? { left: 73 } : undefined })) }),
  longGoal: () => (shows.market(), goal.set({ title: '셋이서 분당 6,000 넘기기', detail: '나리까지 부르면 셋이 함께 일해요. 서로 겹치지 않게 일을 나눠 분당 6,000을 넘겨 보세요.', progress: { now: 4310, need: 6000 }, hints: ['줄을 셋으로 나눠 보세요.'], moreHints: true })),
  friends: () => toasts.show('나리가 왔어요. 우선 토리와 같은 코드로 일해요.', { kind: 'good', icon: 'nari', seconds: 30 }),
  land: () => { const { x, y } = hud.coinAt(); console.log('coinAt', x, y); hud.land() },
  three: () => (showCode({ state: 'same', canRevert: true, tabs: [{ id: 'main', name: '토리' }, { id: 'two', name: '보리' }, { id: 'three', name: '나리', edited: true }] })),
  wait: () => hud.set({ ...hudValue, compare: { before: 12, after: null } }),
  letter: () => (sound.play('letter'), letter.set(letterValue)),
  readLetter: () => (letter.set(letterValue), letter.open()),
  guide: () => guide.show('can_harvest'),
  settings: () => settings.open(),
  record: () => (sound.play('record'), toasts.show('새 코드가 더 잘해요! 분당 372 → 687', { kind: 'record' })),
  bubble: () => bubble.say('다 자란 것만 거두면 훨씬 빨라질 것 같아.', { mood: 'puzzled', seconds: 0 }),
  pinned: () => bubble.say('여기는 아직 덜 자랐어.', { at: { x: 330, y: 420 }, seconds: 0 }),
  action: () => toasts.show('새 명령 `goto()`를 배웠어요', { icon: 'walk', kind: 'good', action: { name: '쓰는 법 보기', act: () => guide.show('move') } }),
  icons: () => { const box = document.createElement('div'); box.style.cssText = 'position:fixed;z-index:30;left:16px;top:280px;width:680px;display:flex;flex-wrap:wrap;gap:14px;background:#f3f6e9;padding:14px;color:#0e2f38'; for (const name of iconNames) box.append(icon(name, 48)); for (const mood of ['calm', 'happy', 'puzzled', 'hurt'] as const) box.append(toriFace(mood, 72)); document.body.append(box) },
  loading: () => showCode({ state: 'loading' })
}
// 한 단계씩 보기. 여기만 진짜 파이썬으로 돌립니다. 답은 확인하려고 직접 쓴 것입니다.
const answers: Record<string, [paper: string, code: string]> = {
  '격자 좋은 답': ['office-seats', `def solution(seats, k):
    rows = [0] * len(seats)
    cols = [0] * len(seats[0])
    for y in range(len(seats)):
        for x in range(len(seats[0])):
            if seats[y][x] == 1:
                rows[y] += 1
                cols[x] += 1
    answer = 0
    for y in range(len(seats)):
        for x in range(len(seats[0])):
            if seats[y][x] == 0 and rows[y] + cols[x] >= k:
                answer += 1
    return answer`],
  '격자 틀린 답': ['office-seats', `def solution(seats, k):
    answer = 0
    for y in range(len(seats)):
        for x in range(len(seats[0])):
            people = 0
            for i in range(len(seats[0])):
                people += seats[y][i]
                people += seats[i][x]
            if seats[y][x] == 0 and people >= k:
                answer += 1
    return answer`],
  '번호와 출력 틀린 답': ['repeat-call', `def solution(times, callers, t):
    answer = 0
    for i in range(len(callers)):
        print(i, "번 손님은", callers[i])
        for j in range(i + 1, len(callers) + 1):
            if callers[i] == callers[j]:
                if times[j] - times[i] <= t:
                    answer += 1
                    print("다시 옴:", times[i], times[j])
                break
    return answer`],
  '탐색 좋은 답': ['exit-guide', `from collections import deque

def solution(floor, t):
    h, w = len(floor), len(floor[0])
    dist = [[-1] * w for _ in range(h)]
    queue = deque()
    for y in range(h):
        for x in range(w):
            if floor[y][x] == "E":
                dist[y][x] = 0
                queue.append((y, x))
    answer = 0
    while queue:
        y, x = queue.popleft()
        if floor[y][x] == "P" and dist[y][x] <= t:
            answer += 1
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and floor[ny][nx] != "#" and dist[ny][nx] == -1:
                dist[ny][nx] = dist[y][x] + 1
                queue.append((ny, nx))
    return answer`],
  '탐색 틀린 답': ['exit-guide', `from collections import deque

def solution(floor, t):
    h, w = len(floor), len(floor[0])
    queue = deque()
    seen = set()
    for y in range(h):
        for x in range(w):
            if floor[y][x] == "E":
                queue.append((y, x, 0))
    answer = 0
    while queue:
        y, x, far = queue.popleft()
        if floor[y][x] == "P" and far <= t:
            answer += 1
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and floor[ny][nx] != "#":
                if (ny, nx) not in seen:
                    queue.append((ny, nx, far + 1))
    return answer`]
}
let python: Worker | null = null, awake = false
function wake() {
  python?.terminate()
  awake = false
  python = new Worker(new URL('../judge.worker.ts', import.meta.url), { type: 'module' })
  python.onmessage = ({ data }) => {
    if (data.type === 'ready') { awake = true; tracing.ready() }
    else if (data.type === 'broken') tracing.fail()
    else tracing.hear(data)
  }
}
const tracing = new TraceRun({
  post(job) {
    if (!python) wake()
    if (awake) python!.postMessage(job)
    return awake
  },
  restart: wake
})
const trace = createTrace({ close: () => tracing.close(), example: (index) => void showTrace(traced, index) })
document.body.append(trace.el)
let traced = ''
async function showTrace(name: string, example = 0) {
  traced = name
  const [id, code] = answers[name], { problem } = await loadPaper(id, 'bottle')
  const value = { title: problem.title, code, examples: exampleTexts(problem), example }
  tracing.onStart = () => trace.set({ ...value, steps: null })
  tracing.onDone = (made) => trace.set({ ...value, ...made })
  trace.set({ ...value, steps: null, waking: tracing.run(code, problem, example) })
  trace.open()
}
Object.keys(answers).forEach((name, i) => (shows[`trace${i + 1}`] = () => void showTrace(name)))

const panel = document.getElementById('check')!
const add = (name: string, act: () => void) => {
  const button = document.createElement('button')
  button.textContent = name
  button.onclick = act
  panel.append(button)
}
for (const [name, act] of Object.entries(shows)) add(name, act)
panel.append(document.createElement('br'), '소리 ')
for (const name of ['harvest', 'plant', 'apply', 'buy', 'fail', 'goal', 'record', 'letter'] as SoundName[]) add(name, () => sound.play(name))
add('수확 40번', () => { for (let i = 0; i < 40; i++) setTimeout(() => sound.play('harvest'), i * 120) })
// 주소 뒤에 #error 처럼 붙이면 그 상태로 엽니다. 여러 개는 쉼표로 나눕니다.
for (const name of location.hash.slice(1).split(',')) shows[name]?.()
