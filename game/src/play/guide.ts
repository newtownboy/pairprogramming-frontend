// 명령 도감
import { josa } from '../../engine/josa.ts'
import type { Entry } from '../content/index.ts'
import { opened } from '../guide.ts'
import { game, words } from './game.ts'
import { guide } from './screen.ts'

const GROUPS: Record<Entry['kind'], string> = { function: '토리에게 시키는 말', variable: '섬이 알려 주는 값', syntax: '파이썬 문법' }

export function drawGuide() {
  const owned = game.status?.owned ?? game.here.world?.owned ?? []
  guide.set([...words().guide, ...words().syntax].map((each) => ({
    id: each.name, group: GROUPS[each.kind], name: each.call, what: `${each.text} ${each.when}\n${each.more}`, example: each.example,
    isNew: game.newCommands.has(each.name), locked: opened(each, owned) ? undefined : `업그레이드에서 ${josa(`"${game.kind.upgrades.find((up) => up.id === each.needs)!.name}"`, '을', '를')} 사면 열려요.`
  })))
}
