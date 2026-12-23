<template>
  <section class="run-result" data-test="run-result" aria-live="polite">
    <p v-if="state.kind === 'idle'" class="run-result-guide">Run을 누르면 여기에 결과가 나옵니다.</p>

    <p v-else-if="state.kind === 'running'" class="run-result-guide">
      <el-icon class="is-loading"><Loading /></el-icon> 실행 중입니다. 잠시만 기다려 주세요.
    </p>

    <template v-else-if="state.kind === 'graded'">
      <p v-if="state.cases.length === 0" class="run-result-summary is-fail">이 문제에는 테스트 케이스가 없습니다.</p>
      <template v-else>
        <p class="run-result-summary" :class="passedCount === state.cases.length ? 'is-success' : 'is-fail'">
          {{ summary }}
          <span class="run-result-language">{{ languageName }}</span>
        </p>

        <div class="run-result-cases">
          <button
            v-for="(testCase, index) in state.cases"
            :key="testCase.problemTestCaseNo"
            type="button"
            data-test="case-button"
            class="run-result-case"
            :class="[isPassed(testCase) ? 'is-success' : 'is-fail', { 'is-selected': index === selectedIndex }]"
            :aria-pressed="index === selectedIndex"
            @click="selectedIndex = index"
          >
            {{ testCase.problemTestCaseNo }}번 {{ isPassed(testCase) ? '통과' : '실패' }}
          </button>
        </div>

        <dl v-if="selectedCase" :key="selectedIndex" class="run-result-detail" data-test="case-detail">
          <template v-if="selectedCase.message">
            <dt>오류 내용</dt>
            <dd><pre class="is-fail">{{ selectedCase.message }}</pre></dd>
          </template>
          <dt>입력 <span v-if="selectedCase.inputTruncated" class="run-result-truncated">길어서 앞부분만 표시</span></dt>
          <dd><pre>{{ display(selectedCase.input) }}</pre></dd>
          <dt>기대한 출력 <span v-if="selectedCase.expectedOutputTruncated" class="run-result-truncated">길어서 앞부분만 표시</span></dt>
          <dd><pre>{{ display(selectedCase.expectedOutput) }}</pre></dd>
          <dt>내 출력 <span v-if="selectedCase.actualOutputTruncated" class="run-result-truncated">길어서 앞부분만 표시</span></dt>
          <dd><pre>{{ display(selectedCase.actualOutput) }}</pre></dd>
        </dl>
      </template>
    </template>

    <template v-else>
      <p class="run-result-summary is-fail">{{ errorTitles[state.kind] }}</p>
      <pre class="run-result-error">{{ state.message }}</pre>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Loading } from '@element-plus/icons-vue'
import type { RunState, TestCaseResult } from '@/utils/apiResult'

const props = defineProps<{ state: RunState }>()

const errorTitles = {
  'compile-error': '컴파일 오류: 코드를 실행하지 못했습니다.',
  'server-error': '서버 오류: 채점하지 못했습니다.',
  'network-error': '네트워크 오류: 채점 결과를 받지 못했습니다.'
}

const selectedIndex = ref(0)

const isPassed = (testCase: TestCaseResult) => testCase.status === 'SUCCESS'
const cases = computed(() => (props.state.kind === 'graded' ? props.state.cases : []))
const passedCount = computed(() => cases.value.filter(isPassed).length)
const selectedCase = computed(() => cases.value[selectedIndex.value])
const summary = computed(() =>
  passedCount.value === cases.value.length
    ? `${cases.value.length}개 모두 통과`
    : `${cases.value.length}개 중 ${passedCount.value}개 통과`
)
const languageName = computed(() => {
  if (props.state.kind !== 'graded') return ''
  return props.state.language.charAt(0) + props.state.language.slice(1).toLowerCase()
})

const display = (value: string | null) => {
  if (value == null) return '(출력 없음)'
  return value === '' ? '(빈 문자열)' : value
}

// 새 결과가 오면 처음 틀린 케이스를 고른다. 모두 맞았으면 첫 케이스를 고른다.
watch(cases, (value) => {
  selectedIndex.value = Math.max(0, value.findIndex((testCase) => !isPassed(testCase)))
}, { immediate: true })
</script>

<style scoped>
.run-result {
  padding: 15px;
}
.run-result p {
  margin: 0;
}
.run-result-guide {
  color: #606266;
}
.run-result-summary {
  font-size: 18px;
  font-weight: bold;
}
.run-result-language {
  margin-left: 6px;
  color: #606266;
  font-size: 14px;
  font-weight: normal;
}
.is-success {
  color: #2f7a0c;
}
.is-fail {
  color: #c03636;
}
.run-result-cases {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}
.run-result-case {
  padding: 5px 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background-color: #fff;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
}
.run-result-case.is-selected {
  border-color: currentColor;
  font-weight: bold;
}
.run-result-detail {
  margin: 12px 0 0;
}
.run-result-detail dt {
  margin-bottom: 4px;
  color: #606266;
  font-size: 14px;
}
.run-result-truncated {
  margin-left: 4px;
  color: #8a5a00;
}
.run-result-detail dd {
  margin: 0 0 10px;
}
/* 긴 값은 칸 안에서 스크롤한다 */
.run-result pre {
  box-sizing: border-box;
  max-height: 96px;
  margin: 0;
  padding: 8px 10px;
  overflow: auto;
  border-radius: 4px;
  background-color: #f5f7fa;
  font-family: Consolas, Menlo, 'Malgun Gothic', monospace;
  font-size: 14px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.run-result pre.run-result-error {
  max-height: 240px;
  margin-top: 10px;
}
</style>
