type Child = Node | string | null

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, name = '', ...children: Child[]) {
  const node = document.createElement(tag)
  if (name) node.className = name
  node.append(...children.filter((each) => each !== null))
  return node
}

export function button(name: string, label: string, click: () => void) {
  const node = el('button', name, label)
  node.type = 'button'
  node.onclick = click
  return node
}
