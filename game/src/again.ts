/** 다시 받아도 소용없는 실패. 없는 파일(404)처럼 */
class Gone extends Error {}

const rest = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** 연결이 잠깐 끊겨도 끝나지 않게, 짧게 쉬며 다시 해 본다. */
export async function again<T>(work: () => Promise<T>, rests = [400, 1200]): Promise<T> {
  for (const ms of rests) {
    try { return await work() } catch (error) { if (error instanceof Gone) throw error }
    await rest(ms)
  }
  return work()
}

/** 파일 하나를 받는다. 받다가 끊긴 것도 처음부터 다시 받는다. */
export const bytes = (url: string, rests?: number[]) => again(async () => {
  const answer = await fetch(url)
  if (answer.ok) return answer.arrayBuffer()
  const text = `${url}: ${answer.status}`
  throw answer.status >= 500 || answer.status === 408 || answer.status === 429 ? new Error(text) : new Gone(text)
}, rests)
