import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import ElementPlus, { ElNotification } from 'element-plus'
import axios from 'axios'
import QuestionView from '../QuestionView.vue'

vi.mock('axios', () => ({
  default: { defaults: { headers: { common: {} } }, get: vi.fn(), post: vi.fn() }
}))
vi.mock('simple-code-editor', () => ({
  default: {
    name: 'CodeEditor',
    props: ['modelValue', 'readOnly'],
    emits: ['update:modelValue', 'lang'],
    template: '<div />'
  }
}))
vi.mock('element-plus', async (importOriginal) => ({ ...(await importOriginal()), ElNotification: vi.fn() }))

const success = (data) => ({ data: { status: 'SUCCESS', message: null, data } })
const error = (message) => ({ data: { status: 'ERROR', message, data: null } })
const template = (language) => `${language} 기본 코드`

const deferred = () => {
  let resolve, reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

const login = (memberId) => {
  const payload = btoa(JSON.stringify({ memberId })).replace(/=+$/, '')
  localStorage.setItem('accessToken', `header.${payload}.signature`)
}
const loggedInMember = () => {
  const token = localStorage.getItem('accessToken')
  return token ? JSON.parse(atob(token.split('.')[1])).memberId : null
}

// 회원과 언어별로 마지막에 저장된 코드를 기억하는 가짜 서버
let server
const serverKey = (language) => `${loggedInMember()}:${language}`
const defaultGet = async (url, { params }) => {
  if (url === '/api/problems/detail') return success({ problemId: 1, title: '문제' })
  if (url === '/api/problems/format/clear') return success({ code: template(params.language), language: params.language })
  return success({
    code: server[serverKey(params.language)] ?? template(params.language),
    language: params.language,
    uuid: 'uuid'
  })
}
const defaultPost = async (url, body) => {
  server[serverKey(body.language)] = body.code
  return success(url === '/api/problems/compile' ? [] : null)
}

const confirm = vi.fn()
const open = async () => {
  const wrapper = mount(QuestionView, {
    global: {
      plugins: [ElementPlus],
      mocks: { $route: { params: { id: '1' } }, $confirm: confirm },
      stubs: { Refresh: true }
    }
  })
  await flushPromises()
  return wrapper
}
// 새로고침은 화면을 정리할 틈 없이 메모리만 사라지는 경우라서 unmount하지 않고 새로 띄운다.
const reload = async () => {
  vi.clearAllTimers()
  return open()
}

const editor = (wrapper) => wrapper.findComponent({ name: 'CodeEditor' })
const code = (wrapper) => editor(wrapper).props('modelValue')
const type = async (wrapper, value) => {
  editor(wrapper).vm.$emit('update:modelValue', value)
  await flushPromises()
}
const changeLanguage = async (wrapper, language) => {
  editor(wrapper).vm.$emit('lang', language)
  await flushPromises()
}
const pause = async () => {
  await vi.advanceTimersByTimeAsync(3000)
  await flushPromises()
}
const click = async (wrapper, text) => {
  await wrapper.findAll('button').find((b) => b.text() === text).trigger('click')
  await flushPromises()
}
const status = (wrapper) => wrapper.get('[data-test="save-status"]').text()
const conflict = (wrapper) => wrapper.find('[data-test="code-conflict"]')
const saves = () => axios.post.mock.calls.filter(([url]) => url === '/api/problems/answer').map(([, body]) => body)

enableAutoUnmount(afterEach)

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  localStorage.clear()
  login(1)
  server = {}
  confirm.mockResolvedValue('confirm')
  axios.get.mockImplementation(defaultGet)
  axios.post.mockImplementation(defaultPost)
})
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
})

describe('자동 저장', () => {
  it('입력이 멈추면 마지막 코드를 한 번 저장하고 상태를 바꾼다', async () => {
    const wrapper = await open()
    expect(status(wrapper)).toBe('저장됨')

    await type(wrapper, 'a')
    await type(wrapper, 'ab')
    expect(status(wrapper)).toContain('저장 안 됨')
    expect(saves()).toEqual([])

    const pending = deferred()
    axios.post.mockReturnValueOnce(pending.promise)
    await pause()
    expect(status(wrapper)).toBe('저장 중')

    pending.resolve(success(null))
    await flushPromises()
    expect(status(wrapper)).toBe('저장됨')
    expect(saves()).toEqual([{ code: 'ab', language: 'PYTHON', problemId: 1 }])
    expect(ElNotification).not.toHaveBeenCalled()
  })

  it.each([
    ['본문 ERROR', () => axios.post.mockResolvedValue(error('서버 오류'))],
    ['연결 실패', () => axios.post.mockRejectedValue(new Error('Network Error'))]
  ])('실패하면 저장 안 됨을 표시하고 새로고침 뒤 복원해 다시 저장한다: %s', async (_, arrange) => {
    arrange()
    const wrapper = await open()
    await type(wrapper, '실패한 코드')
    await pause()
    expect(status(wrapper)).toContain('저장 안 됨')

    axios.post.mockImplementation(defaultPost)
    const reloaded = await reload()
    expect(code(reloaded)).toBe('실패한 코드')
    await pause()
    expect(server['1:PYTHON']).toBe('실패한 코드')
    expect(status(reloaded)).toBe('저장됨')
  })

  it('화면을 떠나면 기다리지 않고 저장한다', async () => {
    const wrapper = await open()
    await type(wrapper, '떠나기 직전')
    wrapper.unmount()
    await flushPromises()

    expect(server['1:PYTHON']).toBe('떠나기 직전')
  })

  it('서버에 저장되면 브라우저에 남긴 코드를 지운다', async () => {
    const wrapper = await open()
    await type(wrapper, '코드')
    expect(localStorage.length).toBe(2)
    await pause()
    expect(localStorage.length).toBe(1)
  })
})

describe('새로고침과 언어 전환', () => {
  it('저장하기 전에 새로고침해도 코드가 남는다', async () => {
    const wrapper = await open()
    await type(wrapper, '쓰던 코드')

    expect(code(await reload())).toBe('쓰던 코드')
  })

  it('언어를 바꿨다 돌아오면 언어마다 쓰던 코드를 보여 준다', async () => {
    axios.post.mockRejectedValue(new Error('Network Error'))
    const wrapper = await open()
    await type(wrapper, '파이썬 코드')
    await changeLanguage(wrapper, 'JAVA')
    expect(code(wrapper)).toBe(template('JAVA'))
    await type(wrapper, '자바 코드')

    await changeLanguage(wrapper, 'PYTHON')
    expect(code(wrapper)).toBe('파이썬 코드')
    await changeLanguage(wrapper, 'JAVA')
    expect(code(wrapper)).toBe('자바 코드')
  })

  it('조회에 실패하면 보관한 코드를 보여 주고, 서버 코드를 확인한 뒤 저장한다', async () => {
    await type(await open(), '쓰던 코드')
    axios.get.mockImplementation(async (url, config) => {
      if (url === '/api/problems/format') throw new Error('Network Error')
      return defaultGet(url, config)
    })
    const wrapper = await reload()
    expect(code(wrapper)).toBe('쓰던 코드')

    await type(wrapper, '이어 쓴 코드')
    await pause()
    expect(saves()).toEqual([])

    axios.get.mockImplementation(defaultGet)
    server['1:PYTHON'] = '다른 곳에서 저장한 코드'
    await type(wrapper, '이어 쓴 코드 2')
    await pause()
    expect(saves()).toEqual([])
    expect(conflict(wrapper).exists()).toBe(true)
  })

  it('보관한 코드도 없이 조회에 실패하면 입력과 저장을 막고 Pull로 다시 부른다', async () => {
    axios.get.mockImplementation(async (url, config) =>
      url === '/api/problems/format' ? error('서버 오류') : defaultGet(url, config))
    const wrapper = await open()
    expect(status(wrapper)).toContain('불러오지 못했습니다')
    expect(editor(wrapper).props('readOnly')).toBe(true)
    await click(wrapper, 'Save')
    expect(axios.post).not.toHaveBeenCalled()

    axios.get.mockImplementation(defaultGet)
    await click(wrapper, 'Pull')
    expect(code(wrapper)).toBe(template('PYTHON'))
    expect(editor(wrapper).props('readOnly')).toBe(false)
  })
})

describe('늦게 온 응답', () => {
  it('늦게 온 조회 응답이 다른 언어의 코드를 덮지 않는다', async () => {
    const python = deferred()
    axios.get.mockImplementation((url, config) =>
      url === '/api/problems/format' && config.params.language === 'PYTHON' ? python.promise : defaultGet(url, config))
    const wrapper = await open()
    await changeLanguage(wrapper, 'JAVA')
    expect(code(wrapper)).toBe(template('JAVA'))

    python.resolve(success({ code: '늦은 파이썬', language: 'PYTHON', uuid: 'uuid' }))
    await flushPromises()
    expect(code(wrapper)).toBe(template('JAVA'))
    await changeLanguage(wrapper, 'PYTHON')
    expect(code(wrapper)).toBe('늦은 파이썬')
  })

  it('저장 중에 더 쓴 코드는 저장 안 됨으로 남고 이어서 저장된다', async () => {
    const wrapper = await open()
    const first = deferred()
    axios.post.mockReturnValueOnce(first.promise)
    await type(wrapper, '첫 번째')
    await pause()
    await type(wrapper, '두 번째')
    await pause()
    expect(saves()).toHaveLength(1)

    first.resolve(success(null))
    await flushPromises()
    expect(code(wrapper)).toBe('두 번째')
    expect(saves().map((s) => s.code)).toEqual(['첫 번째', '두 번째'])
    expect(status(wrapper)).toBe('저장됨')
  })

  it('저장 응답을 못 받았지만 서버에는 저장된 경우 충돌로 보지 않는다', async () => {
    const wrapper = await open()
    axios.post.mockImplementationOnce(async (url, body) => {
      await defaultPost(url, body)
      throw new Error('Network Error')
    })
    await type(wrapper, '첫 번째')
    await pause()
    await type(wrapper, '두 번째')

    const reloaded = await reload()
    expect(code(reloaded)).toBe('두 번째')
    expect(conflict(reloaded).exists()).toBe(false)
  })

  it.each([
    ['그대로 있을 때', async (wrapper) => wrapper],
    ['새로고침했을 때', async () => reload()]
  ])('저장 응답을 못 받은 뒤 원래 코드로 되돌리면 되돌린 코드를 다시 저장한다: %s', async (_, next) => {
    const wrapper = await open()
    axios.post.mockImplementationOnce(async (url, body) => {
      await defaultPost(url, body)
      throw new Error('Network Error')
    })
    await type(wrapper, '첫 번째')
    await pause()
    await type(wrapper, template('PYTHON'))
    expect(status(wrapper)).toContain('저장 안 됨')

    const current = await next(wrapper)
    expect(code(current)).toBe(template('PYTHON'))
    await pause()
    expect(server['1:PYTHON']).toBe(template('PYTHON'))
    expect(status(current)).toBe('저장됨')
  })

  it('서버 코드를 확인하지 못한 채 실행하면 확인한 뒤의 코드를 실행한다', async () => {
    await type(await open(), '쓰던 코드')
    axios.get.mockImplementation(async (url, config) => {
      if (url === '/api/problems/format') throw new Error('Network Error')
      return defaultGet(url, config)
    })
    const wrapper = await reload()
    await type(wrapper, template('PYTHON'))
    axios.get.mockImplementation(defaultGet)
    server['1:PYTHON'] = '다른 기기 코드'
    await click(wrapper, 'Run')

    expect(code(wrapper)).toBe('다른 기기 코드')
    expect(server['1:PYTHON']).toBe('다른 기기 코드')
  })

  it('실행하는 동안 고친 코드는 실행이 끝난 뒤 저장한다', async () => {
    // 서버는 채점이 끝날 때 실행한 코드를 저장한다. 먼저 저장하면 예전 코드로 덮인다.
    const wrapper = await open()
    await type(wrapper, '실행한 코드')
    const running = deferred()
    axios.post.mockImplementationOnce(async (url, body) => {
      await running.promise
      return defaultPost(url, body)
    })
    await click(wrapper, 'Run')
    await type(wrapper, '고친 코드')
    await pause()
    expect(saves()).toEqual([])

    running.resolve()
    await flushPromises()
    expect(server['1:PYTHON']).toBe('고친 코드')
    expect(status(wrapper)).toBe('저장됨')
  })
})

describe('서버 코드와 다를 때', () => {
  const openWithConflict = async () => {
    await type(await open(), '내 코드')
    server['1:PYTHON'] = '다른 기기 코드'
    const wrapper = await reload()
    await pause()
    return wrapper
  }

  it('내 코드를 보여 주되 고르기 전에는 저장도 실행도 하지 않는다', async () => {
    const wrapper = await openWithConflict()
    expect(code(wrapper)).toBe('내 코드')
    expect(conflict(wrapper).exists()).toBe(true)

    await type(wrapper, '내 코드 2')
    await pause()
    await click(wrapper, 'Save')
    await click(wrapper, 'Run')
    expect(axios.post).not.toHaveBeenCalled()
    expect(wrapper.get('[data-test="run-result"]').text()).not.toContain('서버 오류')
    expect(server['1:PYTHON']).toBe('다른 기기 코드')
  })

  it('내 코드를 고르면 서버에 저장한다', async () => {
    const wrapper = await openWithConflict()
    await click(wrapper, '내 코드 쓰기')

    expect(server['1:PYTHON']).toBe('내 코드')
    expect(conflict(wrapper).exists()).toBe(false)
  })

  it('서버 코드를 고르면 편집기가 서버 코드로 바뀐다', async () => {
    const wrapper = await openWithConflict()
    await click(wrapper, '서버 코드 쓰기')
    await pause()

    expect(code(wrapper)).toBe('다른 기기 코드')
    expect(axios.post).not.toHaveBeenCalled()
    expect(code(await reload())).toBe('다른 기기 코드')
  })

  it('Pull은 저장 안 한 코드를 바로 덮지 않는다', async () => {
    const wrapper = await open()
    await type(wrapper, '저장 안 한 코드')
    await click(wrapper, 'Pull')

    expect(code(wrapper)).toBe('저장 안 한 코드')
    expect(conflict(wrapper).exists()).toBe(true)
  })

  it('저장된 상태의 Pull은 서버 코드를 바로 보여 준다', async () => {
    const wrapper = await open()
    server['1:PYTHON'] = '다른 기기 코드'
    await click(wrapper, 'Pull')

    expect(code(wrapper)).toBe('다른 기기 코드')
    expect(conflict(wrapper).exists()).toBe(false)
  })
})

describe('다른 회원', () => {
  it('앞사람이 남긴 코드를 보여 주지 않고, 앞사람은 다시 볼 수 있다', async () => {
    axios.post.mockRejectedValue(new Error('Network Error'))
    await type(await open(), '1번 회원 코드')

    login(2)
    const other = await reload()
    expect(code(other)).toBe(template('PYTHON'))
    expect(conflict(other).exists()).toBe(false)

    login(1)
    expect(code(await reload())).toBe('1번 회원 코드')
  })

  it('같은 화면에서 로그아웃하면 코드를 지우고, 다음 회원의 코드를 부른다', async () => {
    const wrapper = await open()
    await type(wrapper, '1번 회원 코드')

    localStorage.removeItem('accessToken')
    window.dispatchEvent(new Event('auth-changed'))
    await pause()
    expect(code(wrapper)).toBe('')
    expect(axios.post).not.toHaveBeenCalled()

    server['2:PYTHON'] = '2번 회원 코드'
    login(2)
    window.dispatchEvent(new Event('auth-changed'))
    await pause()
    expect(code(wrapper)).toBe('2번 회원 코드')
    expect(axios.post).not.toHaveBeenCalled()
  })

  it('알림 없이 계정이 바뀌어도 앞사람 코드를 새 계정에 저장하지 않는다', async () => {
    const wrapper = await open()
    await type(wrapper, '1번 회원 코드')
    login(2)
    await pause()

    expect(axios.post).not.toHaveBeenCalled()
    expect(status(wrapper)).toContain('저장 안 됨')
  })
})

describe('Clear', () => {
  it('확인하면 기본 코드로 되돌리고 자동 저장한다', async () => {
    server['1:PYTHON'] = '저장된 코드'
    const wrapper = await open()
    await click(wrapper, 'Clear')
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(code(wrapper)).toBe(template('PYTHON'))
    await pause()
    expect(server['1:PYTHON']).toBe(template('PYTHON'))

    await type(wrapper, '다시 쓴 코드')
    await pause()
    expect(server['1:PYTHON']).toBe('다시 쓴 코드')
  })

  it('취소하면 그대로 둔다', async () => {
    confirm.mockRejectedValue('cancel')
    const wrapper = await open()
    await type(wrapper, '내 코드')
    await click(wrapper, 'Clear')
    expect(code(wrapper)).toBe('내 코드')
  })

  it('되돌리는 동안 언어를 바꾸거나 더 쓴 코드는 덮지 않는다', async () => {
    const clear = deferred()
    axios.get.mockImplementation((url, config) =>
      url === '/api/problems/format/clear' ? clear.promise : defaultGet(url, config))
    const wrapper = await open()
    await click(wrapper, 'Clear')
    await type(wrapper, '더 쓴 코드')
    await changeLanguage(wrapper, 'JAVA')
    clear.resolve(success({ code: template('PYTHON'), language: 'PYTHON' }))
    await flushPromises()

    expect(code(wrapper)).toBe(template('JAVA'))
    await changeLanguage(wrapper, 'PYTHON')
    expect(code(wrapper)).toBe('더 쓴 코드')
  })
})
