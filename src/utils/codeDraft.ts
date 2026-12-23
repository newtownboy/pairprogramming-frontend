/** 서버에 아직 저장되지 않은 코드. 이 브라우저에 임시로 보관한다. */
export interface CodeDraft {
  code: string
  // 이 코드를 쓰기 시작할 때 서버에 있던 코드
  base: string
  // 저장을 요청했지만 응답을 확인하지 못한 코드
  sent: string | null
}

/** 토큰에서 회원 번호를 꺼낸다. 임시 보관 키를 나누는 데만 쓰고, 권한 확인은 서버가 한다. */
export const currentMemberId = (): string | null => {
  try {
    const payload = localStorage.getItem('accessToken')!.split('.')[1]
    const { memberId } = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')))
    return memberId == null ? null : String(memberId)
  } catch {
    return null
  }
}

/** 회원을 모르면 null이고, 이때는 보관하지 않는다. */
export const draftKey = (memberId: string | null, problemId: string, language: string): string | null =>
  memberId === null ? null : `pairprogramming:draft:${memberId}:${problemId}:${language}`

export const readDraft = (key: string | null): CodeDraft | null => {
  if (key === null) return null
  try {
    const draft = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (typeof draft?.code !== 'string' || typeof draft.base !== 'string') return null
    return { code: draft.code, base: draft.base, sent: typeof draft.sent === 'string' ? draft.sent : null }
  } catch {
    return null
  }
}

/** 보관했으면 true. 저장 공간이 없거나 막혀 있으면 false. */
export const writeDraft = (key: string | null, { code, base, sent }: CodeDraft): boolean => {
  if (key === null) return false
  try {
    localStorage.setItem(key, JSON.stringify({ code, base, sent }))
    return true
  } catch {
    return false
  }
}

/** 서버에 저장된 코드와 같을 때만 지운다. 다른 탭에서 더 쓴 코드는 남긴다. */
export const removeDraft = (key: string | null, savedCode: string) => {
  if (key !== null && readDraft(key)?.code === savedCode) localStorage.removeItem(key)
}

/** 서버에 있는 코드와 같으면 true. 응답을 확인하지 못한 저장이 있으면 서버 코드를 알 수 없어 false. */
export const isSaved = ({ code, base, sent }: CodeDraft): boolean => code === base && sent === null

/**
 * 화면의 코드와 서버 코드가 다를 때 어느 쪽을 쓸지 정한다.
 * - server: 저장 안 한 코드가 없어서 서버 코드를 쓴다.
 * - local: 서버 코드가 그대로라서, 그 뒤에 쓴 코드를 쓴다.
 * - conflict: 서버 코드가 다른 곳에서 바뀌었다. 사용자가 고른다.
 */
export const chooseCode = (draft: CodeDraft, serverCode: string): 'server' | 'local' | 'conflict' => {
  if (draft.code === serverCode || isSaved(draft)) return 'server'
  return serverCode === draft.base || serverCode === draft.sent ? 'local' : 'conflict'
}
