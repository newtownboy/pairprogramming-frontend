// 진행을 이 브라우저에 남긴다.
import { save } from '../store.ts'
import { lost, store } from './game.ts'
import { toasts } from './screen.ts'

let warned = false
// 원래 저장을 따로 남기지 못했으면 덮어쓰지 않는다.
let closing = lost !== null && !(lost as { kept: boolean }).kept

export function keep() {
  if (closing || save(store) || warned) return
  warned = true
  toasts.show('이 브라우저에는 저장할 수 없어요. 창을 닫으면 진행이 사라져요.', { kind: 'bad' })
}

/** 이 뒤로는 저장하지 않는다. */
export const stopKeeping = () => { closing = true }

let asked = false

/** 오래 안 와도 브라우저가 진행을 지우지 않게 부탁한다. 묻는 창을 띄우는 브라우저도 있어 조금 논 뒤에 한 번만 한다. */
export function protect() {
  if (asked) return
  asked = true
  void navigator.storage?.persist?.().catch(() => {})
}
