// 열지 못한 저장을 지우지 않고 따로 남긴다. 다음 판에서 고치면 되찾을 수 있다.
import { wrap } from './backup.ts'

const KEY = 'toris-island-lost-'

const lostKeys = () => { try { return Object.keys(localStorage).filter((key) => key.startsWith(KEY)) } catch { return [] } }

/** 남길 자리가 없으면 false. 그때는 원래 저장을 덮어쓰면 안 된다. */
export function keepAside(text: string) {
  try {
    const keys = lostKeys()
    // 덮어쓰기 전에 창이 닫혀 다시 온 것이면 한 벌만 둔다.
    if (keys.some((key) => localStorage.getItem(key) === text)) return true
    let number = 1
    while (keys.includes(KEY + number)) number++
    localStorage.setItem(KEY + number, text)
    return localStorage.getItem(KEY + number) === text
  } catch { return false }
}

export const lostSaves = () => lostKeys().map((key) => localStorage.getItem(key)!)

/** 나중에 "가져오기"로 다시 열어 볼 수 있는 모양으로 싼다. 읽을 수도 없는 글이면 그대로 둔다. */
export function wrapLost(text: string) {
  try { return wrap(JSON.parse(text)) } catch { return text }
}
