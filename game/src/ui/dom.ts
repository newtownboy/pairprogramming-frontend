type Child = Node | string | number | null | undefined | false
type Props = Record<string, unknown>

/** 태그 하나를 만듭니다. on으로 시작하면 이벤트, 불리언은 있음/없음, 나머지는 속성입니다. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag)
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value as EventListener)
    else if (typeof value === 'boolean') el.toggleAttribute(key, value)
    else if (value != null) el.setAttribute(key, String(value))
  }
  for (const child of children) if (child !== null && child !== undefined && child !== false) el.append(child instanceof Node ? child : String(child))
  return el
}

/** 바뀐 때만 글을 고칩니다. 매초 불러도 화면 낭독기가 되읽지 않습니다. */
export function say(el: Element, text: string) {
  if (el.textContent !== text) el.textContent = text
}

export const count = (value: number) => Math.round(value).toLocaleString('ko-KR')

/** 나타날 때 움직임을 처음부터 다시 틉니다. */
export function replay(el: Element, name: string) {
  if (el.classList.contains(name)) {
    el.classList.remove(name)
    void (el as HTMLElement).offsetWidth
  }
  el.classList.add(name)
  // 끝나면 떼어 두어, 다음에 틀 때 화면 배치를 다시 계산하지 않게 합니다.
  el.addEventListener('animationend', function end(event) {
    if (event.target !== el) return
    el.classList.remove(name)
    el.removeEventListener('animationend', end)
  })
}

/** 백틱으로 감싼 부분을 코드 글자로 바꿉니다. 줄 바꿈이 있으면 들여쓰기가 보이는 덩어리로 그립니다. HTML은 해석하지 않습니다. */
export function rich(text: string): DocumentFragment {
  const out = document.createDocumentFragment()
  let block = false
  text.split('`').forEach((part, i) => {
    if (i % 2) {
      block = part.includes('\n')
      if (part) out.append(block ? h('pre', { class: 'block' }, h('code', {}, part.replace(/^\n+|\s+$/g, ''))) : h('code', {}, part))
    } else {
      // 덩어리 바로 뒤의 줄 바꿈은 빈 줄로 보이므로 하나 뺍니다.
      const words = block ? part.replace(/^\n/, '') : part
      if (words) out.append(words)
    }
  })
  return out
}
