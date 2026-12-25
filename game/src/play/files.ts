// 진행을 파일로 내보내고 가져온다.
import { ISLANDS } from '../../engine/islands.ts'
import { LARGEST, pack, unpack } from '../backup.ts'
import { lostSaves, wrapLost } from '../rescue.ts'
import { save } from '../store.ts'
import { lost, store } from './game.ts'
import { keep, stopKeeping } from './keep.ts'
import { count } from './money.ts'

export function saveLost() {
  const texts = lostSaves()
  if (lost && !lost.kept) texts.push(lost.text)
  texts.forEach((text, i) => download(wrapLost(text), `toris-island-lost-${i + 1}.json`))
}

/** 진행을 파일로 내려받는다. 밖으로 보내는 것은 없다. */
export function saveFile() {
  keep()
  download(pack(store), `toris-island-${new Date().toLocaleDateString('sv')}.json`)
}

function download(text: string, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}

let picked: ReturnType<typeof unpack> = null

export async function lookFile(file: File) {
  picked = file.size > LARGEST ? null : unpack(await file.text())
  if (!picked) return null
  const coins = Object.entries(picked.islands).map(([id, each]) => `${ISLANDS[id].name} ${count(each.world?.coins ?? 0)}${ISLANDS[id].money}`)
  return `파일 속 진행: ${coins.join(', ')}.`
}

export function useFile() {
  if (!picked || !save({ ...picked, settings: store.settings })) return false
  // 떠나면서 지금 진행으로 덮어쓰지 않게 한다.
  stopKeeping()
  location.reload()
  return true
}
