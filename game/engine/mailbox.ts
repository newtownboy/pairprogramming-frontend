const [LOCK, PUTS, USED] = [0, 1, 2]
const HEAD = 12
const SIZE = 4 * 1024 * 1024

export const newMemory = () => new SharedArrayBuffer(HEAD + SIZE)

/** 멈춰서 기다리는 Worker에게 보내는 우편함. 받는 쪽은 편지가 올 때까지 그 자리에 멈춘다. */
export class Mailbox<T> {
  private flags: Int32Array
  private bytes: Uint8Array

  constructor(memory: SharedArrayBuffer) {
    this.flags = new Int32Array(memory, 0, 3)
    this.bytes = new Uint8Array(memory, HEAD)
  }

  put(message: T) {
    // JSON에는 줄바꿈이 그대로 들어가지 않아 줄로 나눌 수 있다.
    const text = new TextEncoder().encode(JSON.stringify(message) + '\n')
    this.locked(() => {
      const used = this.flags[USED]
      if (used + text.length > this.bytes.length) throw new Error('우편함이 가득 참')
      this.bytes.set(text, used)
      this.flags[USED] = used + text.length
    })
    Atomics.add(this.flags, PUTS, 1)
    Atomics.notify(this.flags, PUTS)
  }

  /** 온 것을 모두 꺼낸다. 없으면 올 때까지 멈춘다. */
  take(): T[] {
    for (;;) {
      const puts = Atomics.load(this.flags, PUTS)
      const text = this.locked(() => {
        const copy = this.bytes.slice(0, this.flags[USED])
        this.flags[USED] = 0
        return copy
      })
      if (text.length) return new TextDecoder().decode(text).trimEnd().split('\n').map((line) => JSON.parse(line) as T)
      Atomics.wait(this.flags, PUTS, puts)
    }
  }

  /** 베끼는 동안만 잠그므로 돌면서 기다려도 짧다. */
  private locked<R>(work: () => R): R {
    while (Atomics.compareExchange(this.flags, LOCK, 0, 1) !== 0);
    try { return work() } finally { Atomics.store(this.flags, LOCK, 0) }
  }
}
