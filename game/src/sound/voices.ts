// 소리 하나하나를 만드는 곳. 녹음 파일 없이 Web Audio로 그 자리에서 만듭니다.
import type { SoundName } from './gate.ts'

type Out = { ctx: BaseAudioContext; to: AudioNode; at: number }

/** 다장조 오음계. 어떤 순서로 겹쳐도 부딪히지 않습니다. */
const SCALE = [0, 2, 4, 7, 9]
const note = (step: number, base = 392) => base * 2 ** ((SCALE[step % 5] + 12 * Math.floor(step / 5)) / 12)

/** 나무 건반: 낮은 몸통 소리에 짧고 높은 배음을 얹습니다. */
function mallet({ ctx, to, at }: Out, frequency: number, loud: number, length = 0.42) {
  for (const [ratio, level, life] of [
    [1, 1, length],
    [3.93, 0.22, length * 0.28],
    [9.2, 0.06, length * 0.1]
  ]) {
    const tone = ctx.createOscillator()
    const gain = ctx.createGain()
    tone.frequency.value = frequency * ratio
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(loud * level, at + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + life)
    tone.connect(gain).connect(to)
    tone.start(at)
    tone.stop(at + life + 0.02)
  }
}

let noise: AudioBuffer | null = null
function noiseOf(ctx: BaseAudioContext) {
  if (noise?.sampleRate === ctx.sampleRate) return noise
  noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate)
  const data = noise.getChannelData(0)
  // 매번 같은 소리가 나도록 씨앗이 정해진 난수를 씁니다.
  let seed = 7
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 16807) % 2147483647
    data[i] = (seed / 2147483647) * 2 - 1
  }
  return noise
}

/** 흙, 종이처럼 음이 없는 소리 */
function rustle({ ctx, to, at }: Out, frequency: number, loud: number, length: number, sharp = 1.2) {
  const source = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()
  source.buffer = noiseOf(ctx)
  filter.type = 'bandpass'
  filter.frequency.value = frequency
  filter.Q.value = sharp
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(loud, at + length * 0.2)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  source.connect(filter).connect(gain).connect(to)
  source.start(at)
  source.stop(at + length + 0.02)
}

/** 미끄러지는 둥근 소리 */
function slide({ ctx, to, at }: Out, from: number, down: number, loud: number, length: number) {
  const tone = ctx.createOscillator()
  const gain = ctx.createGain()
  tone.type = 'triangle'
  tone.frequency.setValueAtTime(from, at)
  tone.frequency.exponentialRampToValueAtTime(down, at + length * 0.7)
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(loud, at + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  tone.connect(gain).connect(to)
  tone.start(at)
  tone.stop(at + length + 0.02)
}

/**
 * 종탑의 종. 쇠의 배음은 정수배가 아니라서 건반과 다르게 들립니다.
 * 높은 배음부터 사라지고, 한 음 아래의 웅웅거림이 끝까지 남습니다. 조금 어긋난 두 소리가 겹쳐 맥놀이가 생깁니다.
 */
function bell({ ctx, to, at }: Out, frequency: number, loud: number, length: number) {
  for (const [ratio, level, life] of [[0.5, 0.5, 1], [1, 1, 0.75], [1.183, 0.55, 0.6], [1.506, 0.3, 0.45], [2, 0.6, 0.4], [2.514, 0.22, 0.22], [2.662, 0.2, 0.2], [3.011, 0.18, 0.16], [4.166, 0.12, 0.1]]) {
    for (const beat of [-0.6, 0.6]) {
      const tone = ctx.createOscillator()
      const gain = ctx.createGain()
      tone.frequency.value = frequency * ratio + beat
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime((loud * level) / 2, at + 0.006)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length * life)
      tone.connect(gain).connect(to)
      tone.start(at)
      tone.stop(at + length * life + 0.02)
    }
  }
}

const later = (out: Out, seconds: number): Out => ({ ...out, at: out.at + seconds })

export const voices: Record<SoundName, (out: Out, step: number, loud: number) => void> = {
  harvest(out, step, loud) {
    rustle(out, 3200, 0.05 * loud, 0.07)
    mallet(out, note(step), 0.46 * loud)
  },
  plant(out, _step, loud) {
    slide(out, 190, 95, 0.5 * loud, 0.14)
    rustle(out, 900, 0.15 * loud, 0.08)
  },
  buy(out) {
    ;[0, 2, 4, 5].forEach((step, i) => mallet(later(out, i * 0.065), note(step, 523.25), 0.24, 0.5))
    rustle(later(out, 0.2), 6500, 0.03, 0.25, 3)
  },
  record(out) {
    ;[0, 2, 3, 5].forEach((step, i) => mallet(later(out, i * 0.12), note(step), 0.26, 0.5))
    ;[5, 7, 8].forEach((step) => mallet(later(out, 0.56), note(step), 0.17, 1.3))
  },
  goal(out) {
    ;[0, 3, 5].forEach((step, i) => mallet(later(out, i * 0.1), note(step), 0.25, 0.7))
  },
  fail(out) {
    // 혼내는 소리가 아니라 "어라?"에 가깝게, 낮고 둥글게 두 번.
    slide(out, 262, 247, 0.24, 0.16)
    slide(later(out, 0.15), 208, 165, 0.26, 0.3)
  },
  letter(out) {
    rustle(out, 2400, 0.12, 0.13, 0.8)
    rustle(later(out, 0.12), 3400, 0.09, 0.16, 0.8)
    mallet(later(out, 0.26), note(7), 0.2, 0.8)
    mallet(later(out, 0.42), note(5), 0.2, 1)
  },
  apply(out) {
    mallet(out, note(0), 0.2, 0.16)
    mallet(later(out, 0.07), note(3), 0.22, 0.26)
  },
  bell(out) {
    // 멀리까지 퍼지게 천천히 세 번. 뒤로 갈수록 작아집니다.
    ;[0.2, 0.16, 0.12].forEach((loud, i) => {
      rustle(later(out, i * 1.5), 2600, loud * 0.2, 0.05)
      bell(later(out, i * 1.5), 233.08, loud, 4.5)
    })
  }
}
