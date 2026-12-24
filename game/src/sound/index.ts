import { createGate, type SoundName } from './gate.ts'
import { voices } from './voices.ts'

export type { SoundName }

export type Sound = {
  /** 소리를 냅니다. 너무 잦거나, 꺼져 있거나, 아직 아무것도 누르지 않았으면 조용히 넘어갑니다. */
  play(name: SoundName): void
  /** 0(끔)~1 */
  setVolume(volume: number): void
  dispose(): void
}

/** 한꺼번에 울릴 수 있는 소리 수. 넘으면 수확과 심기 소리를 건너뜁니다. */
const MOST = 10

/** 큰 소리가 겹쳐도 찢어지지 않게 누르고, 짧은 울림을 조금 섞습니다. */
export function connectOutput(ctx: BaseAudioContext) {
  const input = ctx.createGain()
  const press = ctx.createDynamicsCompressor()
  press.threshold.value = -14
  press.ratio.value = 6
  press.attack.value = 0.003
  press.release.value = 0.18

  const echo = ctx.createDelay(0.3)
  const back = ctx.createGain()
  const soft = ctx.createBiquadFilter()
  echo.delayTime.value = 0.11
  back.gain.value = 0.16
  soft.type = 'lowpass'
  soft.frequency.value = 1800

  input.connect(press)
  input.connect(echo).connect(soft).connect(back)
  back.connect(echo)
  back.connect(press)
  press.connect(ctx.destination)
  return input
}

export function createSound(volume = 0.6): Sound {
  const gate = createGate()
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let level = volume
  let ringing: number[] = []

  // 브라우저는 사람이 무언가를 누르기 전에는 소리를 막습니다. 그때까지 장치를 만들지도 않습니다.
  const wake = () => {
    if (level === 0) return
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' })
      master = connectOutput(ctx)
      master.gain.value = level
    }
    if (ctx.state === 'suspended') void ctx.resume()
  }
  addEventListener('pointerdown', wake, true)
  addEventListener('keydown', wake, true)

  const rest = () => {
    if (document.hidden) void ctx?.suspend()
    else if (level > 0) void ctx?.resume()
  }
  document.addEventListener('visibilitychange', rest)

  return {
    play(name) {
      if (!ctx || !master || ctx.state !== 'running' || level === 0) return
      const now = ctx.currentTime
      ringing = ringing.filter((end) => end > now)
      const small = name === 'harvest' || name === 'plant'
      if (small && ringing.length >= MOST) return
      const answer = gate.ask(name, now * 1000)
      if (!answer) return
      ringing.push(now + (small ? 0.42 : 1))
      voices[name]({ ctx, to: master, at: now + 0.005 }, answer.step, answer.loudness)
    },
    setVolume(next) {
      level = Math.min(1, Math.max(0, next))
      if (ctx && master) master.gain.setTargetAtTime(level, ctx.currentTime, 0.02)
    },
    dispose() {
      removeEventListener('pointerdown', wake, true)
      removeEventListener('keydown', wake, true)
      document.removeEventListener('visibilitychange', rest)
      void ctx?.close()
      ctx = null
    }
  }
}
