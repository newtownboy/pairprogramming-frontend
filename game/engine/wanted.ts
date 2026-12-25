import type { IslandKind, Upgrade } from './island.ts'

/** 목표를 끝내려면 있어야 하는 물건. 한 줄에 여럿이면 그 가운데 하나만 있으면 된다. */
const NEEDED: Record<string, string[][]> = {
  walk: [['walk']], field2: [['field2']], wheat: [['wheat']], field3: [['field3']], mix: [['carrot', 'pumpkin']], prices: [['market']],
  rich: [['lookout'], ['robot2'], ['grape']], team: [['robot3']], lighthouse: [['lighthouse']],
  town2: [['town2']], map: [['map']], full: [['bag']], split: [['bori']], drift: [['raft']], belltower: [['belltower']]
}

/**
 * 지금 목표를 위해 업그레이드의 맨 앞에 둘 물건. item은 지금 가게에 있는 것이고, target은 목표에 필요한 것이다.
 * 둘이 다르면 item을 사야 target이 나타난다. 예: 시세판(target)은 호박씨(item)를 사야 나온다.
 */
export function wanted({ goals, upgrades }: Pick<IslandKind<any>, 'goals' | 'upgrades'>, owned: string[], goal: number): { item: Upgrade; target: Upgrade }[] {
  const find = (id: string) => upgrades.find((each) => each.id === id)!
  const first = (each: Upgrade): Upgrade => {
    const before = each.needs?.find((id) => !owned.includes(id))
    return before ? first(find(before)) : each
  }
  return (NEEDED[goals[goal]?.id] ?? []).filter((ids) => !ids.some((id) => owned.includes(id))).map(([id]) => ({ item: first(find(id)), target: find(id) }))
}
