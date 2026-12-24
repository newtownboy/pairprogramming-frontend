import { CROPS, type Kind } from '../engine/numbers.ts'
import type { Entry } from './content/index.ts'

export const cropName = (kind: string) => CROPS[kind as Kind]?.name ?? kind
export const opened = (entry: Entry, owned: string[]) => !entry.needs || owned.includes(entry.needs)
/** 코드 글자를 따로 그릴 수 없는 곳에서는 백틱을 뗀다. */
export const plain = (text: string) => text.replaceAll('`', '')
