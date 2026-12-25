import { h } from './dom.ts'

const KEYS: [text: string, name: string][] = [['    ', '들여쓰기'], ['(', '여는 괄호'], [')', '닫는 괄호'], [':', '콜론'], ["'", '따옴표'], ['=', '같음'], ['[', '여는 대괄호'], [']', '닫는 대괄호']]

/** 휴대폰 자판으로 치기 힘든 글자들. 손가락으로 쓰는 화면에서만 보입니다. */
export function createKeys(type: (text: string) => void) {
  return h('div', { class: 'keys', role: 'toolbar', 'aria-label': '코드 글자' }, ...KEYS.map(([text, name]) =>
    // 누를 때 초점을 가져가면 자판이 내려갑니다.
    h('button', { type: 'button', 'aria-label': name, onpointerdown: (e: Event) => e.preventDefault(), onmousedown: (e: Event) => e.preventDefault(), onclick: () => type(text) }, text.trim() || name)))
}
