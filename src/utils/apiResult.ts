export interface TestCaseResult {
  problemTestCaseNo: number
  input: string | null
  expectedOutput: string | null
  actualOutput: string | null
  message: string | null
  status: 'SUCCESS' | 'FAIL'
  // 서버가 긴 값의 앞부분만 보냈으면 true. 없으면 전체 값이다.
  inputTruncated?: boolean
  expectedOutputTruncated?: boolean
  actualOutputTruncated?: boolean
}

export type RunState =
  | { kind: 'idle' }
  | { kind: 'running' }
  | { kind: 'graded'; language: string; cases: TestCaseResult[] }
  | { kind: 'compile-error' | 'server-error' | 'network-error'; message: string }

interface ApiBody {
  status?: string
  message?: string | null
  data?: unknown
  judge?: { status?: string } | null
}

const DEFAULT_SERVER_MESSAGE = '서버가 요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.'

// 백엔드는 컴파일 오류와 서버 오류를 같은 모양(HTTP 200, status ERROR)으로 준다.
// judge가 없으면 javac와 파이썬 SyntaxError 메시지에 들어 있는 파일 이름과 줄 번호로 구분한다.
const COMPILE_MESSAGE = /\.java:\d+: error:|\(solution\.py, line \d+\)/

const isCompileError = (body: ApiBody) =>
  body.judge?.status === 'COMPILE_ERROR' || COMPILE_MESSAGE.test(body.message ?? '')

/** 채점 응답 본문을 화면에 보여 줄 상태로 바꾼다. */
export const toRunState = (body: ApiBody, language: string): RunState => {
  if (body?.status === 'SUCCESS' && Array.isArray(body.data)) {
    return { kind: 'graded', language, cases: body.data }
  }
  return {
    kind: isCompileError(body ?? {}) ? 'compile-error' : 'server-error',
    message: body?.message || DEFAULT_SERVER_MESSAGE
  }
}

/** axios가 던진 오류를 서버가 답한 경우와 답이 없는 경우로 나눈다. */
export const toRequestError = (error: any): { kind: 'server-error' | 'network-error'; message: string } => {
  if (error?.response) {
    const message = error.response.data?.message || DEFAULT_SERVER_MESSAGE
    return { kind: 'server-error', message: `${message} (HTTP ${error.response.status})` }
  }
  if (error?.code === 'ECONNABORTED') {
    return { kind: 'network-error', message: '서버 응답이 너무 오래 걸려 기다리기를 멈췄습니다. 잠시 후 다시 시도해 주세요.' }
  }
  return { kind: 'network-error', message: '서버에 연결하지 못했습니다. 네트워크와 서버 상태를 확인해 주세요.' }
}
