// 소리를 낼지, 얼마나 크게 낼지, 몇 번째 음으로 낼지 정합니다. 소리 장치 없이도 시험할 수 있게 떼어 두었습니다.

export type SoundName = 'harvest' | 'plant' | 'buy' | 'record' | 'goal' | 'fail' | 'letter' | 'apply' | 'bell'

export type GateAnswer = { step: number; loudness: number }

/** 같은 소리가 다시 나기까지 두는 시간(ms). */
const REST: Record<SoundName, number> = {
  harvest: 70,
  plant: 110,
  buy: 120,
  record: 1500,
  goal: 1000,
  fail: 700,
  letter: 1200,
  apply: 150,
  bell: 4000
}

/** 이 시간(ms) 안에 이어서 수확하면 음이 한 칸 올라갑니다. */
const CHAIN = 1400
/** 여기까지 올라간 뒤에는 위쪽 몇 음을 오르내립니다. 끝없이 높아지면 귀가 아픕니다. */
const TOP = 11
const HOVER = [11, 9, 10, 8]
/** 1초에 이보다 많이 나면 하나하나를 작게 냅니다. */
const CALM = 4

export function createGate() {
  const last = new Map<SoundName, number>()
  let recent: number[] = []
  let chain = -1
  let lastHarvest = -Infinity

  return {
    /** 지금 내도 되면 음의 높이와 크기를, 너무 잦으면 null을 줍니다. */
    ask(name: SoundName, now: number): GateAnswer | null {
      if (now - (last.get(name) ?? -Infinity) < REST[name]) return null
      last.set(name, now)

      let step = 0
      if (name === 'harvest') {
        chain = now - lastHarvest <= CHAIN ? chain + 1 : 0
        lastHarvest = now
        step = chain <= TOP ? chain : HOVER[(chain - TOP) % HOVER.length]
      }

      if (name !== 'harvest' && name !== 'plant') return { step, loudness: 1 }
      recent = recent.filter((at) => now - at < 1000)
      recent.push(now)
      return { step, loudness: Math.max(0.35, Math.min(1, CALM / recent.length)) }
    }
  }
}
