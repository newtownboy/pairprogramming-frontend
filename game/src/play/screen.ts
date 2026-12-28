// 화면에 놓인 것. 단추가 하는 일은 모르고, act에 적힌 것을 부르기만 한다.
import { Editor } from '../editor.ts'
import { lostSaves } from '../rescue.ts'
import { createSound } from '../sound/index.ts'
import { createBubble, createRiver, createCodePanel, createGoal, createGuide, createHud, createLayout, createLetter, createSettings, createShop, createSkill, createToasts, createWelcome } from '../ui/index.ts'
import { createIslandView } from '../view/index.ts'
import { lost, store, engine } from './game.ts'

/** 화면의 단추가 부르는 일. 화면을 만드는 쪽이 하는 일을 몰라도 되게, main.ts가 한꺼번에 채운다. */
export const act = {} as {
  apply(): void; stop(): void; revert(): void; peek(): void; show(robot: number): void
  hint(): void; tip(): void; travel(): void; pier(): void
  letter(): void; later(): void; skill(): void; exam(what: 'start' | 'go' | 'result'): void
  enter(): void; startOver(): void; keep(): void; forget(): void
  saveFile(): void; saveLost(): void; lookFile(file: File): Promise<string | null>; useFile(): boolean
}

export const view = createIslandView(document.getElementById('island')!)
export const sound = createSound(store.settings.volume)
export const hud = createHud({ revert: () => act.revert() })
export const goalBox = createGoal({ hint: () => act.hint(), tip: () => act.tip() })
export const shop = createShop({ buy: (id) => engine.tell({ type: 'buy', id }), travel: () => act.travel() })
export const panel = createCodePanel({ apply: () => act.apply(), stop: () => act.stop(), revert: () => act.revert(), peek: () => act.peek(), tab: (id) => act.show(Number(id)), jump: () => editor.focus(), guide: () => guide.open(), settings: () => settings.open(), pier: () => act.pier(), key: (text) => editor.type(text) })
export const guide = createGuide({ insert(code) { editor.value = code; guide.close(); editor.focus() } })
export const envelope = createLetter({ accept: () => act.letter(), later: () => act.later() })
export const bubble = createBubble()
export const river = createRiver()
export const welcome = createWelcome({ motion: () => { store.settings.motion = 'full'; settings.set(store.settings); act.keep() }, start: () => act.enter(), fresh: () => act.startOver(), back: () => act.enter() })
export const settings = createSettings({ change(value) { store.settings = value; sound.setVolume(value.volume); act.keep() }, tryVolume: () => sound.play('harvest'), reset: () => act.startOver(), skill: () => act.skill(), forget: () => act.forget(), backup: { save: () => act.saveFile(), saveLost: lost || lostSaves().length ? () => act.saveLost() : undefined, look: (file) => act.lookFile(file), use: () => act.useFile() } })
export const skillView = createSkill({ mock: (what) => act.exam(what) })
export const toasts = createToasts()

export const layout = createLayout({
  hud: hud.el, goal: goalBox.el, shop: shop.el, code: panel.el, guide: guide.el, letter: envelope.el, envelope: envelope.notice,
  river: river.el, bubble: bubble.el, welcome: welcome.el, settings: settings.el, toasts: toasts.el
})

document.body.append(layout.el, skillView.el)
panel.editor.classList.add('editor')

export const editor = new Editor(panel.editor, '토리에게 줄 코드 쪽지')
