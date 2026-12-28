import { openIsland } from '../engine/islands.ts'
import { CROPS } from '../engine/numbers.ts'
import { again } from './again.ts'
import { isolate } from './isolate.ts'
import { store, game, engine } from './play/game.ts'
import { act, view, hud, shop, envelope, settings, toasts, layout, editor } from './play/screen.ts'
import { keep, stopKeeping } from './play/keep.ts'
import { coin, drawMoney } from './play/money.ts'
import { openPier, lostTry } from './play/pier.ts'
import { landCoin } from './play/top.ts'
import { show, apply, stop, revert, typed } from './play/code.ts'
import { peek } from './play/peek.ts'
import { drawGoal, nextTip, hint } from './play/goal.ts'
import { drawGuide } from './play/guide.ts'
import { letter, putOff, openNews } from './play/letters.ts'
import { openSkillView, forget, openMockExam } from './play/exam.ts'
import { saveLost, saveFile, lookFile, useFile } from './play/files.ts'
import { travel } from './play/travel.ts'
import { enter, startOver, showStart, awayMs } from './play/welcome.ts'
import { hear, changed, stuck, broken } from './play/news.ts'
import './play.css'

Object.assign(act, {
  apply, stop, revert, peek, show, hint, tip: nextTip, travel, pier: () => openPier(), letter: openNews, later: putOff, skill: openSkillView, exam: (what) => void openMockExam(what),
  enter, startOver, keep, forget, saveFile, saveLost, lookFile, useFile
} satisfies typeof act)

editor.onApply = apply
editor.onChange = typed
view.setPurse(() => hud.coinAt())
view.onLand(landCoin)
// 길을 외워 적을 때 칸의 번호를 알 수 있게 한다.
view.onPick((x, y) => { if (game.kind.id === 'town') toasts.show(`이 칸은 (${x}, ${y})이에요.`, { seconds: 4 }) })
letter.onDraft = (code) => { store.letter = code }
letter.onPass = () => engine.tell({ type: 'order-done' })
engine.onMessage = hear
engine.onState = changed
engine.onStuck = stuck
engine.onBroken = broken
engine.onLost = lostTry
setInterval(keep, 5000)
addEventListener('pagehide', keep)

// 두 탭이 서로의 저장을 덮어쓰지 않게, 나중에 연 탭만 섬을 맡는다.
navigator.locks?.request('living-island', { steal: true }, () => new Promise(() => {})).catch(() => {
  stopKeeping()
  engine.close()
  toasts.show('다른 탭에서 섬을 열어서 여기서는 멈췄어요.', { kind: 'bad', seconds: 1e6, action: { name: '여기서 하기', act: () => location.reload() } })
})

settings.set(store.settings)
shop.set([])
hud.set({ resources: [coin(game.here.world?.coins ?? 0)], perMinute: null, ...game.kind.id === 'town' ? { names: { rate: '분당 조개', prices: '소포' }, prices: [] } : { prices: [{ icon: 'berry' as const, name: CROPS.berry.name, price: CROPS.berry.value }] } })
drawMoney()
envelope.set(null)
drawGoal()
drawGuide()
show(0)
// 파이썬을 켜는 동안에도 섬은 보이게 한다.
view.setState(openIsland(game.here.world).state())
showStart()
layout.onClear((clear) => view.setInsets(clear))
void isolate().then(() => engine.start(game.here.world, game.here.running, awayMs))

// 그림이 느린 PC에서는 덜 그린다.
setTimeout(() => { if (!document.hidden && (view.stats().fps ?? 60) < 30) view.setQuality('low') }, 8000)
if (location.hash === '#stats') Object.assign(window, { view })
if (import.meta.env.PROD && 'serviceWorker' in navigator) void again(() => navigator.serviceWorker.register('./sw.js')).catch(() => {})
