import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import ElementPlus, { ElNotification } from 'element-plus'
import axios from 'axios'
import QuestionView from '../QuestionView.vue'

vi.mock('axios', () => ({
  default: { defaults: { headers: { common: {} } }, get: vi.fn(), post: vi.fn() }
}))
vi.mock('simple-code-editor', () => ({ default: { name: 'CodeEditor', template: '<div />' } }))
vi.mock('element-plus', async (importOriginal) => ({ ...(await importOriginal()), ElNotification: vi.fn() }))

const testCase = (no, status, values = {}) => ({
  problemTestCaseNo: no,
  input: `input-${no}`,
  expectedOutput: `expected-${no}`,
  actualOutput: status === 'SUCCESS' ? `expected-${no}` : `actual-${no}`,
  message: '',
  status,
  ...values
})
const success = (data) => ({ data: { status: 'SUCCESS', message: null, data } })
const error = (message, extra = {}) => ({ data: { status: 'ERROR', message, data: null, ...extra } })

const deferred = () => {
  let resolve
  const promise = new Promise((r) => { resolve = r })
  return { promise, resolve }
}

const mountView = async () => {
  const wrapper = mount(QuestionView, {
    global: {
      plugins: [ElementPlus],
      mocks: { $route: { params: { id: '1' } } },
      stubs: { Refresh: true }
    }
  })
  await flushPromises()
  return wrapper
}
const button = (wrapper, text) => wrapper.findAll('.question-footer button').find((b) => b.text() === text)
const run = async (wrapper) => {
  await button(wrapper, 'Run').trigger('click')
  await flushPromises()
}
const result = (wrapper) => wrapper.find('[data-test="run-result"]')

beforeEach(() => {
  vi.clearAllMocks()
  axios.get.mockImplementation(async (url) =>
    url === '/api/problems/detail'
      ? success({ problemId: 1, title: '문자열 뒤집기', description: '', restriction: '', inputOutputExample: '', rank: 'LEVEL0' })
      : success({ code: 'code', language: 'PYTHON', uuid: 'uuid' })
  )
})

describe('실행 결과', () => {
  it('전체 통과하면 통과 개수를 보여 준다', async () => {
    axios.post.mockResolvedValue(success([testCase(1, 'SUCCESS'), testCase(2, 'SUCCESS')]))
    const wrapper = await mountView()
    await run(wrapper)

    expect(result(wrapper).text()).toContain('2개 모두 통과')
    expect(axios.post).toHaveBeenCalledWith(
      '/api/problems/compile',
      { problemId: 1, code: 'code', language: 'PYTHON' },
      expect.anything()
    )
  })

  it('일부 틀리면 요약과 처음 틀린 케이스를 바로 보여 준다', async () => {
    axios.post.mockResolvedValue(success([
      testCase(1, 'SUCCESS'), testCase(2, 'FAIL'), testCase(3, 'SUCCESS'), testCase(4, 'FAIL'), testCase(5, 'SUCCESS')
    ]))
    const wrapper = await mountView()
    await run(wrapper)

    expect(result(wrapper).text()).toContain('5개 중 3개 통과')
    const detail = wrapper.get('[data-test="case-detail"]')
    expect(detail.text()).toContain('input-2')
    expect(detail.text()).toContain('expected-2')
    expect(detail.text()).toContain('actual-2')
  })

  it('다른 케이스를 고르면 그 케이스의 결과를 보여 준다', async () => {
    axios.post.mockResolvedValue(success([testCase(1, 'FAIL'), testCase(2, 'FAIL')]))
    const wrapper = await mountView()
    await run(wrapper)
    await wrapper.findAll('[data-test="case-button"]')[1].trigger('click')

    expect(wrapper.get('[data-test="case-detail"]').text()).toContain('actual-2')
  })

  it('시간 초과처럼 출력이 없는 케이스는 이유를 보여 준다', async () => {
    const values = { actualOutput: null, message: '실행 시간 제한(10초)을 넘었습니다.' }
    axios.post.mockResolvedValue(success([testCase(1, 'FAIL', values), testCase(2, 'FAIL', values)]))
    const wrapper = await mountView()
    await run(wrapper)

    expect(result(wrapper).text()).toContain('2개 중 0개 통과')
    expect(wrapper.get('[data-test="case-detail"]').text()).toContain('실행 시간 제한(10초)을 넘었습니다.')
  })

  it('서버가 앞부분만 보낸 값에는 표시를 붙인다', async () => {
    axios.post.mockResolvedValue(success([
      testCase(1, 'FAIL', { inputTruncated: false, expectedOutputTruncated: true, actualOutputTruncated: true })
    ]))
    const wrapper = await mountView()
    await run(wrapper)

    const labels = wrapper.findAll('[data-test="case-detail"] dt').map((dt) => dt.text())
    expect(labels[0]).toBe('입력')
    expect(labels[1]).toMatch(/^기대한 출력.*앞부분만 표시/)
    expect(labels[2]).toMatch(/^내 출력.*앞부분만 표시/)
  })

  it('잘림 필드가 없는 응답에는 표시를 붙이지 않는다', async () => {
    axios.post.mockResolvedValue(success([testCase(1, 'FAIL')]))
    const wrapper = await mountView()
    await run(wrapper)

    expect(wrapper.get('[data-test="case-detail"]').text()).not.toContain('앞부분만 표시')
  })

  it('테스트 케이스가 없으면 통과로 표시하지 않는다', async () => {
    axios.post.mockResolvedValue(success([]))
    const wrapper = await mountView()
    await run(wrapper)

    expect(result(wrapper).text()).toContain('테스트 케이스가 없습니다')
    expect(result(wrapper).text()).not.toContain('통과')
  })

  it('컴파일 오류를 보여 준다', async () => {
    axios.post.mockResolvedValue(error("Solution.java:3: error: ';' expected", { judge: { status: 'COMPILE_ERROR' } }))
    const wrapper = await mountView()
    await run(wrapper)

    expect(result(wrapper).text()).toContain('컴파일 오류')
    expect(result(wrapper).text()).toContain("Solution.java:3: error: ';' expected")
  })

  it('컴파일 오류인지는 메시지 내용이 아니라 judge로 판단한다', async () => {
    axios.post.mockResolvedValue(error('Solution.java:3: error: 메시지만 비슷한 서버 오류'))
    const wrapper = await mountView()
    await run(wrapper)

    expect(result(wrapper).text()).toContain('서버 오류')
  })

  it('본문의 status가 ERROR면 서버가 보낸 이유를 보여 준다', async () => {
    axios.post.mockResolvedValue(error('실행 중인 코드가 많습니다. 잠시 후 다시 실행해 주세요.'))
    const wrapper = await mountView()
    await run(wrapper)

    expect(result(wrapper).text()).toContain('서버 오류')
    expect(result(wrapper).text()).toContain('실행 중인 코드가 많습니다.')
    expect(result(wrapper).text()).not.toContain('컴파일 오류')
  })

  it('HTTP 500도 서버 오류로 보여 준다', async () => {
    axios.post.mockRejectedValue(Object.assign(new Error('500'), { response: { status: 500, data: '' } }))
    const wrapper = await mountView()
    await run(wrapper)

    expect(result(wrapper).text()).toContain('서버 오류')
    expect(result(wrapper).text()).toContain('500')
  })

  it('응답이 없으면 네트워크 오류로 보여 준다', async () => {
    axios.post.mockRejectedValue(new Error('Network Error'))
    const wrapper = await mountView()
    await run(wrapper)

    expect(result(wrapper).text()).toContain('네트워크 오류')
  })

  it('실행 중에는 Run이 꺼지고 여러 번 눌러도 한 번만 보낸다', async () => {
    const pending = deferred()
    axios.post.mockReturnValue(pending.promise)
    const wrapper = await mountView()
    button(wrapper, 'Run').element.click()
    button(wrapper, 'Run').element.click()
    await flushPromises()

    expect(axios.post).toHaveBeenCalledTimes(1)
    expect(button(wrapper, 'Run').element.disabled).toBe(true)
    expect(result(wrapper).text()).toContain('실행 중')

    pending.resolve(success([testCase(1, 'SUCCESS')]))
    await flushPromises()
    expect(button(wrapper, 'Run').element.disabled).toBe(false)
    expect(result(wrapper).text()).not.toContain('실행 중')
  })

  it('다시 실행하면 이전 결과를 지운다', async () => {
    axios.post.mockResolvedValueOnce(success([testCase(1, 'FAIL')]))
    const wrapper = await mountView()
    await run(wrapper)
    expect(result(wrapper).text()).toContain('actual-1')

    const pending = deferred()
    axios.post.mockReturnValueOnce(pending.promise)
    await run(wrapper)
    expect(result(wrapper).text()).toContain('실행 중')
    expect(result(wrapper).text()).not.toContain('actual-1')

    pending.resolve(success([testCase(1, 'SUCCESS')]))
    await flushPromises()
    expect(result(wrapper).text()).toContain('1개 모두 통과')
  })
})

describe('저장', () => {
  it('성공하면 알린다', async () => {
    axios.post.mockResolvedValue(success(null))
    const wrapper = await mountView()
    await button(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(ElNotification).toHaveBeenCalledWith(expect.objectContaining({ type: 'success', title: '저장 완료' }))
  })

  it.each([
    ['본문 ERROR', () => axios.post.mockResolvedValue(error('로그인을 진행해주세요.')), '로그인을 진행해주세요.'],
    ['연결 실패', () => axios.post.mockRejectedValue(new Error('Network Error')), '서버에 연결하지 못했습니다']
  ])('실패하면 이유를 알린다: %s', async (_, arrange, message) => {
    arrange()
    const wrapper = await mountView()
    await button(wrapper, 'Save').trigger('click')
    await flushPromises()

    expect(ElNotification).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'error', title: '저장 실패', message: expect.stringContaining(message) })
    )
  })
})

it('동작하지 않던 Chat 버튼이 없다', async () => {
  const wrapper = await mountView()
  expect(button(wrapper, 'Chat')).toBeUndefined()
})
